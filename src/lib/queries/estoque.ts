/**
 * Carregamento dos movimentos de estoque.
 *
 * Separa I/O de cálculo: aqui ficam as queries, e a aritmética fica em
 * `@/modules/estoque/calcular` (puro e testado). Todo lugar que precisa saber
 * o disponível de um produto passa por aqui — antes eram 5 implementações
 * divergentes, e a de dentro de `criarEnvio` esquecia as vendas diretas.
 */
import { createClient } from "@/lib/supabase/server";
import {
	calcularDisponivelPorModelo,
	calcularEstoque,
	type EnvioItemEstoque,
	type EnvioStatus,
	type EstoqueCalculadoRow,
	type MovimentoEstoque,
	type ProducaoEstoque,
	type VendaDiretaItemEstoque,
} from "@/modules/estoque/calcular";

interface Movimentos {
	producoes: ProducaoEstoque[];
	envioItens: EnvioItemEstoque[];
	vendaDiretaItens: VendaDiretaItemEstoque[];
	movimentos: MovimentoEstoque[];
}

/** Junções to-one do Supabase às vezes chegam como array de um elemento. */
function umDe<T>(v: T | T[] | null | undefined): T | null {
	if (v == null) return null;
	return Array.isArray(v) ? (v[0] ?? null) : v;
}

const STATUS_VALIDOS: readonly string[] = ["ABERTO", "CONFERIDO", "ENCERRADO"];

/**
 * O livro por loja, se ele já existir.
 *
 * Devolve lista vazia quando a migration 029 ainda não rodou. O estoque é a
 * consulta mais usada do sistema: ela não pode depender de uma migration
 * para responder.
 */
async function carregarLivro(
	supabase: Awaited<ReturnType<typeof createClient>>,
	modeloIds?: string[]
): Promise<{ movimentos: MovimentoEstoque[]; enviosConvertidos: Set<string> }> {
	try {
		let q = supabase
			.from("loja_movimento")
			.select("modelo_id, tipo, delta, envio_id")
			.is("deleted_at", null);
		if (modeloIds != null && modeloIds.length > 0) q = q.in("modelo_id", modeloIds);

		const { data, error } = await q;
		if (error || !data) return { movimentos: [], enviosConvertidos: new Set() };

		const enviosConvertidos = new Set<string>();
		const movimentos: MovimentoEstoque[] = data.map(m => {
			if (m.envio_id) enviosConvertidos.add(m.envio_id as string);
			return {
				modelo_id: m.modelo_id as string,
				tipo: m.tipo as string,
				delta: Number(m.delta ?? 0),
			};
		});
		return { movimentos, enviosConvertidos };
	} catch {
		return { movimentos: [], enviosConvertidos: new Set() };
	}
}

/**
 * Carrega produções, itens de envio, vendas diretas e o livro por loja.
 * Passe `modeloIds` para restringir — sem isso, varre tudo.
 *
 * **Um envio é contado uma vez só.** Depois da migration 030 ele existe nos
 * dois lugares: como `envio_item` e como movimentações. Contar os dois tiraria
 * a mesma peça do estoque duas vezes, e o disponível ficaria negativo em todo
 * produto consignado. Por isso o item de um envio já convertido é descartado
 * aqui, pelo `envio_id` que a conversão gravou em cada movimento.
 */
async function carregarMovimentos(modeloIds?: string[]): Promise<Movimentos> {
	const supabase = await createClient();
	const filtrar = modeloIds != null && modeloIds.length > 0;

	let qProducao = supabase
		.from("producao")
		.select("modelo_id, quantidade")
		.is("deleted_at", null);

	let qEnvioItem = supabase
		.from("envio_item")
		.select(
			"modelo_id, envio_id, qtd_enviada, qtd_vendida, qtd_devolvida, envio:envio_id(status)"
		)
		.is("deleted_at", null)
		.not("envio", "is", null);

	let qVendaItem = supabase
		.from("venda_direta_item")
		.select("modelo_id, quantidade, venda:venda_id(deleted_at)")
		.not("venda", "is", null);

	if (filtrar) {
		qProducao = qProducao.in("modelo_id", modeloIds);
		qEnvioItem = qEnvioItem.in("modelo_id", modeloIds);
		qVendaItem = qVendaItem.in("modelo_id", modeloIds);
	}

	const [{ data: producoes }, { data: envioItens }, { data: vendaItens }, livro] =
		await Promise.all([
			qProducao,
			qEnvioItem,
			qVendaItem,
			carregarLivro(supabase, filtrar ? modeloIds : undefined),
		]);

	const producoesOut: ProducaoEstoque[] = (producoes ?? []).map(p => ({
		modelo_id: p.modelo_id as string,
		quantidade: p.quantidade as number | null,
	}));

	const envioItensOut: EnvioItemEstoque[] = [];
	for (const item of envioItens ?? []) {
		const envio = umDe(item.envio as unknown as { status: string } | null);
		const status = envio?.status;
		// Itens de envio sem status conhecido não movimentam estoque.
		if (!status || !STATUS_VALIDOS.includes(status)) continue;
		// Já virou movimentação: contar aqui também duplicaria a saída.
		if (livro.enviosConvertidos.has(item.envio_id as string)) continue;
		envioItensOut.push({
			modelo_id: item.modelo_id as string,
			qtd_enviada: item.qtd_enviada as number | null,
			qtd_vendida: item.qtd_vendida as number | null,
			qtd_devolvida: item.qtd_devolvida as number | null,
			envio_status: status as EnvioStatus,
		});
	}

	const vendaDiretaItensOut: VendaDiretaItemEstoque[] = [];
	for (const v of vendaItens ?? []) {
		const venda = umDe(v.venda as unknown as { deleted_at: string | null } | null);
		if (venda?.deleted_at) continue;
		// Item livre (sem modelo cadastrado) não movimenta estoque.
		if (!v.modelo_id) continue;
		vendaDiretaItensOut.push({
			modelo_id: v.modelo_id as string,
			quantidade: v.quantidade as number | null,
		});
	}

	return {
		producoes: producoesOut,
		envioItens: envioItensOut,
		vendaDiretaItens: vendaDiretaItensOut,
		movimentos: livro.movimentos,
	};
}

/** Linha completa de estoque para todos os produtos ativos. */
export async function buscarEstoqueCalculado(): Promise<EstoqueCalculadoRow[]> {
	const supabase = await createClient();

	const [{ data: modelos }, movimentos] = await Promise.all([
		supabase
			.from("modelo")
			.select("modelo_id, codigo, nome, estoque_minimo")
			.is("deleted_at", null)
			.order("nome"),
		carregarMovimentos(),
	]);

	return calcularEstoque({
		modelos: (modelos ?? []).map(m => ({
			modelo_id: m.modelo_id as string,
			codigo: m.codigo as string | null,
			nome: m.nome as string,
			estoque_minimo: m.estoque_minimo as number | null,
		})),
		...movimentos,
	});
}

/**
 * Só o disponível por modelo, para validações — bem mais leve que a linha
 * completa porque não carrega o cadastro de produtos.
 */
export async function buscarDisponivelPorModelo(
	modeloIds: string[]
): Promise<Map<string, number>> {
	if (modeloIds.length === 0) return new Map();
	const movimentos = await carregarMovimentos(modeloIds);
	return calcularDisponivelPorModelo(movimentos);
}
