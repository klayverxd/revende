import { createClient } from "@/lib/supabase/server";
import { exigirSemErro } from "./erro";
import type { Disponibilidade, TemaSazonal, TipoTag } from "@/modules/vitrine/estrutura";
import { resumoDeCompletude, type ResumoCompletude } from "@/modules/vitrine/completude";
import { ordenarCandidatas, type CandidataCapa } from "@/modules/vitrine/capa-do-nicho";

/**
 * Leituras da área de montagem do site.
 *
 * Tudo aqui é I/O: carrega e devolve. As regras (slug, ordem, listas de
 * estado) ficam em `@/modules/vitrine/estrutura`, que não conhece Supabase e
 * por isso tem teste.
 */

export interface CategoriaVitrine {
	categoria_id: string;
	nome: string;
	slug: string;
	resumo: string | null;
	ordem: number;
	ativo: boolean;
	/** Quantos produtos visíveis no site estão nesta categoria. */
	produtos: number;
}

export interface TagVitrine {
	tag_id: string;
	nome: string;
	slug: string;
	tipo: TipoTag;
	ordem: number;
	ativo: boolean;
	produtos: number;
}

export interface ProdutoVitrine {
	modelo_id: string;
	codigo: string | null;
	nome: string;
	foto_url: string | null;
	vitrine_visivel: boolean;
	disponibilidade: Disponibilidade;
	categoria_id: string | null;
	slug: string | null;
	descricao_site: string | null;
	prazo_producao: string | null;
	medidas: string | null;
	personalizavel: boolean;
	destaque: boolean;
	atacado: boolean;
	tags: string[];
	/** Preço cheio de varejo (faixa de uma unidade, sem promoção). */
	preco: number | null;
	/** Preço promocional, quando existe. É ele que o site mostra. */
	precoPromo: number | null;
	/**
	 * `modelo.custo_producao`. Não vai para o site — vem junto porque é o que
	 * diz se o preço tem margem, e `@/modules/vitrine/completude` avisa quando
	 * falta. Produto que entrou por carga em lote costuma vir sem.
	 */
	custo: number | null;
}

export interface SecaoVitrine {
	secao_id: string;
	titulo: string;
	subtitulo: string | null;
	chamada: string;
	tema: TemaSazonal;
	ordem: number;
	ativo: boolean;
	filtro_categoria_id: string | null;
	filtro_tag_id: string | null;
	filtro_disponibilidade: Disponibilidade | null;
	filtro_personalizavel: boolean;
	itens: { modelo_id: string; nome: string; ordem: number }[];
}

export interface ConfigVitrine {
	config_id: string | null;
	loja_slug: string;
	whatsapp: string | null;
	instagram: string | null;
	publicado: boolean;
}

/* ----------------------------------------------------------- categorias --- */

export async function listarCategorias(): Promise<CategoriaVitrine[]> {
	const supabase = await createClient();

	const [categorias, modelos] = await Promise.all([
		supabase
			.from("vitrine_categoria")
			.select("categoria_id, nome, slug, resumo, ordem, ativo")
			.is("deleted_at", null)
			.order("ordem"),
		supabase
			.from("modelo")
			.select("categoria_id")
			.is("deleted_at", null)
			.eq("vitrine_visivel", true),
	]);

	exigirSemErro(categorias.error, "carregar as categorias");
	exigirSemErro(modelos.error, "contar os produtos por categoria");

	const conta = new Map<string, number>();
	for (const m of modelos.data ?? []) {
		const id = m.categoria_id as string | null;
		if (id) conta.set(id, (conta.get(id) ?? 0) + 1);
	}

	return (categorias.data ?? []).map(c => ({
		categoria_id: c.categoria_id as string,
		nome: c.nome as string,
		slug: c.slug as string,
		resumo: (c.resumo as string | null) ?? null,
		ordem: Number(c.ordem ?? 0),
		ativo: Boolean(c.ativo),
		produtos: conta.get(c.categoria_id as string) ?? 0,
	}));
}

