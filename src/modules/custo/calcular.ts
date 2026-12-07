/**
 * O motor de custo — único, puro e testado.
 *
 * Antes existiam DOIS: um na calculadora e outro na venda direta. Eles não
 * concordavam em quase nada — a calculadora pedia gramas e convertia para a
 * unidade do material, a venda direta pedia a quantidade já na unidade do
 * material e não convertia; uma tinha placas e custo extra, a outra não; uma
 * arredondava no meio da conta, a outra só na tela. O mesmo produto dava dois
 * custos conforme a tela em que fosse calculado, e não havia como saber qual
 * estava certo.
 *
 * Aqui há um só. Recebe números, devolve números, não conhece Supabase, React
 * nem Next — é o que torna possível testá-lo contra casos de referência de
 * verdade, e é o que impede a fórmula de reaparecer numa terceira tela.
 *
 * REGRAS COM NOME, porque cada uma foi uma decisão:
 *
 *  - **Lote primeiro, peça depois.** Todo custo é somado no lote e dividido
 *    no fim. Dividir antes e somar depois acumula erro de arredondamento e
 *    faz as parcelas não fecharem com o total na tela.
 *  - **Nada é arredondado no meio.** Só na apresentação e no snapshot.
 *  - **Markup, não margem.** "300% de lucro" é preço = custo × 4. A margem
 *    sobre o preço aparece como referência, nunca como entrada.
 */

/* ------------------------------------------------------------- unidades --- */

/**
 * Converte a quantidade digitada para a unidade em que o material é cobrado.
 *
 * A convenção do sistema é **sempre digitar em grama ou mililitro** — é como
 * o fatiador informa e como a balança mostra. O preço do material pode estar
 * por kg, por litro ou pela própria unidade, e é aqui que os dois se
 * encontram.
 *
 * Era exatamente isto que as duas telas faziam diferente: a venda direta
 * multiplicava a quantidade digitada pelo preço sem converter, então um
 * material cobrado por kg custava mil vezes mais se alguém digitasse gramas.
 */
export function normalizarQuantidade(valor: number, unidade: string | undefined): number {
	if (unidade === "kg" || unidade === "litro") return valor / 1000;
	return valor;
}

/* --------------------------------------------------------------- entrada --- */

export interface MaterialDaPlaca {
	/** Já convertida com `normalizarQuantidade`. */
	readonly quantidade: number;
	readonly precoPorUnidade: number;
}

export interface PlacaDeCusto {
	readonly horas: number;
	readonly materiais: readonly MaterialDaPlaca[];
}

/**
 * Sobre o que incide o percentual de falhas.
 *
 * `material` é o que o sistema sempre fez. `tudo` inclui energia e
 * depreciação, e é mais fiel: uma impressão que falha perde o filamento, mas
 * perde também as horas de máquina e a energia que já foram gastas.
 *
 * O padrão continua sendo `material` porque mudar isso move todo preço já
 * calculado — é decisão do usuário, não minha.
 */
export type BaseFalhas = "material" | "tudo";

/**
 * O que fazer com o custo extra ao formar o preço.
 *
 * `repassado` entra depois da margem: R$10 de custo extra sobem R$10 no preço
 * do lote, e nada mais. `margem` entra antes, como qualquer custo.
 *
 * Os componentes da peça (argola, ímã, LED) são sempre repassados — ver
 * `custoRepassado`.
 */
export type ModoExtra = "repassado" | "margem";

/** Uma etapa manual: lixar, pintar, montar, embalar. Tempo POR UNIDADE. */
export interface EtapaMaoDeObra {
	readonly minutosPorUnidade: number;
	readonly valorHora: number;
}

/** Peça não impressa que entra no produto: argola, corrente, ímã, switch, LED. */
export interface InsumoUsado {
	readonly quantidadePorUnidade: number;
	readonly custoUnitario: number;
}

