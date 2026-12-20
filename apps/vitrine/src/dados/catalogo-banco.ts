import {
	DISPONIBILIDADES,
	filtrar,
	filtroDoLink,
	ordenar,
	type Catalogo,
	type Categoria,
	type Disponibilidade,
	type FiltroLink,
	type Produto,
	type Rotulo,
	type Secao,
} from "./loja";
import { temaValido } from "./tema";

/**
 * As linhas das quatro views públicas (migration 025) viram o `Catalogo` que
 * a loja já sabe desenhar. Função pura: recebe o que a API REST devolveu,
 * devolve estruturas — sem `fetch`, para dar para testar sem banco.
 *
 * O banco e o JSON não têm a mesma forma, e a diferença se resolve AQUI, uma
 * vez, e não em cada componente:
 *
 *   - o `id` do produto é o `slug` (é o que vai na URL da ficha);
 *   - a galeria vem da `fotos_publicas` (037), capa primeiro; sem ela, a
 *     `foto_url` sozinha; sem vídeo;
 *   - sem cores por produto: o leque "Nossas cores" mostra o que há, e a
 *     ficha diz "sob consulta";
 *   - campo de texto vazio vira "", e quem desenha decide se mostra;
 *   - o herói são os destaques com foto — no JSON era uma lista à mão.
 *
 * O que vem torto (preço que não é número, estado desconhecido) não derruba
 * a loja: o produto sem preço sai, o estado desconhecido vira "sob
 * encomenda", que é o que promete menos.
 */

export interface LinhaProduto {
	slug: string;
	nome: string;
	descricao: string | null;
	disponibilidade: string;
	personalizavel: boolean | null;
	destaque: boolean | null;
	atacado: boolean | null;
	prazo: string | null;
	medidas: string | null;
	forma: string | null;
	foto_url: string | null;
	categoria: string | null;
	/** `numeric` no Postgres: a API devolve número, mas pode vir texto. */
	preco: number | string | null;
	preco_de: number | string | null;
	ocasioes: string[] | null;
	temas: string[] | null;
}

export interface LinhaSecao {
	secao_id: string;
	titulo: string;
	subtitulo: string | null;
	chamada: string;
	tema: string | null;
	ordem: number | null;
	filtro_categoria: string | null;
	filtro_tag: string | null;
	filtro_tag_tipo: string | null;
	filtro_disponibilidade: string | null;
	filtro_personalizavel: boolean | null;
	produtos: string[] | null;
}

export interface LinhaCategoria {
	slug: string;
	nome: string;
	resumo: string | null;
	ordem: number | null;
}

export interface LinhaTag {
	slug: string;
	nome: string;
	tipo: string;
	ordem: number | null;
}

/** A galeria de um produto (`fotos_publicas`, migration 037). */
export interface LinhaFotos {
	slug: string;
	fotos: string[] | null;
}

/** A foto escolhida para um nicho (migration 041): o slug da categoria e o do produto. */
export interface LinhaCapa {
	categoria: string;
	produto: string;
}

export interface LinhasDoBanco {
	produtos: readonly LinhaProduto[];
	secoes: readonly LinhaSecao[];
	categorias: readonly LinhaCategoria[];
	tags: readonly LinhaTag[];
	/** Opcional: sem a 037, cada produto fica com a capa. */
	fotos?: readonly LinhaFotos[];
	/** Opcional: sem a 041, cada nicho escolhe a foto sozinho. */
	capas?: readonly LinhaCapa[];
}

/** As colunas que cada view entrega — `select` da API REST. */
export const COLUNAS = {
	catalogo_publico:
		"loja_slug,slug,nome,descricao,disponibilidade,personalizavel,destaque,atacado,prazo,medidas,forma,foto_url,categoria,preco,preco_de,ocasioes,temas",
	secoes_publicas:
		"loja_slug,secao_id,titulo,subtitulo,chamada,tema,ordem,filtro_categoria,filtro_tag,filtro_tag_tipo,filtro_disponibilidade,filtro_personalizavel,produtos",
	categorias_publicas: "loja_slug,slug,nome,resumo,ordem",
	tags_publicas: "loja_slug,slug,nome,tipo,ordem",
	fotos_publicas: "loja_slug,slug,fotos",
	capas_publicas: "loja_slug,categoria,produto",
} as const;

/** Quantas peças passam no herói: as gotas em volta da foto grande. */
export const MAXIMO_NO_HEROI = 6;

/** Quantas peças uma seção sem escolha à mão puxa do filtro dela. */
export const MAXIMO_NA_SECAO = 12;

function texto(v: string | null | undefined): string {
	return typeof v === "string" ? v.trim() : "";
}

function numero(v: number | string | null | undefined): number | null {
	if (v === null || v === undefined || v === "") return null;
	const n = typeof v === "number" ? v : Number(v);
	return Number.isFinite(n) ? n : null;
}

function disponibilidade(v: string | null | undefined): Disponibilidade | null {
	return DISPONIBILIDADES.find(d => d === v) ?? null;
}

const porOrdemENome = (a: { ordem: number | null; nome: string }, b: { ordem: number | null; nome: string }) =>
	(a.ordem ?? Number.MAX_SAFE_INTEGER) - (b.ordem ?? Number.MAX_SAFE_INTEGER) ||
	a.nome.localeCompare(b.nome, "pt-BR");