/**
 * A foto de cada nicho em "O que você procura?" (migration 041).
 *
 * Consulta À PARTE e que nunca derruba a tela: sem a 041, a coluna
 * `capa_modelo_id` não existe, `disponivel` sai falso e a tela de
 * categorias abre igual, só sem o campo. Assim o código pode ir ao ar antes
 * da migration.
 */
export interface CapasDosNichos {
	disponivel: boolean;
	/** categoria_id → produto escolhido (ou null: automático). */
	escolhida: Record<string, string | null>;
	/** categoria_id → as peças que podem ser a foto: no site, com foto, em ordem de nome. */
	candidatas: Record<string, CandidataCapa[]>;
}

export async function carregarCapasDosNichos(): Promise<CapasDosNichos> {
	const supabase = await createClient();
	const [escolhas, pecas] = await Promise.all([
		supabase.from("vitrine_categoria").select("categoria_id, capa_modelo_id").is("deleted_at", null),
		supabase
			.from("modelo")
			.select("modelo_id, nome, destaque, foto_url, categoria_id")
			.is("deleted_at", null)
			.eq("vitrine_visivel", true)
			.not("foto_url", "is", null)
			.not("categoria_id", "is", null)
			.not("slug", "is", null),
	]);

	if (escolhas.error || pecas.error) {
		if (escolhas.error) console.warn("[capas] sem a 041 ou sem acesso:", escolhas.error.message);
		if (pecas.error) console.warn("[capas] não leu os produtos:", pecas.error.message);
		return { disponivel: false, escolhida: {}, candidatas: {} };
	}

	const escolhida: Record<string, string | null> = {};
	for (const e of escolhas.data ?? []) {
		escolhida[e.categoria_id as string] = (e.capa_modelo_id as string | null) ?? null;
	}

	const porNicho = new Map<string, CandidataCapa[]>();
	for (const m of pecas.data ?? []) {
		const cat = m.categoria_id as string;
		const lista = porNicho.get(cat) ?? [];
		lista.push({
			modelo_id: m.modelo_id as string,
			nome: m.nome as string,
			destaque: Boolean(m.destaque),
			foto_url: m.foto_url as string,
		});
		porNicho.set(cat, lista);
	}
	const candidatas: Record<string, CandidataCapa[]> = {};
	for (const [cat, lista] of porNicho) candidatas[cat] = ordenarCandidatas(lista);

	return { disponivel: true, escolhida, candidatas };
}

/* ----------------------------------------------------------------- tags --- */

export async function listarTags(): Promise<TagVitrine[]> {
	const supabase = await createClient();

	const [tags, ligacoes] = await Promise.all([
		supabase
			.from("vitrine_tag")
			.select("tag_id, nome, slug, tipo, ordem, ativo")
			.is("deleted_at", null)
			.order("tipo")
			.order("ordem"),
		supabase.from("modelo_tag").select("tag_id"),
	]);

	exigirSemErro(tags.error, "carregar as tags");
	exigirSemErro(ligacoes.error, "contar os produtos por tag");

	const conta = new Map<string, number>();
	for (const l of ligacoes.data ?? []) {
		const id = l.tag_id as string;
		conta.set(id, (conta.get(id) ?? 0) + 1);
	}

	return (tags.data ?? []).map(t => ({
		tag_id: t.tag_id as string,
		nome: t.nome as string,
		slug: t.slug as string,
		tipo: t.tipo as TipoTag,
		ordem: Number(t.ordem ?? 0),
		ativo: Boolean(t.ativo),
		produtos: conta.get(t.tag_id as string) ?? 0,
	}));
}

/* ------------------------------------------------------------- produtos --- */