export interface EntradaCusto {
	readonly placas: readonly PlacaDeCusto[];
	/** Quantas vezes a lista de placas é impressa. 1 no modo "placas diferentes". */
	readonly repeticoes?: number;
	/** Peças que saem do lote inteiro. */
	readonly unidades: number;
	readonly potenciaWatts: number;
	readonly depreciacaoHora: number;
	readonly precoKwh: number;
	/** Fração, não percentual: 5% é 0.05. */
	readonly pctFalhas: number;
	readonly baseFalhas?: BaseFalhas;
	/** Etapas manuais, cada uma com o seu tempo por unidade. */
	readonly maoDeObra?: readonly EtapaMaoDeObra[];
	/** Insumos não impressos, por unidade. */
	readonly insumos?: readonly InsumoUsado[];
	/** Embalagem por unidade — varia com o canal. */
	readonly embalagemPorUnidade?: number;
	/**
	 * Modelagem do produto, RATEADA pelo lote.
	 *
	 * É o único custo de trabalho que não é por peça: modelar uma vez serve
	 * para o lote inteiro, e para todos os lotes seguintes. Rateá-la aqui é
	 * uma aproximação honesta — quem imprime 10 paga 10 vezes mais por peça
	 * do que quem imprime 100.
	 */
	readonly modelagemHoras?: number;
	readonly modelagemValorHora?: number;
	/** Valor do lote inteiro, somado uma vez — nunca por peça. */
	readonly custoExtraLote?: number;
}

export interface ParcelasDeCusto {
	material: number;
	energia: number;
	depreciacao: number;
	falhas: number;
	maoDeObra: number;
	insumos: number;
	embalagem: number;
	modelagem: number;
	extra: number;
	total: number;
}

export interface ResultadoCusto {
	readonly lote: ParcelasDeCusto;
	readonly unidade: ParcelasDeCusto;
	readonly horasMaquina: number;
	readonly unidades: number;
}

/* ----------------------------------------------------------------- custo --- */

const ZERO: ParcelasDeCusto = {
	material: 0,
	energia: 0,
	depreciacao: 0,
	falhas: 0,
	maoDeObra: 0,
	insumos: 0,
	embalagem: 0,
	modelagem: 0,
	extra: 0,
	total: 0,
};

export function calcularCusto(e: EntradaCusto): ResultadoCusto {
	const repeticoes = Math.max(1, e.repeticoes ?? 1);
	const unidades = Math.max(1, e.unidades);

	let horas = 0;
	let material = 0;
	for (const placa of e.placas) {
		horas += Math.max(0, placa.horas);
		for (const m of placa.materiais) {
			material += Math.max(0, m.quantidade) * Math.max(0, m.precoPorUnidade);
		}
	}
	horas *= repeticoes;
	material *= repeticoes;

	const energia = (e.potenciaWatts / 1000) * e.precoKwh * horas;
	const depreciacao = e.depreciacaoHora * horas;

	// A base das falhas é uma decisão registrada, não um detalhe: ela muda
	// todo preço já calculado.
	const baseFalhas =
		(e.baseFalhas ?? "material") === "tudo" ? material + energia + depreciacao : material;
	const falhas = baseFalhas * Math.max(0, e.pctFalhas);

	/**
	 * Mão de obra, insumos e embalagem são POR UNIDADE e sobem para o lote
	 * multiplicando. Modelagem e custo extra são do LOTE e descem dividindo.
	 * Misturar os dois sentidos é como o custo de um lote de 100 saía igual
	 * ao de um lote de 10.
	 */
	const maoDeObraUnit = (e.maoDeObra ?? []).reduce(
		(acc, etapa) =>
			acc + (Math.max(0, etapa.minutosPorUnidade) / 60) * Math.max(0, etapa.valorHora),
		0,
	);
	const insumosUnit = (e.insumos ?? []).reduce(
		(acc, i) => acc + Math.max(0, i.quantidadePorUnidade) * Math.max(0, i.custoUnitario),
		0,
	);
	const embalagemUnit = Math.max(0, e.embalagemPorUnidade ?? 0);

	const maoDeObra = maoDeObraUnit * unidades;
	const insumos = insumosUnit * unidades;
	const embalagem = embalagemUnit * unidades;
	const modelagem =
		Math.max(0, e.modelagemHoras ?? 0) * Math.max(0, e.modelagemValorHora ?? 0);
	const extra = Math.max(0, e.custoExtraLote ?? 0);

	const total =
		material + energia + depreciacao + falhas + maoDeObra + insumos + embalagem + modelagem + extra;

	const lote: ParcelasDeCusto = {
		material,
		energia,
		depreciacao,
		falhas,
		maoDeObra,
		insumos,
		embalagem,
		modelagem,
		extra,
		total,
	};

	return {
		lote,
		unidade: porUnidade(lote, unidades),
		horasMaquina: horas,
		unidades,
	};
}

