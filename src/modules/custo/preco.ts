/**
 * Formação de preço — piso, arredondamento, atacado e consignado.
 *
 * Tudo aqui é função pura sobre o resultado do motor de custo. A regra que
 * atravessa o arquivo: **markup não é margem.** "300% de lucro" é preço =
 * custo × 4; a margem sobre o preço é 75%. Confundir os dois é o erro clássico
 * de precificação, e é por isso que os dois aparecem juntos na tela.
 */

import type { ResultadoCusto } from "./calcular";

/* ------------------------------------------------------- arredondamento --- */

export const ARREDONDAMENTOS = ["nenhum", "redondo", "quebrado"] as const;
export type Arredondamento = (typeof ARREDONDAMENTOS)[number];

export const ROTULO_ARREDONDAMENTO: Record<Arredondamento, string> = {
	nenhum: "Como saiu",
	redondo: "Inteiro",
	quebrado: "Terminar em ,90",
};

/**
 * Ajusta o preço ao hábito do canal.
 *
 * `redondo` — feira e consignado: ninguém quer dar troco de moeda numa barraca,
 *   e a etiqueta da loja parceira fica legível de longe.
 * `quebrado` — site, Instagram e marketplace: R$29,90 é o preço que o olho
 *   lê como "vinte e nove".
 *
 * **Sempre para cima.** Arredondar para baixo come margem sem ninguém
 * decidir — R$30,04 virando R$29,90 tudo bem, mas R$30,04 virando R$30,00
 * repetido mil vezes é dinheiro que some da planilha.
 */
export function arredondarPreco(valor: number, modo: Arredondamento): number {
	if (valor <= 0) return 0;
	if (modo === "redondo") return Math.ceil(valor);
	if (modo === "quebrado") {
		const inteiro = Math.floor(valor);
		// Já passou de ,90? então sobe para o ,90 do real seguinte.
		return valor <= inteiro + 0.9 ? inteiro + 0.9 : inteiro + 1.9;
	}
	return valor;
}

/* ----------------------------------------------------------------- piso --- */

export interface Piso {
	/** Abaixo disto não se vende, nem em promoção. */
	readonly preco: number;
	readonly markupPct: number;
}

/**
 * O preço mínimo: custo mais o markup que você se recusa a baixar.
 *
 * Existe porque promoção e negociação são onde o lucro escorre sem ninguém
 * ver: um desconto de 30% sobre um markup de 40% deixa a peça saindo abaixo
 * do custo, e nada na tela avisava.
 */
export function piso(custo: ResultadoCusto, markupMinimoPct: number): Piso {
	const base = custo.unidade.total;
	return {
		preco: base * (1 + Math.max(0, markupMinimoPct) / 100),
		markupPct: Math.max(0, markupMinimoPct),
	};
}

export function abaixoDoPiso(preco: number, p: Piso): boolean {
	// Um centavo de tolerância: arredondamento de canal não pode disparar
	// alarme falso.
	return preco < p.preco - 0.01;
}

/* -------------------------------------------------------------- atacado --- */

export interface FaixaAtacado {
	/** A partir de quantas peças esta faixa vale. */
	readonly aPartirDe: number;
	readonly markupPct: number;
}

/**
 * O markup que vale para uma quantidade.
 *
 * Pega a faixa de maior `aPartirDe` que ainda couber. Sem faixa aplicável,
 * devolve o markup de varejo — quem compra 3 peças não é atacado.
 */
export function markupParaQuantidade(
	faixas: readonly FaixaAtacado[],
	quantidade: number,
	markupVarejoPct: number,
): number {
	let escolhido = markupVarejoPct;
	let maior = -1;
	for (const f of faixas) {
		if (quantidade >= f.aPartirDe && f.aPartirDe > maior) {
			maior = f.aPartirDe;
			escolhido = f.markupPct;
		}
	}
	return escolhido;
}

/** Ordena e remove faixas repetidas — a tela deixa cadastrar fora de ordem. */
export function normalizarFaixas(faixas: readonly FaixaAtacado[]): FaixaAtacado[] {
	const porQtd = new Map<number, FaixaAtacado>();
	for (const f of faixas) {
		if (f.aPartirDe > 0) porQtd.set(f.aPartirDe, f);
	}
	return [...porQtd.values()].sort((a, b) => a.aPartirDe - b.aPartirDe);
}

/* ----------------------------------------------------------- consignado --- */

export interface ResultadoConsignado {
	/** O que entra na sua conta depois da comissão da loja. */
	readonly recebido: number;
	readonly comissao: number;
	/** Recebido menos o custo real da peça. */
	readonly lucro: number;
	/** O markup que esse preço de prateleira representa, de verdade. */
	readonly markupReal: number;
	readonly abaixoDoCusto: boolean;
}

/**
 * O caminho inverso do consignado: a loja diz o preço, você descobre o lucro.
 *
 * É como a conversa acontece de verdade — a parceira fala "aqui eu vendo a
 * R$8" e a pergunta é se vale. Calcular preço a partir do markup não responde
 * isso.
 */
