/**
 * Preço por canal de venda: quanto cobrar para que, depois da taxa do
 * canal, sobre um valor líquido escolhido.
 *
 * Como cada preço é montado a partir do mesmo líquido, o ganho por peça é
 * igual em todos os canais — só o preço de etiqueta muda. A calculadora
 * mostra o ganho uma vez só por causa disso, e o teste confere a igualdade.
 *
 * Não importa Supabase, React nem Next.
 */

export interface FaixaShopee {
	/** Preço de anúncio a partir do qual a faixa vale. */
	min: number;
	max: number;
	/** Comissão em fração (0,2 = 20%). */
	pct: number;
	/** Taxa fixa por item vendido, em reais. */
	fixo: number;
	rotulo: string;
}

/** Tabela oficial da Shopee, 2026. */
export const FAIXAS_SHOPEE: readonly FaixaShopee[] = [
	{ min: 0, max: 79.99, pct: 0.2, fixo: 4, rotulo: "20% + R$ 4" },
	{ min: 80, max: 99.99, pct: 0.14, fixo: 16, rotulo: "14% + R$ 16" },
	{ min: 100, max: 199.99, pct: 0.14, fixo: 20, rotulo: "14% + R$ 20" },
	{ min: 200, max: 499.99, pct: 0.14, fixo: 26, rotulo: "14% + R$ 26" },
	{ min: 500, max: Infinity, pct: 0.14, fixo: 26, rotulo: "14% + R$ 26" },
];

/**
 * Preço de anúncio na Shopee para receber `liquido` por peça.
 *
 * A faixa depende do próprio preço, então testa uma a uma até achar a que
 * contém o resultado. Nulo se não há o que cobrar.
 */
export function precoShopee(liquido: number): { preco: number; faixa: FaixaShopee } | null {
	if (!(liquido > 0)) return null;
	for (const faixa of FAIXAS_SHOPEE) {
		const preco = (liquido + faixa.fixo) / (1 - faixa.pct);
		if (preco >= faixa.min && preco <= faixa.max + 0.005) return { preco, faixa };
	}
	const faixa = FAIXAS_SHOPEE.at(-1)!;
	return { preco: (liquido + faixa.fixo) / (1 - faixa.pct), faixa };
}

/**
 * Preço para o consignatário cobrar, de modo que, descontada a comissão
 * dele, sobre `liquido` por peça. `comissao` em fração (0,3 = 30%).
 */
export function precoConsignado(
	liquido: number,
	comissao: number
): { preco: number; comissao: number } | null {
	if (!(liquido > 0) || !(comissao >= 0 && comissao < 1)) return null;
	const preco = liquido / (1 - comissao);
	return { preco, comissao: preco * comissao };
}
