/**
 * Os filtros da lista "Produtos no site" do sistema.
 *
 * A lista só filtrava por "no site / fora", pelo que falta e por nome. Com
 * dezenas de produtos chegando por carga em lote, o usuário pediu mais tipos
 * de filtro (2026-12-20): por nicho, por ocasião ou tema, por prazo, por
 * preço e pelos destaques da página inicial.
 *
 * Entre filtros diferentes vale E: "Confeitaria" + "sem preço" são os
 * produtos de confeitaria que estão sem preço.
 */

import { normalizarBusca, palavrasDaBusca } from "@/modules/pedido/busca";
import type { Disponibilidade } from "./estrutura";

/** O valor do filtro de categoria para os produtos que ainda não têm uma. */
export const SEM_CATEGORIA = "__sem__";

export type OndeEsta = "todos" | "no-site" | "fora";
export type FiltroPreco = "todos" | "com" | "sem";

export interface FiltroProdutosSite {
	busca: string;
	onde: OndeEsta;
	/** Id da categoria, `SEM_CATEGORIA` ou `null` para todas. */
	categoria: string | null;
	/** Id da ocasião ou do tema, ou `null` para todos. */
	tag: string | null;
	entrega: Disponibilidade | null;
	preco: FiltroPreco;
	soDestaques: boolean;
}

export const FILTRO_VAZIO: FiltroProdutosSite = {
	busca: "",
	onde: "todos",
	categoria: null,
	tag: null,
	entrega: null,
	preco: "todos",
	soDestaques: false,
};

export interface ProdutoFiltravel {
	readonly nome: string;
	readonly codigo: string | null;
	readonly vitrine_visivel: boolean;
	readonly categoria_id: string | null;
	readonly tags: readonly string[];
	readonly disponibilidade: Disponibilidade;
	readonly preco: number | null;
	readonly precoPromo: number | null;
	readonly destaque: boolean;
}

/** Tem preço quando há o de varejo ou o de promoção — é o que o site mostra. */
export function temPreco(p: Pick<ProdutoFiltravel, "preco" | "precoPromo">): boolean {
	return p.preco !== null || p.precoPromo !== null;
}

/**
 * O produto passa no filtro?
 *
 * A busca procura no nome e no código, sem acento e sem maiúscula, e cada
 * palavra digitada precisa aparecer: "carimbo bebe" acha "Carimbos para
 * doces — bebê".
 */
export function passaNoFiltro(p: ProdutoFiltravel, f: FiltroProdutosSite): boolean {
	if (f.onde === "no-site" && !p.vitrine_visivel) return false;
	if (f.onde === "fora" && p.vitrine_visivel) return false;

	if (f.categoria === SEM_CATEGORIA) {
		if (p.categoria_id !== null) return false;
	} else if (f.categoria !== null && p.categoria_id !== f.categoria) {
		return false;
	}

	if (f.tag !== null && !p.tags.includes(f.tag)) return false;
	if (f.entrega !== null && p.disponibilidade !== f.entrega) return false;
	if (f.preco === "com" && !temPreco(p)) return false;
	if (f.preco === "sem" && temPreco(p)) return false;
	if (f.soDestaques && !p.destaque) return false;

	const palavras = palavrasDaBusca(f.busca);
	if (palavras.length > 0) {
		const onde = normalizarBusca(`${p.nome} ${p.codigo ?? ""}`);
		if (!palavras.every(w => onde.includes(w))) return false;
	}
	return true;
}

/**
 * Quantos filtros, além de "onde está" e da busca, estão ligados.
 *
 * É o que decide se o botão "Limpar filtros" aparece: os dois de fora têm
 * controle próprio sempre à vista.
 */
export function filtrosAtivos(f: FiltroProdutosSite): number {
	return (
		Number(f.categoria !== null) +
		Number(f.tag !== null) +
		Number(f.entrega !== null) +
		Number(f.preco !== "todos") +
		Number(f.soDestaques)
	);
}
