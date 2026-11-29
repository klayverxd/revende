/**
 * A conferência: contar o que está na loja e descobrir o que foi vendido.
 *
 * A regra inteira cabe numa linha — **vendido é o que sumiu sem explicação**:
 *
 *     vendidos = saldo esperado − perdas registradas − contados
 *
 * O saldo esperado vem do livro (`saldo.ts`) e já embute tudo o que foi
 * enviado, reposto e retirado desde a última visita. As perdas são as desta
 * conferência, que ainda não estão no livro.
 *
 * Peça que falta sem explicação conta como vendida. Isso é decisão, não
 * descuido: se a peça quebrou ou sumiu, registra-se a perda e ela sai da
 * conta — caso contrário o dinheiro é cobrado, que é o comportamento seguro
 * para quem consignou a mercadoria.
 *
 * Não importa Supabase, React nem Next.
 */

export interface LinhaContagem {
	readonly modeloId: string;
	/** O que o livro diz que devia estar lá. */
	readonly saldoEsperado: number;
	readonly qtdContada: number;
	readonly qtdPerda: number;
	readonly motivoPerda?: string | null;
	readonly precoUnitario?: number | null;
}

export type ProblemaConferencia = "VENDIDOS_NEGATIVOS" | "PERDA_SEM_MOTIVO" | "CONTAGEM_NEGATIVA";

export interface LinhaConferida extends LinhaContagem {
	readonly qtdVendida: number;
	readonly valorTotal: number;
	readonly problema: ProblemaConferencia | null;
}

/**
 * Uma linha da contagem.
 *
 * Vendidos negativos querem dizer que apareceu peça a mais do que o livro
 * previa — contagem errada, envio não lançado ou devolução registrada duas
 * vezes. Não se arredonda para zero: o número fica negativo de propósito,
 * para a tela mostrar o que não fecha.
 */
export function conferirLinha(linha: LinhaContagem): LinhaConferida {
	const esperado = Math.trunc(linha.saldoEsperado);
	const contada = Math.trunc(linha.qtdContada);
	const perda = Math.trunc(linha.qtdPerda);
	const vendida = esperado - perda - contada;
	const preco = linha.precoUnitario ?? 0;

	let problema: ProblemaConferencia | null = null;
	if (contada < 0 || perda < 0) problema = "CONTAGEM_NEGATIVA";
	else if (perda > 0 && !linha.motivoPerda?.trim()) problema = "PERDA_SEM_MOTIVO";
	else if (vendida < 0) problema = "VENDIDOS_NEGATIVOS";

	return {
		...linha,
		qtdContada: contada,
		qtdPerda: perda,
		qtdVendida: vendida,
		valorTotal: Math.max(0, vendida) * Math.max(0, preco),
		problema,
	};
}

export interface ResultadoConferencia {
	readonly linhas: readonly LinhaConferida[];
	/** Falso enquanto houver qualquer problema: a conferência não fecha. */
	readonly podeFechar: boolean;
	readonly totalVendido: number;
	readonly totalContado: number;
	readonly totalPerda: number;
	readonly valorBruto: number;
	readonly problemas: readonly LinhaConferida[];
}

export function conferirContagem(
	linhas: readonly LinhaContagem[],
): ResultadoConferencia {
	const conferidas = linhas.map(conferirLinha);
	const problemas = conferidas.filter(l => l.problema !== null);

	let totalVendido = 0;
	let totalContado = 0;
	let totalPerda = 0;
	let valorBruto = 0;
	for (const l of conferidas) {
		totalVendido += Math.max(0, l.qtdVendida);
		totalContado += l.qtdContada;
		totalPerda += l.qtdPerda;
		valorBruto += l.valorTotal;
	}

	return {
		linhas: conferidas,
		podeFechar: problemas.length === 0 && conferidas.length > 0,
		totalVendido,
		totalContado,
		totalPerda,
		valorBruto,
		problemas,
	};
}