export async function listarProdutosVitrine(): Promise<ProdutoVitrine[]> {
	const supabase = await createClient();

	const [modelos, ligacoes, precos] = await Promise.all([
		supabase
			.from("modelo")
			.select(
				"modelo_id, codigo, nome, foto_url, vitrine_visivel, disponibilidade, categoria_id, slug, descricao_site, prazo_producao, medidas, personalizavel, destaque, atacado, custo_producao",
			)
			.is("deleted_at", null)
			.eq("ativo", true)
			.order("nome"),
		supabase.from("modelo_tag").select("modelo_id, tag_id"),
		supabase
			.from("modelo_preco")
			.select("modelo_id, preco, quantidade_minima, eh_promocao")
			.is("deleted_at", null)
			.eq("ativo", true)
			.lte("quantidade_minima", 1)
			.order("quantidade_minima", { ascending: false }),
	]);

	exigirSemErro(modelos.error, "carregar os produtos");
	exigirSemErro(ligacoes.error, "carregar as tags dos produtos");
	exigirSemErro(precos.error, "carregar os preços");

	const tagsPorModelo = new Map<string, string[]>();
	for (const l of ligacoes.data ?? []) {
		const id = l.modelo_id as string;
		const lista = tagsPorModelo.get(id) ?? [];
		lista.push(l.tag_id as string);
		tagsPorModelo.set(id, lista);
	}

	// A promoção manda sobre o preço cheio — é a mesma regra da view pública.
	const precoBase = new Map<string, number>();
	const precoPromo = new Map<string, number>();
	for (const p of precos.data ?? []) {
		const id = p.modelo_id as string;
		const valor = Number(p.preco);
		if (!Number.isFinite(valor)) continue;
		// Maior quantidade mínima que ainda cabe em 1 unidade vence — é a mesma
		// regra da view pública, e manter as duas iguais evita a tela mostrar
		// um preço e o site, outro.
		const alvo = p.eh_promocao ? precoPromo : precoBase;
		if (!alvo.has(id)) alvo.set(id, valor);
	}

	return (modelos.data ?? []).map(m => ({
		modelo_id: m.modelo_id as string,
		codigo: (m.codigo as string | null) ?? null,
		nome: m.nome as string,
		foto_url: (m.foto_url as string | null) ?? null,
		vitrine_visivel: Boolean(m.vitrine_visivel),
		disponibilidade: (m.disponibilidade as Disponibilidade) ?? "SOB_ENCOMENDA",
		categoria_id: (m.categoria_id as string | null) ?? null,
		slug: (m.slug as string | null) ?? null,
		descricao_site: (m.descricao_site as string | null) ?? null,
		prazo_producao: (m.prazo_producao as string | null) ?? null,
		medidas: (m.medidas as string | null) ?? null,
		personalizavel: Boolean(m.personalizavel),
		destaque: Boolean(m.destaque),
		atacado: Boolean(m.atacado),
		tags: tagsPorModelo.get(m.modelo_id as string) ?? [],
		preco: precoBase.get(m.modelo_id as string) ?? null,
		precoPromo: precoPromo.get(m.modelo_id as string) ?? null,
		custo: m.custo_producao === null || m.custo_producao === undefined ? null : Number(m.custo_producao),
	}));
}

/* --------------------------------------------------------------- seções --- */

