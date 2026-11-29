/**
 * Catálogo fictício das amostras.
 *
 * Dados locais de propósito: as amostras existem para comparar direção visual,
 * e nenhuma delas deve depender do Supabase. Quando a Vitrine for real, isto
 * dá lugar a uma leitura de view pública.
 */
import dados from "./amostras.json";

export interface Produto {
	id: string;
	nome: string;
	categoria: string;
	ocasiao: string;
	preco: number;
	precoDe: number | null;
	cores: string[];
	esgotado: boolean;
	descricao: string;
	prazo: string;
	medidas: string;
}

export interface Secao {
	id: string;
	tema: TemaId;
	titulo: string;
	subtitulo: string;
	chamada: string;
	produtos: string[];
}

export type TemaId = "neutro" | "natal" | "professores" | "religioso";

export interface Tema {
	id: TemaId;
	nome: string;
}

export const produtos = dados.produtos as Produto[];
export const secoes = dados.secoes as Secao[];
export const temas = dados.temas as Tema[];

export function produtoPorId(id: string): Produto | undefined {
	return produtos.find(p => p.id === id);
}

export function produtosDaSecao(secao: Secao): Produto[] {
	return secao.produtos.map(produtoPorId).filter((p): p is Produto => p !== undefined);
}

const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function preco(v: number): string {
	return BRL.format(v);
}

/** Mensagem pronta do carrinho, que é como o pedido chega de verdade. */
export function linkWhatsApp(itens: Produto[]): string {
	const linhas = itens.map(i => `• ${i.nome} — ${preco(i.preco)}`).join("\n");
	const total = itens.reduce((s, i) => s + i.preco, 0);
	const texto = `Oi! Quero pedir:\n${linhas}\n\nTotal: ${preco(total)}`;
	return `https://wa.me/?text=${encodeURIComponent(texto)}`;
}
