import { createClient } from "@/lib/supabase/server";
import { exigirSemErro } from "./erro";
import {
	ordenarPorVisita,
	precoVigente,
	resumoDaLoja,
	resumoPorTipo,
	saldoPorModelo,
	situacaoDaVisita,
	valorParado,
	type Movimento,
	type ResumoDaLoja,
	type ResumoPorTipo,
	type SituacaoVisita,
	type TipoMovimento,
	type ValorParado,
	type Vigencia,
} from "@/modules/consignado";

/**
 * O I/O do consignado centrado na loja.
 *
 * Carrega o livro e delega toda a aritmética a `@/modules/consignado`. A
 * regra de ouro do projeto vale em dobro aqui: o saldo de uma loja é a conta
 * que, se divergir entre duas telas, faz você cobrar o valor errado de um
 * parceiro.
 */

function hojeISO(): string {
	return new Date().toISOString().slice(0, 10);
}

/* ----------------------------------------------------------- a loja toda --- */

export interface LinhaDeSaldo {
	readonly modeloId: string;
	readonly nome: string;
	readonly codigo: string | null;
	readonly fotoUrl: string | null;
	readonly saldo: number;
	/** Preço vigente nesta loja, hoje. */
	readonly preco: number | null;
	/** O preço geral do catálogo, para apontar a loja que está em promoção. */
	readonly precoGeral: number | null;
	readonly custo: number | null;
}

export interface LinhaDoTempo {
	readonly movimentoId: string;
	readonly tipo: TipoMovimento;
	readonly delta: number;
	readonly data: string;
	readonly modeloNome: string;
	readonly motivo: string | null;
	readonly precoUnitario: number | null;
	readonly conferenciaId: string | null;
}

export interface EstadoDaLoja {
	readonly saldos: readonly LinhaDeSaldo[];
	readonly parado: ValorParado;
	readonly resumo: ResumoPorTipo;
	/**
	 * Entregue, vendido e giro desta loja, sobre o livro INTEIRO.
	 *
	 * Fica aqui e não na tela porque `linhaDoTempo` vem cortada nos 60
	 * últimos movimentos: somar a linha do tempo daria o total dos últimos
	 * 60, com cara de total de sempre.
	 */
	readonly totais: ResumoDaLoja;
	readonly linhaDoTempo: readonly LinhaDoTempo[];
	readonly ultimaConferencia: { readonly conferenciaId: string; readonly data: string } | null;
	readonly proximaVisita: string | null;
	readonly situacaoVisita: SituacaoVisita;
	/** Soma dos acertos ainda pendentes desta loja. */
	readonly saldoEmAberto: number;
	/**
	 * A loja tem marco zero? Vale a conferência INICIAL **ou** os envios
	 * convertidos pela migration 030 — a sequência deles já reproduz o saldo
	 * inteiro, e pedir uma inicial por cima somaria tudo duas vezes.
	 */
	readonly temMarcoZero: boolean;
	/** Parte fixa da comissão desta loja — zero quando não há. */
	readonly comissaoFixa: number;
}

interface ModeloBasico {
	nome: string;
	codigo: string | null;
	foto_url: string | null;
	custo_producao: number | null;
}