export async function listarSecoes(): Promise<SecaoVitrine[]> {
	const supabase = await createClient();

	const secoes = await supabase
		.from("vitrine_secao")
		.select(
			"secao_id, titulo, subtitulo, chamada, tema, ordem, ativo, filtro_categoria_id, filtro_tag_id, filtro_disponibilidade, filtro_personalizavel",
		)
		.is("deleted_at", null)
		.order("ordem");
	exigirSemErro(secoes.error, "carregar as seções do site");

	const ids = (secoes.data ?? []).map(s => s.secao_id as string);
	if (ids.length === 0) return [];

	const itens = await supabase
		.from("vitrine_secao_item")
		.select("secao_id, modelo_id, ordem, modelo(nome)")
		.in("secao_id", ids)
		.order("ordem");
	exigirSemErro(itens.error, "carregar os produtos das seções");

	const porSecao = new Map<string, SecaoVitrine["itens"]>();
	for (const i of itens.data ?? []) {
		const id = i.secao_id as string;
		const lista = porSecao.get(id) ?? [];
		// O join devolve objeto ou array conforme a cardinalidade inferida.
		const rel = i.modelo as { nome?: string } | { nome?: string }[] | null;
		const nome = Array.isArray(rel) ? (rel[0]?.nome ?? "") : (rel?.nome ?? "");
		lista.push({ modelo_id: i.modelo_id as string, nome, ordem: Number(i.ordem ?? 0) });
		porSecao.set(id, lista);
	}

	return (secoes.data ?? []).map(s => ({
		secao_id: s.secao_id as string,
		titulo: s.titulo as string,
		subtitulo: (s.subtitulo as string | null) ?? null,
		chamada: s.chamada as string,
		tema: s.tema as TemaSazonal,
		ordem: Number(s.ordem ?? 0),
		ativo: Boolean(s.ativo),
		filtro_categoria_id: (s.filtro_categoria_id as string | null) ?? null,
		filtro_tag_id: (s.filtro_tag_id as string | null) ?? null,
		filtro_disponibilidade: (s.filtro_disponibilidade as Disponibilidade | null) ?? null,
		filtro_personalizavel: Boolean(s.filtro_personalizavel),
		itens: porSecao.get(s.secao_id as string) ?? [],
	}));
}

/* ------------------------------------------------------------ config --- */

export async function carregarConfig(): Promise<ConfigVitrine> {
	const supabase = await createClient();
	const { data, error } = await supabase
		.from("vitrine_config")
		.select("config_id, loja_slug, whatsapp, instagram, publicado")
		.maybeSingle();
	exigirSemErro(error, "carregar a configuração da loja");

	if (!data) {
		return {
			config_id: null,
			loja_slug: "",
			whatsapp: null,
			instagram: null,
			publicado: false,
		};
	}

	return {
		config_id: data.config_id as string,
		loja_slug: data.loja_slug as string,
		whatsapp: (data.whatsapp as string | null) ?? null,
		instagram: (data.instagram as string | null) ?? null,
		publicado: Boolean(data.publicado),
	};
}

/* ------------------------------------------------------------- resumo --- */

export interface ResumoVitrine {
	visiveis: number;
	total: number;
	semPreco: number;
	semCategoria: number;
	semDescricao: number;
	secoesAtivas: number;
	publicado: boolean;
	/**
	 * O catálogo inteiro pela régua de `@/modules/vitrine/completude`.
	 *
	 * Os três contadores acima olham só o que já está **visível**, e isso
	 * responde "o site está quebrado?". Este responde a outra pergunta, que é
	 * a de quem acabou de subir produtos em lote: "o que falta para eles
	 * entrarem?" — e aí o que interessa é justamente o que ainda está fora.
	 */
	completude: ResumoCompletude;
}

/**
 * O que impede o site de ficar bom, contado numa passada só.
 *
 * Produto visível sem preço, sem categoria ou sem descrição some do site ou
 * aparece capenga — e é o tipo de coisa que ninguém descobre olhando a lista
 * de produtos, porque não há nada vermelho ali.
 */
export async function resumoVitrine(): Promise<ResumoVitrine> {
	const [produtos, secoes, config] = await Promise.all([
		listarProdutosVitrine(),
		listarSecoes(),
		carregarConfig(),
	]);

	const visiveis = produtos.filter(p => p.vitrine_visivel);
	return {
		visiveis: visiveis.length,
		total: produtos.length,
		semPreco: visiveis.filter(p => p.preco === null && p.precoPromo === null).length,
		semCategoria: visiveis.filter(p => p.categoria_id === null).length,
		semDescricao: visiveis.filter(p => !p.descricao_site).length,
		secoesAtivas: secoes.filter(s => s.ativo).length,
		publicado: config.publicado,
		completude: resumoDeCompletude(produtos),
	};
}