function porUnidade(lote: ParcelasDeCusto, unidades: number): ParcelasDeCusto {
	if (unidades <= 0) return { ...ZERO };
	return {
		material: lote.material / unidades,
		energia: lote.energia / unidades,
		depreciacao: lote.depreciacao / unidades,
		falhas: lote.falhas / unidades,
		maoDeObra: lote.maoDeObra / unidades,
		insumos: lote.insumos / unidades,
		embalagem: lote.embalagem / unidades,
		modelagem: lote.modelagem / unidades,
		extra: lote.extra / unidades,
		total: lote.total / unidades,
	};
}

/* ----------------------------------------------------------------- preço --- */

export interface PrecoCalculado {
	/** Quanto sobra depois de pagar o custo real. */
	readonly ganho: number;
	/** O preço de venda por peça. */
	readonly preco: number;
	/** Margem sobre o preço, só como referência — nunca é entrada. */
	readonly margemSobrePreco: number;
}

/**
 * O que entra no preço PELO CUSTO, por peça, sem markup em cima.
 *
 * - **Os componentes da peça** (argola, ímã, embalagem, tag) — decisão do
 *   usuário em 2026-12-07. Antes eles entravam na base do markup, com a
 *   ideia de que comprar e montar a argola é trabalho que a margem paga; na
 *   prática, uma argola de R$0,35 a 300% virava R$1,40 no preço e R$1,05 de
 *   "lucro" que não saiu da impressora. O lucro é o da impressão.
 * - **O custo extra do lote**, quando repassado (o padrão).
 *
 * Piso, preço e o caminho inverso (`markupDoPreco`) leem daqui, para os três
 * concordarem sobre o que o markup multiplica.
 */
export function custoRepassado(custo: ResultadoCusto, modoExtra: ModoExtra = "repassado"): number {
	return custo.unidade.insumos + (modoExtra === "repassado" ? custo.unidade.extra : 0);
}

/**
 * Preço por peça para um markup, com componentes e custo extra no lugar certo.
 *
 * O markup incide sobre o custo de IMPRESSÃO; o que é repassado entra depois.
 * Sem essa ordem, R$10 de custo extra num lote de 10 peças somavam R$1 por
 * peça ANTES da margem e, com 300% de lucro, viravam R$4 de preço — você
 * pagava 10 e cobrava 40 sem ter decidido isso. O mesmo com a argola.
 *
 * O lucro continua sendo preço menos custo real: o repasse entra nos dois
 * lados e se cancela, que é o que "repassado" quer dizer.
 */
export function precoPorPeca(
	custo: ResultadoCusto,
	markupPct: number,
	modoExtra: ModoExtra = "repassado",
): PrecoCalculado {
	const repasse = custoRepassado(custo, modoExtra);
	const base = custo.unidade.total - repasse;
	const ganho = (base * markupPct) / 100;
	const preco = base + ganho + repasse;
	return {
		ganho,
		preco,
		margemSobrePreco: preco > 0 ? ganho / preco : 0,
	};
}

/**
 * O markup que um preço representa — o caminho inverso de `precoPorPeca`.
 *
 * Serve ao consignado, onde o usuário informa o preço de prateleira e quer
 * saber quanto sobra, e à conferência de uma promoção contra o piso. O lucro
 * é o preço menos o custo real inteiro; o markup é esse lucro sobre a mesma
 * base que `precoPorPeca` multiplica — sem isso, o preço de 300% voltava
 * dizendo menos de 300% em qualquer peça com argola.
 */
export function markupDoPreco(custo: ResultadoCusto, preco: number): number {
	const base = custo.unidade.total - custoRepassado(custo);
	if (base <= 0) return 0;
	return ((preco - custo.unidade.total) / base) * 100;
}

/** Lucro por hora de máquina: o número que diz se vale ocupar a impressora. */
export function lucroPorHoraDeMaquina(custo: ResultadoCusto, ganhoPorPeca: number): number {
	if (custo.horasMaquina <= 0) return 0;
	return (ganhoPorPeca * custo.unidades) / custo.horasMaquina;
}
