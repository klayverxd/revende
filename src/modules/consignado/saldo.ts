/**
 * O livro de movimentações de uma loja.
 *
 * O consignado era centrado no envio: para saber o que estava na prateleira,
 * era preciso percorrer os envios e descontar o que cada um já tinha vendido
 * ou devolvido. Isso amarrava toda conferência a um envio e tornava
 * impossível devolver uma peça sem dizer de qual envio ela veio.
 *
 * Aqui o saldo é a soma de movimentos com sinal. Nada depende de nada: cada
 * movimento existe por si, e o saldo de qualquer momento é a soma dos
 * movimentos até ali.
 *
 * Não importa Supabase, React nem Next.
 */

export const TIPOS_MOVIMENTO = [
	"SALDO_INICIAL",
	"ENVIO",
	"REPOSICAO",
	"RETIRADA",
	"VENDA",
	"PERDA",
	"AJUSTE",
] as const;

export type TipoMovimento = (typeof TIPOS_MOVIMENTO)[number];

export const ROTULO_MOVIMENTO: Record<TipoMovimento, string> = {
	SALDO_INICIAL: "Saldo inicial",
	ENVIO: "Envio",
	REPOSICAO: "Reposição",
	RETIRADA: "Retirada",
	VENDA: "Venda",
	PERDA: "Perda",
	AJUSTE: "Ajuste",
};

/**
 * Para onde cada tipo empurra o saldo da loja.
 *
 * `0` é o ajuste, que é o único livre para os dois lados — e é por isso que
 * ele exige motivo.
 */
export const SINAL: Record<TipoMovimento, -1 | 0 | 1> = {
	SALDO_INICIAL: 1,
	ENVIO: 1,
	REPOSICAO: 1,
	RETIRADA: -1,
	VENDA: -1,
	PERDA: -1,
	AJUSTE: 0,
};

/** Tipos que mexem no estoque de casa, em sentido contrário ao da loja. */
const MEXE_NO_ESTOQUE_DE_CASA = new Set<TipoMovimento>(["ENVIO", "REPOSICAO", "RETIRADA"]);

/**
 * Perda e ajuste mudam o saldo sem nada físico acontecer. Sem motivo, a
 * diferença vira um buraco que ninguém consegue explicar depois — por isso
 * o banco também recusa (CHECK na migration 029).
 */
export function exigeMotivo(tipo: TipoMovimento): boolean {
	return tipo === "PERDA" || tipo === "AJUSTE";
}

export function afetaEstoqueDeCasa(tipo: TipoMovimento): boolean {
	return MEXE_NO_ESTOQUE_DE_CASA.has(tipo);
}

/**
 * Converte "5 peças de reposição" no delta assinado que o livro guarda.
 *
 * Quantidade negativa é tratada como erro de digitação, não como inversão do
 * movimento: quem quer tirar peças lança uma RETIRADA, não um ENVIO negativo.
 */
export function deltaDoTipo(tipo: TipoMovimento, quantidade: number): number {
	const qtd = Math.abs(Math.trunc(quantidade));
	if (qtd === 0) return 0;
	if (tipo === "AJUSTE") return Math.trunc(quantidade);
	return SINAL[tipo] * qtd;
}

export interface Movimento {
	readonly modeloId: string;
	readonly tipo: TipoMovimento;
	/** Já assinado: o saldo é literalmente a soma disto. */
	readonly delta: number;
	/** `YYYY-MM-DD`. */
	readonly data: string;
	readonly precoUnitario?: number | null;
}

/** Saldo de cada modelo naquela loja. Modelo que zerou não aparece. */
export function saldoPorModelo(movimentos: readonly Movimento[]): Map<string, number> {
	const saldos = new Map<string, number>();
	for (const m of movimentos) {
		saldos.set(m.modeloId, (saldos.get(m.modeloId) ?? 0) + m.delta);
	}
	for (const [modelo, saldo] of saldos) {
		if (saldo === 0) saldos.delete(modelo);
	}
	return saldos;
}

