/**
 * Preço com data de vigência.
 *
 * Preço de consignado não é um número no cadastro: é uma linha do tempo. Uma
 * peça enviada em março e vendida em junho foi vendida pelo preço que valia
 * quando saiu da prateleira, não pelo que está no cadastro hoje — e sem isso
 * qualquer reajuste reescreve o passado e o acerto de março deixa de bater
 * com o que o lojista recebeu.
 *
 * Duas camadas, e a mais específica vence inteira: existindo preço daquela
 * loja, ele manda, mesmo que o geral tenha uma vigência mais recente. Preço
 * de loja é negociação, não desatualização.
 *
 * Não importa Supabase, React nem Next.
 */

export interface Vigencia {
	readonly modeloId: string;
	/** `null` é o preço geral, que vale para toda loja sem exceção própria. */
	readonly revendedorId: string | null;
	readonly preco: number;
	/** `YYYY-MM-DD`. */
	readonly vigenteDe: string;
}

/** A linha que vale numa data, ou `null` se nenhuma começou ainda. */
export function vigenciaEm(
	vigencias: readonly Vigencia[],
	modeloId: string,
	revendedorId: string | null,
	data: string,
): Vigencia | null {
	const candidatas = vigencias.filter(
		v => v.modeloId === modeloId && v.vigenteDe <= data,
	);
	if (candidatas.length === 0) return null;

	const daLoja = revendedorId
		? candidatas.filter(v => v.revendedorId === revendedorId)
		: [];
	const aplicaveis = daLoja.length > 0 ? daLoja : candidatas.filter(v => v.revendedorId === null);
	if (aplicaveis.length === 0) return null;

	return aplicaveis.reduce((a, b) => (b.vigenteDe > a.vigenteDe ? b : a));
}

export function precoVigente(
	vigencias: readonly Vigencia[],
	modeloId: string,
	revendedorId: string | null,
	data: string,
): number | null {
	return vigenciaEm(vigencias, modeloId, revendedorId, data)?.preco ?? null;
}

/** O preço que passa a valer DEPOIS de uma data — o próximo degrau da escada. */
export function proximaVigencia(
	vigencias: readonly Vigencia[],
	modeloId: string,
	revendedorId: string | null,
	data: string,
): Vigencia | null {
	const futuras = vigencias.filter(
		v =>
			v.modeloId === modeloId &&
			v.vigenteDe > data &&
			(revendedorId ? v.revendedorId === revendedorId || v.revendedorId === null : v.revendedorId === null),
	);
	if (futuras.length === 0) return null;
	return futuras.reduce((a, b) => (b.vigenteDe < a.vigenteDe ? b : a));
}

/* ------------------------------------------- mudança de preço sem visita --- */

export const REGRAS_SEM_CONTAGEM = ["ANTIGO", "NOVO", "EXIGIR_CONFERENCIA"] as const;
export type RegraSemContagem = (typeof REGRAS_SEM_CONTAGEM)[number];

export const ROTULO_REGRA: Record<RegraSemContagem, string> = {
	ANTIGO: "Preço antigo até a próxima conferência",
	NOVO: "Preço novo já no período em aberto",
	EXIGIR_CONFERENCIA: "Exigir conferência remota antes de mudar",
};

/**
 * O preço decidido para o usuário em 2026-11-29: **ANTIGO**.
 *
 * O período em aberto fecha pelo preço que valia quando as peças foram
 * enviadas. É o mais conservador para o lojista, que combinou aquele preço
 * quando recebeu a mercadoria.
 */
export const REGRA_PADRAO: RegraSemContagem = "ANTIGO";

export interface PrecoDoPeriodoAberto {
	readonly preco: number | null;
	/** Verdadeiro quando o sistema não deixa seguir sem uma contagem. */
	readonly exigeConferencia: boolean;
	readonly explicacao: string;
}

/**
 * Qual preço vale para o que foi vendido entre a última conferência e uma
 * mudança de preço combinada por fora, sem visita.
 *
 * Com uma conferência remota não se chega aqui: ela fecha o período na data
 * certa, e cada metade sai pelo seu próprio preço.
 */
export function precoDoPeriodoAberto(
	regra: RegraSemContagem,
	precoAntigo: number | null,
	precoNovo: number | null,
): PrecoDoPeriodoAberto {
	if (regra === "EXIGIR_CONFERENCIA") {
		return {
			preco: null,
			exigeConferencia: true,
			explicacao:
				"Peça uma conferência remota ao lojista antes de aplicar o preço novo: ela fecha o período que ficou em aberto.",
		};
	}
	if (regra === "NOVO") {
		return {
			preco: precoNovo,
			exigeConferencia: false,
			explicacao: "O preço novo vale também para o que foi vendido desde a última conferência.",
		};
	}
	return {
		preco: precoAntigo,
		exigeConferencia: false,
		explicacao:
			"O que foi vendido desde a última conferência sai pelo preço antigo; o novo passa a valer da conferência em diante.",
	};
}
