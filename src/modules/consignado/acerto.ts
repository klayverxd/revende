/**
 * O acerto que nasce de uma conferência.
 *
 * O acerto antigo era de um ENVIO. Como a conferência passou a ser da loja,
 * o acerto também é: ele fecha tudo o que foi vendido desde a visita
 * anterior, venha de qual envio vier.
 *
 * **Quem recebe do cliente decide o que o acerto mostra**, e é a confusão
 * mais cara deste módulo:
 *
 *   EMPRESA — os clientes pagam a você. Você DEVE à loja a comissão dela.
 *   LOJA    — os clientes pagam ao lojista. Ele DEVE a você o preço menos
 *             a comissão.
 *
 * O mesmo par de números, com o sinal trocado. Um acerto que mostra o número
 * errado faz você pagar o que tinha a receber.
 *
 * Não importa Supabase, React nem Next.
 */

import { arredondar } from "@/lib/format";
import { calcularAcertoComissao, type ModeloAcerto } from "@/modules/acerto/calcular";

export const QUEM_RECEBE = ["EMPRESA", "LOJA"] as const;
export type QuemRecebe = (typeof QUEM_RECEBE)[number];

export const ROTULO_QUEM_RECEBE: Record<QuemRecebe, string> = {
	EMPRESA: "Os clientes pagam a você",
	LOJA: "Os clientes pagam ao lojista",
};

export interface ConfigAcerto {
	readonly modeloAcerto: ModeloAcerto;
	/** Parte fixa da comissão, por acerto. */
	readonly comissaoFixa: number;
	/** Fração: 30% é 0.3. */
	readonly comissaoPct: number;
	/** Quanto você cobra por unidade vendida, no modelo VALOR_MINIMO. */
	readonly valorMinimoUnit?: number | null;
}

export interface ItemVendido {
	readonly modeloId: string;
	readonly qtdVendida: number;
	readonly precoUnitario: number;
}

export interface ResultadoAcerto {
	/** Vendidos × preço praticado. */
	readonly valorBruto: number;
	readonly comissao: number;
	/** O que sobra para você depois da comissão. */
	readonly valorLiquido: number;
	/** O número que o acerto mostra, já no sentido certo. */
	readonly valorDoAcerto: number;
	/** `true` quando o dinheiro sai de você para a loja. */
	readonly vocePaga: boolean;
	readonly saldoAnterior: number;
	/** Com o que sobrou do acerto passado. */
	readonly total: number;
	readonly qtdVendida: number;
}

/**
 * Monta o acerto de uma conferência.
 *
 * `VALOR_MINIMO` não usa comissão: você cobra um valor fixo por unidade e o
 * que o lojista cobra do cliente não te diz respeito. Nesse modelo o sentido
 * é sempre "a loja te paga", mesmo quando os clientes pagam a você — porque o
 * que você recebeu a mais já é seu.
 */
export function montarAcerto(
	itens: readonly ItemVendido[],
	config: ConfigAcerto,
	quemRecebe: QuemRecebe,
	saldoAnterior = 0,
): ResultadoAcerto {
	let valorBruto = 0;
	let qtdVendida = 0;
	for (const i of itens) {
		const qtd = Math.max(0, i.qtdVendida);
		qtdVendida += qtd;
		valorBruto += qtd * Math.max(0, i.precoUnitario);
	}

	if (config.modeloAcerto === "VALOR_MINIMO") {
		const aReceber = qtdVendida * Math.max(0, config.valorMinimoUnit ?? 0);
		return {
			valorBruto: arredondar(valorBruto, 2),
			comissao: 0,
			valorLiquido: arredondar(aReceber, 2),
			valorDoAcerto: arredondar(aReceber, 2),
			vocePaga: false,
			saldoAnterior: arredondar(saldoAnterior, 2),
			total: arredondar(aReceber + saldoAnterior, 2),
			qtdVendida,
		};
	}

	const { comissaoCalculada, valorLiquido } = calcularAcertoComissao(
		valorBruto,
		config.comissaoFixa,
		config.comissaoPct,
	);

	const vocePaga = quemRecebe === "EMPRESA";
	const valorDoAcerto = vocePaga ? comissaoCalculada : valorLiquido;

	return {
		valorBruto: arredondar(valorBruto, 2),
		comissao: arredondar(comissaoCalculada, 2),
		valorLiquido: arredondar(valorLiquido, 2),
		valorDoAcerto: arredondar(valorDoAcerto, 2),
		vocePaga,
		saldoAnterior: arredondar(saldoAnterior, 2),
		total: arredondar(valorDoAcerto + saldoAnterior, 2),
		qtdVendida,
	};
}

/* ------------------------------------------------------ comissão e preço --- */

/**
 * O alerta da comissão fixa.
 *
 * Comissão percentual acompanha o preço: vendeu mais barato, a loja ganha
 * menos junto. Comissão fixa não acompanha — ela continua inteira, e **todo
 * o desconto sai da sua parte**. Numa promoção isso é fácil de não perceber,
 * e é o jeito mais discreto de vender no prejuízo.
 */
export function avisoDeComissaoFixa(
	precoCheio: number,
	precoPraticado: number,
	config: ConfigAcerto,
): string | null {
	if (config.modeloAcerto !== "COMISSAO") return null;
	if (config.comissaoFixa <= 0) return null;
	if (!(precoPraticado < precoCheio)) return null;

	const desconto = arredondar(precoCheio - precoPraticado, 2);
	return `A comissão fixa de ${config.comissaoFixa.toFixed(2).replace(".", ",")} não muda com o desconto: os ${desconto
		.toFixed(2)
		.replace(".", ",")} a menos por peça saem inteiros da sua parte.`;
}

/* --------------------------------------------------------- Pix recebidos --- */

export interface DivergenciaPix {
	readonly esperado: number;
	readonly recebido: number;
	readonly diferenca: number;
	readonly ha: boolean;
	readonly explicacao: string | null;
}

/**
 * Compara o que a conferência diz que foi vendido com os Pix que chegaram.
 *
 * Só faz sentido quando os clientes pagam a você (modo EMPRESA): a diferença
 * é o que foi vendido e não chegou — tipicamente uma venda paga em dinheiro
 * que ficou na loja.
 */
export function divergenciaDePix(
	valorBruto: number,
	pixRecebidos: readonly number[],
): DivergenciaPix {
	const recebido = pixRecebidos.reduce((s, v) => s + Math.max(0, v), 0);
	const diferenca = arredondar(valorBruto - recebido, 2);
	const ha = Math.abs(diferenca) >= 0.01;

	let explicacao: string | null = null;
	if (ha && diferenca > 0) {
		explicacao = "Vendeu mais do que entrou em Pix. Pode ter venda paga em dinheiro na loja.";
	} else if (ha) {
		explicacao = "Entrou mais Pix do que a conferência explica. Confira se algum pagamento é de outra loja.";
	}

	return { esperado: arredondar(valorBruto, 2), recebido: arredondar(recebido, 2), diferenca, ha, explicacao };
}