async function carregarModelos(
	supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<Map<string, ModeloBasico>> {
	const { data, error } = await supabase
		.from("modelo")
		.select("modelo_id, nome, codigo, foto_url, custo_producao")
		.is("deleted_at", null);
	exigirSemErro(error, "Produtos");

	const mapa = new Map<string, ModeloBasico>();
	for (const m of data ?? []) {
		mapa.set(m.modelo_id as string, {
			nome: m.nome as string,
			codigo: (m.codigo as string | null) ?? null,
			foto_url: (m.foto_url as string | null) ?? null,
			custo_producao: (m.custo_producao as number | null) ?? null,
		});
	}
	return mapa;
}

/**
 * Vigência mais antiga possível, para o preço do catálogo cobrir qualquer
 * movimento já lançado. É a mesma data que a migration 030 usou.
 */
const SEMPRE = "2000-01-01";

/**
 * As vigências, com o CATÁLOGO como fundo.
 *
 * A 030 semeou uma vigência para cada produto que já existia. Produto
 * cadastrado depois não tem nenhuma — e aparecia como "sem preço" na loja,
 * entrando no acerto valendo zero, mesmo tendo preço de venda no catálogo.
 *
 * Em vez de pedir um cadastro a mais por produto, o preço do catálogo entra
 * aqui como a vigência de fundo: vale desde sempre, e qualquer vigência de
 * verdade — mais recente ou da loja — vence por cima pelas regras de
 * `@/modules/consignado/vigencia`.
 */
export async function carregarVigencias(
	supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<Vigencia[]> {
	const [vigencias, catalogo, porLoja] = await Promise.all([
		supabase
			.from("preco_vigencia")
			.select("modelo_id, revendedor_id, preco, vigente_de")
			.is("deleted_at", null),
		supabase
			.from("modelo_preco")
			.select("modelo_id, preco, quantidade_minima")
			.eq("ativo", true)
			.is("deleted_at", null),
		supabase
			.from("revendedor_modelo_preco")
			.select("modelo_id, revendedor_id, preco, quantidade_minima")
			.eq("ativo", true)
			.is("deleted_at", null),
	]);
	exigirSemErro(vigencias.error, "Preços com vigência");

	const lista: Vigencia[] = (vigencias.data ?? []).map(v => ({
		modeloId: v.modelo_id as string,
		revendedorId: (v.revendedor_id as string | null) ?? null,
		preco: Number(v.preco ?? 0),
		vigenteDe: v.vigente_de as string,
	}));

	/**
	 * O fundo só entra onde não há vigência própria para aquela combinação —
	 * senão ele brigaria com a linha que a 030 criou para a mesma data, e o
	 * desempate ficaria na ordem da lista, que é o tipo de regra que ninguém
	 * consegue depurar depois.
	 */
	const jaTem = new Set(lista.map(v => `${v.modeloId}|${v.revendedorId ?? ""}`));

	for (const p of catalogo.data ?? []) {
		if (Number(p.quantidade_minima ?? 1) > 1) continue;
		const chave = `${p.modelo_id as string}|`;
		if (jaTem.has(chave)) continue;
		jaTem.add(chave);
		lista.push({
			modeloId: p.modelo_id as string,
			revendedorId: null,
			preco: Number(p.preco ?? 0),
			vigenteDe: SEMPRE,
		});
	}

	for (const p of porLoja.data ?? []) {
		if (Number(p.quantidade_minima ?? 1) > 1) continue;
		const chave = `${p.modelo_id as string}|${p.revendedor_id as string}`;
		if (jaTem.has(chave)) continue;
		jaTem.add(chave);
		lista.push({
			modeloId: p.modelo_id as string,
			revendedorId: p.revendedor_id as string,
			preco: Number(p.preco ?? 0),
			vigenteDe: SEMPRE,
		});
	}

	return lista;
}

export async function carregarEstadoDaLoja(revendedorId: string): Promise<EstadoDaLoja> {
	const supabase = await createClient();
	const hoje = hojeISO();

	const [movimentosRes, conferenciasRes, acertosRes, revendedorRes, modelos, vigencias] =
		await Promise.all([
			supabase
				.from("loja_movimento")
				.select(
					"movimento_id, modelo_id, tipo, delta, data, preco_unitario, motivo, conferencia_id, envio_id",
				)
				.eq("revendedor_id", revendedorId)
				.is("deleted_at", null)
				.order("data", { ascending: false })
				.order("created_at", { ascending: false }),
			supabase
				.from("conferencia")
				.select("conferencia_id, data, tipo, status")
				.eq("revendedor_id", revendedorId)
				.eq("status", "FECHADA")
				.is("deleted_at", null)
				.order("data", { ascending: false }),
			supabase
				.from("acerto")
				.select("valor_a_receber, valor_liquido, comissao_calculada, status, quem_recebe")
				.eq("revendedor_id", revendedorId)
				.eq("status", "PENDENTE")
				.is("deleted_at", null),
			supabase
				.from("revendedor")
				.select("proxima_visita, frequencia_visita_dias, comissao_fixa")
				.eq("revendedor_id", revendedorId)
				.single(),
			carregarModelos(supabase),
			carregarVigencias(supabase),
		]);

	exigirSemErro(movimentosRes.error, "Movimentações da loja");
	exigirSemErro(conferenciasRes.error, "Conferências");
	exigirSemErro(revendedorRes.error, "Loja");

	const movimentos: Movimento[] = (movimentosRes.data ?? []).map(m => ({
		modeloId: m.modelo_id as string,
		tipo: m.tipo as TipoMovimento,
		delta: Number(m.delta ?? 0),
		data: m.data as string,
		precoUnitario: (m.preco_unitario as number | null) ?? null,
	}));

	const saldos = saldoPorModelo(movimentos);
	const precoPorModelo = new Map<string, number>();
	const custoPorModelo = new Map<string, number>();

	const linhas: LinhaDeSaldo[] = [];
	for (const [modeloId, saldo] of saldos) {
		const m = modelos.get(modeloId);
		const preco = precoVigente(vigencias, modeloId, revendedorId, hoje);
		const precoGeral = precoVigente(vigencias, modeloId, null, hoje);
		if (preco !== null) precoPorModelo.set(modeloId, preco);
		if (m?.custo_producao != null) custoPorModelo.set(modeloId, m.custo_producao);
		linhas.push({
			modeloId,
			nome: m?.nome ?? "Produto removido",
			codigo: m?.codigo ?? null,
			fotoUrl: m?.foto_url ?? null,
			saldo,
			preco,
			precoGeral,
			custo: m?.custo_producao ?? null,
		});
	}
	linhas.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

	const conferencias = conferenciasRes.data ?? [];
	const ultima = conferencias[0];

	const saldoEmAberto = (acertosRes.data ?? []).reduce((soma, a) => {
		// O acerto guarda o lado que interessa conforme quem recebe do cliente.
		const valor =
			a.quem_recebe === "EMPRESA"
				? ((a.comissao_calculada as number | null) ?? 0)
				: (((a.valor_liquido ?? a.valor_a_receber) as number | null) ?? 0);
		return soma + valor;
	}, 0);

	const proximaVisita = (revendedorRes.data?.proxima_visita as string | null) ?? null;

	return {
		saldos: linhas,
		parado: valorParado(saldos, precoPorModelo, custoPorModelo),
		resumo: resumoPorTipo(movimentos),
		totais: resumoDaLoja(movimentos),
		linhaDoTempo: (movimentosRes.data ?? []).slice(0, 60).map(m => ({
			movimentoId: m.movimento_id as string,
			tipo: m.tipo as TipoMovimento,
			delta: Number(m.delta ?? 0),
			data: m.data as string,
			modeloNome: modelos.get(m.modelo_id as string)?.nome ?? "Produto removido",
			motivo: (m.motivo as string | null) ?? null,
			precoUnitario: (m.preco_unitario as number | null) ?? null,
			conferenciaId: (m.conferencia_id as string | null) ?? null,
		})),
		ultimaConferencia: ultima
			? { conferenciaId: ultima.conferencia_id as string, data: ultima.data as string }
			: null,
		proximaVisita,
		situacaoVisita: situacaoDaVisita(proximaVisita, hoje),
		saldoEmAberto,
		/**
		 * Marco zero é ter QUALQUER movimento: a partir do primeiro, o saldo
		 * é rastreado e a conferência inicial não tem o que declarar — a
		 * própria action a recusa. O aviso antes olhava só `envio_id`, e
		 * aparecia numa loja que acabou de receber um envio pelo livro,
		 * oferecendo uma ação que o servidor ia negar.
		 */
		temMarcoZero:
			(movimentosRes.data ?? []).length > 0 ||
			conferencias.some(c => c.tipo === "INICIAL"),
		comissaoFixa: Number(revendedorRes.data?.comissao_fixa ?? 0),
	};
}

/* ------------------------------------------------------- tela de contagem --- */

export interface LinhaParaContar {
	readonly modeloId: string;
	readonly nome: string;
	readonly codigo: string | null;
	readonly saldoEsperado: number;
	readonly preco: number | null;
}

/**
 * O que a tela de contagem abre preenchido.
 *
 * O saldo esperado vem do livro NA DATA DA VISITA, não de hoje: lançar um
 * envio depois de voltar da loja não pode mudar o que você contou lá.
 */
export async function carregarParaContagem(
	revendedorId: string,
	data: string,
	/**
	 * Conferência inicial: a loja não tem nada no livro ainda, então a lista
	 * vem do catálogo inteiro e o usuário preenche só o que está lá. Sem
	 * isso a tela abriria vazia justamente na primeira visita.
	 */
	todoOCatalogo = false,
): Promise<LinhaParaContar[]> {
	const supabase = await createClient();

	const [movimentosRes, modelos, vigencias] = await Promise.all([
		supabase
			.from("loja_movimento")
			.select("modelo_id, tipo, delta, data")
			.eq("revendedor_id", revendedorId)
			.lte("data", data)
			.is("deleted_at", null),
		carregarModelos(supabase),
		carregarVigencias(supabase),
	]);
	exigirSemErro(movimentosRes.error, "Movimentações da loja");

	const movimentos: Movimento[] = (movimentosRes.data ?? []).map(m => ({
		modeloId: m.modelo_id as string,
		tipo: m.tipo as TipoMovimento,
		delta: Number(m.delta ?? 0),
		data: m.data as string,
	}));

	const saldos = saldoPorModelo(movimentos);
	const idsParaListar = todoOCatalogo
		? new Set([...modelos.keys(), ...saldos.keys()])
		: new Set(saldos.keys());

	const linhas: LinhaParaContar[] = [];
	for (const modeloId of idsParaListar) {
		const m = modelos.get(modeloId);
		linhas.push({
			modeloId,
			nome: m?.nome ?? "Produto removido",
			codigo: m?.codigo ?? null,
			saldoEsperado: saldos.get(modeloId) ?? 0,
			preco: precoVigente(vigencias, modeloId, revendedorId, data),
		});
	}
	linhas.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
	return linhas;
}

/* ------------------------------------------------------- lista das lojas --- */

export interface LojaNaLista {
	readonly revendedorId: string;
	readonly nome: string;
	readonly ativo: boolean;
	readonly pecas: number;
	readonly valorParado: number;
	readonly proximaVisita: string | null;
	readonly situacao: SituacaoVisita;
	readonly diasDeAtraso: number;
	/**
	 * Na loja, entregue, vendido e giro — do livro.
	 *
	 * Vem junto porque os movimentos de todas as lojas já estão carregados
	 * aqui. A tabela de lojas somava `envio_item` numa consulta própria, e
	 * depois da conversão da migration 030 aqueles números pararam no tempo.
	 */
	readonly resumo: ResumoDaLoja;
}

/**
 * A lista de lojas pela agenda: as atrasadas primeiro.
 *
 * Loja de consignado não avisa que a prateleira esvaziou. Uma lista em ordem
 * alfabética não ajuda a decidir o dia de sair.
 */
export async function carregarLojasPorVisita(): Promise<LojaNaLista[]> {
	const supabase = await createClient();
	const hoje = hojeISO();

	const [lojasRes, movimentosRes, modelos, vigencias] = await Promise.all([
		supabase
			.from("revendedor")
			.select("revendedor_id, nome, ativo, proxima_visita")
			.is("deleted_at", null)
			.order("nome"),
		supabase
			.from("loja_movimento")
			.select("revendedor_id, modelo_id, tipo, delta, data")
			.is("deleted_at", null),
		carregarModelos(supabase),
		carregarVigencias(supabase),
	]);
	exigirSemErro(lojasRes.error, "Lojas");
	exigirSemErro(movimentosRes.error, "Movimentações");

	const porLoja = new Map<string, Movimento[]>();
	for (const m of movimentosRes.data ?? []) {
		const id = m.revendedor_id as string;
		const lista = porLoja.get(id) ?? [];
		lista.push({
			modeloId: m.modelo_id as string,
			tipo: m.tipo as TipoMovimento,
			delta: Number(m.delta ?? 0),
			data: m.data as string,
		});
		porLoja.set(id, lista);
	}

	const agenda = ordenarPorVisita(
		(lojasRes.data ?? []).map(l => ({
			revendedorId: l.revendedor_id as string,
			proximaVisita: (l.proxima_visita as string | null) ?? null,
		})),
		hoje,
	);

	const nomes = new Map(
		(lojasRes.data ?? []).map(l => [
			l.revendedor_id as string,
			{ nome: l.nome as string, ativo: Boolean(l.ativo) },
		]),
	);

	return agenda.map(a => {
		const saldos = saldoPorModelo(porLoja.get(a.revendedorId) ?? []);
		const precos = new Map<string, number>();
		const custos = new Map<string, number>();
		for (const modeloId of saldos.keys()) {
			const p = precoVigente(vigencias, modeloId, a.revendedorId, hoje);
			if (p !== null) precos.set(modeloId, p);
			const c = modelos.get(modeloId)?.custo_producao;
			if (c != null) custos.set(modeloId, c);
		}
		const parado = valorParado(saldos, precos, custos);
		const info = nomes.get(a.revendedorId);
		return {
			revendedorId: a.revendedorId,
			nome: info?.nome ?? "Loja",
			ativo: info?.ativo ?? true,
			pecas: parado.pecas,
			valorParado: parado.aVenda,
			proximaVisita: a.proximaVisita,
			situacao: a.situacao,
			diasDeAtraso: a.diasDeAtraso,
			resumo: resumoDaLoja(porLoja.get(a.revendedorId) ?? []),
		};
	});
}