export function lucroNoConsignado(
	custo: ResultadoCusto,
	precoPrateleira: number,
	comissaoFrac: number,
): ResultadoConsignado {
	const comissao = Math.max(0, precoPrateleira) * Math.min(1, Math.max(0, comissaoFrac));
	const recebido = Math.max(0, precoPrateleira) - comissao;
	const base = custo.unidade.total;
	const lucro = recebido - base;
	return {
		recebido,
		comissao,
		lucro,
		markupReal: base > 0 ? (lucro / base) * 100 : 0,
		abaixoDoCusto: lucro < 0,
	};
}

/* ------------------------------------------------------------- canais --- */

/**
 * Uma faixa de comissão por preço de anúncio.
 *
 * É como o marketplace cobra de verdade: a Shopee tem uma taxa até R$79,99 e
 * outra acima disso. Faixa sem teto (`ateValor: null`) é a última.
 */
export interface FaixaCanal {
	/** Teto do preço de anúncio nesta faixa. `null` é "daqui para cima". */
	readonly ateValor: number | null;
	/** Fração: 20% é 0.2. */
	readonly comissaoFrac: number;
	readonly taxaFixa: number;
}

export interface Canal {
	readonly id: string;
	readonly nome: string;
	/** Fração: 20% é 0.2. Vale quando o canal não tem faixas. */
	readonly comissaoFrac: number;
	readonly taxaFixa: number;
	readonly arredondamento: Arredondamento;
	/**
	 * Faixas por preço, se o canal tiver. Estavam fixas no código
	 * (`FAIXAS_SHOPEE`) — comissão de marketplace muda por anúncio da
	 * plataforma, não por deploy nosso.
	 */
	readonly faixas?: readonly FaixaCanal[];
}

/** "20% + R$ 4" — o que a tabela mostra embaixo do preço. */
export function rotuloTaxa(comissaoFrac: number, taxaFixa: number): string {
	const pct = `${Math.round(comissaoFrac * 1000) / 10}%`;
	if (taxaFixa <= 0) return comissaoFrac > 0 ? pct : "sem taxa";
	const fixo = `R$ ${taxaFixa.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;
	return comissaoFrac > 0 ? `${pct} + ${fixo}` : fixo;
}

/** Ordena as faixas pelo teto, com a aberta (`null`) sempre por último. */
export function ordenarFaixasCanal(faixas: readonly FaixaCanal[]): FaixaCanal[] {
	return [...faixas].sort((a, b) => (a.ateValor ?? Infinity) - (b.ateValor ?? Infinity));
}

/**
 * O preço que você precisa pedir num canal para receber `liquidoDesejado`.
 *
 * A conta é inversa e é onde quase todo mundo erra: somar 20% ao preço não
 * devolve 20% de comissão, porque a comissão incide sobre o preço final.
 * Para receber L com comissão c e taxa fixa t:  preço = (L + t) / (1 − c).
 */
export interface PrecoNoCanal {
	readonly preco: number;
	readonly comissao: number;
	readonly liquido: number;
	/** A taxa que acabou valendo — "20% + R$ 4". */
	readonly rotulo: string;
}

export function precoNoCanal(liquidoDesejado: number, canal: Canal): PrecoNoCanal {
	const faixas = canal.faixas?.length ? ordenarFaixasCanal(canal.faixas) : null;

	if (faixas) {
		/**
		 * A faixa depende do PRÓPRIO preço que estamos calculando: testa uma a
		 * uma e fica com a primeira cujo resultado cai dentro dela. Sem isso,
		 * um preço calculado pela faixa barata pode cair na cara, e o líquido
		 * sai menor do que o pedido.
		 */
		for (const f of faixas) {
			const r = aplicar(liquidoDesejado, f.comissaoFrac, f.taxaFixa, canal.arredondamento);
			if (f.ateValor === null || r.preco <= f.ateValor + 0.005) return r;
		}
		const ultima = faixas.at(-1)!;
		return aplicar(liquidoDesejado, ultima.comissaoFrac, ultima.taxaFixa, canal.arredondamento);
	}

	return aplicar(liquidoDesejado, canal.comissaoFrac, canal.taxaFixa, canal.arredondamento);
}

function aplicar(
	liquidoDesejado: number,
	comissaoFrac: number,
	taxaFixa: number,
	arredondamento: Arredondamento,
): PrecoNoCanal {
	const c = Math.min(0.95, Math.max(0, comissaoFrac));
	const t = Math.max(0, taxaFixa);
	const preco = arredondarPreco((liquidoDesejado + t) / (1 - c), arredondamento);
	const comissao = preco * c + t;
	return { preco, comissao, liquido: preco - comissao, rotulo: rotuloTaxa(c, t) };
}

/** Quanto sobra por hora de impressora ocupada — o número que decide a fila. */
export function lucroPorHora(custo: ResultadoCusto, lucroPorPeca: number): number {
	if (custo.horasMaquina <= 0) return 0;
	return (lucroPorPeca * custo.unidades) / custo.horasMaquina;
}