/**
 * A galeria em ordem, sem vazio nem repetida. Sem galeria (antes da 037, ou
 * produto que nunca passou pela tela nova), a capa sozinha.
 */
function fotosDoProduto(l: LinhaProduto, galeria: readonly (string | null)[]): string[] {
	const lista = galeria.map(texto).filter(Boolean);
	const capa = texto(l.foto_url);
	if (lista.length === 0 && capa) lista.push(capa);
	return [...new Set(lista)];
}

export function produtoDaLinha(l: LinhaProduto, galeria: readonly (string | null)[] = []): Produto | null {
	if (!l.slug) return null;
	// Sem preço (ou com um que não preste) o produto entra SOB CONSULTA: o
	// catálogo vai ao ar antes dos preços, e eles chegam um a um.
	const lido = numero(l.preco);
	const preco = lido !== null && lido > 0 ? lido : null;
	const precoDe = numero(l.preco_de);
	const fotos = fotosDoProduto(l, galeria);
	return {
		id: l.slug,
		nome: texto(l.nome),
		categoria: texto(l.categoria),
		ocasioes: l.ocasioes ?? [],
		temas: l.temas ?? [],
		personalizavel: l.personalizavel === true,
		disponibilidade: disponibilidade(l.disponibilidade) ?? "SOB_ENCOMENDA",
		preco,
		// "De R$ 10 por R$ 12" não é promoção: só vale o preço cheio maior.
		precoDe: preco !== null && precoDe !== null && precoDe > preco ? precoDe : null,
		cores: [],
		descricao: texto(l.descricao),
		prazo: texto(l.prazo),
		medidas: texto(l.medidas),
		destaque: l.destaque === true,
		atacado: l.atacado === true,
		forma: texto(l.forma),
		...(fotos.length > 0 ? { fotos } : {}),
	};
}

function filtroDaSecao(l: LinhaSecao): FiltroLink {
	const f: FiltroLink = {};
	if (l.filtro_categoria) f.categoria = l.filtro_categoria;
	if (l.filtro_tag && l.filtro_tag_tipo === "OCASIAO") f.ocasiao = l.filtro_tag;
	if (l.filtro_tag && l.filtro_tag_tipo === "TEMA") f.tema = l.filtro_tag;
	const d = disponibilidade(l.filtro_disponibilidade);
	if (d) f.disponibilidade = d;
	if (l.filtro_personalizavel === true) f.personalizavel = true;
	return f;
}

export function montarCatalogo(linhas: LinhasDoBanco): Catalogo {
	const galerias = new Map((linhas.fotos ?? []).map(g => [g.slug, g.fotos ?? []]));
	const produtos = linhas.produtos
		.map(l => produtoDaLinha(l, galerias.get(l.slug)))
		.filter((p): p is Produto => p !== null)
		.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

	// Nicho sem produto no site sai do menu: tocar nele daria uma lista
	// vazia. Volta sozinho quando o primeiro produto dele for ligado.
	const comProduto = new Set(produtos.map(p => p.categoria));
	// A foto escolhida no sistema. Sem escolha, `capaDoNicho` decide sozinha.
	const capas = new Map((linhas.capas ?? []).map(c => [c.categoria, c.produto]));
	const categorias: Categoria[] = [...linhas.categorias]
		.sort(porOrdemENome)
		.filter(c => comProduto.has(c.slug))
		.map(c => {
			const capa = capas.get(c.slug);
			return { id: c.slug, nome: texto(c.nome), resumo: texto(c.resumo), ...(capa ? { capa } : {}) };
		});

	const tags = [...linhas.tags].sort(porOrdemENome);
	const rotulo = (t: LinhaTag): Rotulo => ({ id: t.slug, nome: texto(t.nome) });
	const ocasioes = tags.filter(t => t.tipo === "OCASIAO").map(rotulo);
	const temasProduto = tags.filter(t => t.tipo === "TEMA").map(rotulo);

	const nomes = { categorias, ocasioes, temasProduto };
	const existe = new Set(produtos.map(p => p.id));

	const secoes: Secao[] = [...linhas.secoes]
		.sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0))
		.map(l => {
			const filtro = filtroDaSecao(l);
			const escolhidos = (l.produtos ?? []).filter(slug => existe.has(slug));
			/*
			 * Seção sem peça escolhida à mão mostra as do filtro dela. Sem
			 * isto, criar "Natal" com o filtro certo e esquecer de povoar
			 * daria uma seção que some da home sem dizer por quê.
			 */
			const doFiltro =
				escolhidos.length > 0 || Object.keys(filtro).length === 0
					? []
					: ordenar(filtrar(produtos, filtroDoLink(filtro), nomes), "relevancia")
							.slice(0, MAXIMO_NA_SECAO)
							.map(p => p.id);
			return {
				id: l.secao_id,
				tema: temaValido(l.tema) ?? "neutro",
				titulo: texto(l.titulo),
				subtitulo: texto(l.subtitulo),
				chamada: texto(l.chamada),
				filtro,
				produtos: escolhidos.length > 0 ? escolhidos : doFiltro,
			};
		});

	const heroi = produtos
		.filter(p => p.destaque && (p.fotos?.length ?? 0) > 0)
		.slice(0, MAXIMO_NO_HEROI)
		.map(p => p.id);

	return { produtos, categorias, ocasioes, temasProduto, secoes, heroi };
}