export const MENSAGEM_PROBLEMA: Record<ProblemaConferencia, string> = {
	VENDIDOS_NEGATIVOS:
		"Contagem maior do que o esperado. Faltou lançar um envio, ou a devolução entrou duas vezes.",
	PERDA_SEM_MOTIVO: "Perda precisa de motivo.",
	CONTAGEM_NEGATIVA: "Quantidade não pode ser negativa.",
};

export interface MovimentoGerado {
	readonly modeloId: string;
	readonly tipo: "VENDA" | "PERDA" | "SALDO_INICIAL";
	readonly delta: number;
	readonly motivo?: string | null;
	readonly precoUnitario?: number | null;
}

/**
 * Os movimentos que uma conferência fechada lança no livro.
 *
 * Nenhum deles é "definir o saldo como X". O saldo resultante **cai** em cima
 * do contado porque esperado − perda − venda = contado, por construção. Um
 * movimento de "setar saldo" quebraria o livro: a soma deixaria de ser o
 * saldo, e toda consulta teria de saber onde foi o último marco.
 */
/**
 * A conferência INICIAL é outra coisa, e por isso tem função própria.
 *
 * Ela não descobre o que foi vendido: ela **declara** o que já estava na
 * prateleira quando o sistema entrou. Passar essa contagem pela regra normal
 * daria `vendidos = 0 − contado`, ou seja, negativo em tudo, e a conferência
 * nunca fecharia — justamente na primeira visita de cada loja nova.
 *
 * Só serve para loja sem nenhum movimento. Loja convertida já tem marco zero:
 * a própria sequência de envios.
 */
export interface ResultadoSaldoInicial {
	readonly linhas: readonly { modeloId: string; qtdContada: number; precoUnitario: number | null }[];
	readonly podeFechar: boolean;
	readonly totalContado: number;
	readonly valorNaPrateleira: number;
}

export function conferirSaldoInicial(
	linhas: readonly LinhaContagem[],
): ResultadoSaldoInicial {
	const limpas = linhas
		.map(l => ({
			modeloId: l.modeloId,
			qtdContada: Math.trunc(l.qtdContada),
			precoUnitario: l.precoUnitario ?? null,
		}))
		.filter(l => l.qtdContada > 0);

	return {
		linhas: limpas,
		// Uma loja que não tem nada também não tem saldo inicial a declarar.
		podeFechar: limpas.length > 0 && limpas.every(l => l.qtdContada > 0),
		totalContado: limpas.reduce((s, l) => s + l.qtdContada, 0),
		valorNaPrateleira: limpas.reduce(
			(s, l) => s + l.qtdContada * Math.max(0, l.precoUnitario ?? 0),
			0,
		),
	};
}

export function movimentosDoSaldoInicial(
	resultado: ResultadoSaldoInicial,
): MovimentoGerado[] {
	return resultado.linhas.map(l => ({
		modeloId: l.modeloId,
		tipo: "SALDO_INICIAL" as const,
		delta: l.qtdContada,
		precoUnitario: l.precoUnitario,
	}));
}

export function movimentosDaConferencia(
	resultado: ResultadoConferencia,
): MovimentoGerado[] {
	const movimentos: MovimentoGerado[] = [];
	for (const l of resultado.linhas) {
		if (l.problema !== null) continue;
		if (l.qtdPerda > 0) {
			movimentos.push({
				modeloId: l.modeloId,
				tipo: "PERDA",
				delta: -l.qtdPerda,
				motivo: l.motivoPerda ?? null,
				precoUnitario: l.precoUnitario ?? null,
			});
		}
		if (l.qtdVendida > 0) {
			movimentos.push({
				modeloId: l.modeloId,
				tipo: "VENDA",
				delta: -l.qtdVendida,
				precoUnitario: l.precoUnitario ?? null,
			});
		}
	}
	return movimentos;
}