export function saldoDoModelo(movimentos: readonly Movimento[], modeloId: string): number {
	let saldo = 0;
	for (const m of movimentos) {
		if (m.modeloId === modeloId) saldo += m.delta;
	}
	return saldo;
}

/**
 * Os movimentos até uma data, inclusive.
 *
 * É o que permite perguntar "o que devia estar na prateleira no dia da
 * conferência", em vez de "o que está lá agora" — a diferença entre as duas
 * perguntas é tudo o que foi lançado depois da visita.
 */
export function movimentosAteData(
	movimentos: readonly Movimento[],
	data: string,
): Movimento[] {
	return movimentos.filter(m => m.data <= data);
}

/** Movimentos depois de uma data, exclusiva — o período aberto desde a visita. */
export function movimentosDepoisDe(
	movimentos: readonly Movimento[],
	data: string,
): Movimento[] {
	return movimentos.filter(m => m.data > data);
}

export type ResumoPorTipo = Record<TipoMovimento, number>;

/** Quantas peças cada tipo movimentou, em módulo — é o que o relatório mostra. */
export function resumoPorTipo(movimentos: readonly Movimento[]): ResumoPorTipo {
	const resumo = Object.fromEntries(TIPOS_MOVIMENTO.map(t => [t, 0])) as ResumoPorTipo;
	for (const m of movimentos) {
		resumo[m.tipo] += Math.abs(m.delta);
	}
	return resumo;
}

export interface ValorParado {
	/** Quanto custou produzir o que está parado na loja. */
	readonly aCusto: number;
	/** Quanto vale se tudo for vendido pelo preço da loja. */
	readonly aVenda: number;
	readonly pecas: number;
}

/**
 * O dinheiro que está dormindo na prateleira de uma loja.
 *
 * A custo é o que saiu do seu bolso; a venda é o teto do que pode voltar.
 * Mostrar só um dos dois esconde metade da decisão de repor ou retirar.
 */
export function valorParado(
	saldos: ReadonlyMap<string, number>,
	precoPorModelo: ReadonlyMap<string, number>,
	custoPorModelo: ReadonlyMap<string, number>,
): ValorParado {
	let aCusto = 0;
	let aVenda = 0;
	let pecas = 0;
	for (const [modeloId, saldo] of saldos) {
		if (saldo <= 0) continue;
		pecas += saldo;
		aCusto += saldo * (custoPorModelo.get(modeloId) ?? 0);
		aVenda += saldo * (precoPorModelo.get(modeloId) ?? 0);
	}
	return { aCusto, aVenda, pecas };
}

export interface ResumoDaLoja {
	/** O que está na prateleira hoje. */
	readonly saldo: number;
	/** Tudo o que já foi entregue: saldo inicial, envios e reposições. */
	readonly entregue: number;
	readonly vendido: number;
	/** Vendido ÷ entregue, em pontos percentuais inteiros. */
	readonly giro: number;
}

const ENTREGA = new Set<TipoMovimento>(["SALDO_INICIAL", "ENVIO", "REPOSICAO"]);

/**
 * Os três números que a lista de lojas mostra, direto do livro.
 *
 * Existe porque a lista somava `envio_item` — e, depois da conversão da
 * migration 030, os envios pararam de receber lançamento. "Enviado" e
 * "vendido" congelaram na data da conversão e ficaram lá, com cara de
 * número atual.
 *
 * O ajuste fica de fora dos dois totais de propósito: ele corrige uma
 * contagem errada, não entrega nem vende nada. Mas entra no saldo, porque
 * saldo é a soma do livro inteiro, sem exceção.
 */
export function resumoDaLoja(movimentos: readonly Movimento[]): ResumoDaLoja {
	let saldo = 0;
	let entregue = 0;
	let vendido = 0;

	for (const m of movimentos) {
		saldo += m.delta;
		if (ENTREGA.has(m.tipo)) entregue += Math.abs(m.delta);
		else if (m.tipo === "VENDA") vendido += Math.abs(m.delta);
	}

	return {
		saldo,
		entregue,
		vendido,
		giro: entregue > 0 ? Math.round((vendido / entregue) * 100) : 0,
	};
}
