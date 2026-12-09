/**
 * Formação de preço — piso, atacado, canais e consignado.
 *
 * Tudo aqui é função pura sobre o resultado do motor de custo. A regra que
 * atravessa o arquivo: **markup não é margem.** "300% de lucro" é preço =
 * custo × 4; a margem sobre o preço é 75%. Confundir os dois é o erro clássico
 * de precificação, e é por isso que os dois aparecem juntos na tela.
 *
 * NÃO HÁ ARREDONDAMENTO POR CANAL, e isso foi uma decisão corrigida. A versão
 * anterior fechava o preço em inteiro ou em ,90 "para proteger a margem". Em
 * peça barata isso colapsava linhas inteiras da tabela: com custo de R$0,86,
 * 50% e 100% de lucro davam os mesmos R$2,00, e 250% e 300% davam os mesmos
 * R$4,00. A tabela existe para mostrar a diferença entre um markup e outro, e
 * o arredondamento apagava justamente essa diferença. O preço sai com
 * centavos; quem quiser vender a R$30 em vez de R$29,37 arredonda na hora de
 * anunciar, que é onde essa decisão pertence.
 */

import { custoRepassado, precoPorPeca, type ResultadoCusto } from "./calcular";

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
 *
 * É o preço da tabela no markup mínimo — a mesma conta, com componentes e
 * custo extra entrando pelo custo. Calculado à parte, com o markup sobre o
 * custo inteiro, o piso ficava ACIMA da linha do próprio markup mínimo em
 * qualquer peça com argola, e a tabela a marcava "abaixo do mínimo".
 */
export function piso(custo: ResultadoCusto, markupMinimoPct: number): Piso {
	const markupPct = Math.max(0, markupMinimoPct);
	return { preco: precoPorPeca(custo, markupPct).preco, markupPct };
}

export function abaixoDoPiso(preco: number, p: Piso): boolean {
	// Um centavo de tolerância: centavo de diferença na conta não pode
	// disparar alarme falso.
	return preco < p.preco - 0.01;
}

/* -------------------------------------------------------- margem ideal --- */

/**
 * A margem sobre o preço que o negócio considera ideal: 65% no atacado e
 * 75% no varejo. A faixa ideal é o que fica entre as duas.
 *
 * Decisão do usuário em 2026-12-10, revendo a primeira (70% a 80%) no mesmo
 * dia: o atacado é o piso da faixa e o varejo é o teto. É MARGEM, não markup:
 * de cada R$ 100 vendidos no varejo, R$ 75 são ganho. Em markup sem
 * componentes, 65% é 186% sobre o custo e 75% é 300%, que é o varejo de
 * fábrica.
 *
 * Com argola ou ímã repassados pelo custo, a margem do mesmo markup cai,
 * porque o preço cresce sem o ganho crescer. Por isso a faixa é conferida
 * linha a linha, e não convertida num markup fixo.
 *
 * Mora no código e não na configuração enquanto é uma faixa só, a mesma para
 * todo produto.
 */
export const MARGEM_IDEAL = { atacado: 0.65, varejo: 0.75 } as const;

export type FaixaDaMargem = "abaixo" | "ideal" | "acima";

export function faixaDaMargem(
	margem: number,
	ideal: { readonly atacado: number; readonly varejo: number } = MARGEM_IDEAL,
): FaixaDaMargem {
	// Folga de ponto flutuante: 65% que a conta entrega como 64,99999…% é 65%.
	const folga = 1e-6;
	if (margem < ideal.atacado - folga) return "abaixo";
	if (margem > ideal.varejo + folga) return "acima";
	return "ideal";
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

/**
 * A partir de quantas peças um pedido vira atacado, quando ninguém disse.
 *
 * É o degrau que o produto novo já nasce com cadastrado. Dez é onde a conta
 * muda de assunto: até lá é o cliente que quer "umas peças", dali em diante é
 * revenda — e revenda que precisa pedir o preço é revenda que não fecha.
 */
export const QTD_MINIMA_ATACADO_PADRAO = 10;

/**
 * Os markups de fábrica, para quando a configuração ainda não existe.
 *
 * Moram aqui, e não em `@/lib/queries/calculadora`, porque o modal de
 * produto é componente de cliente: importar a query traria o cliente
 * Supabase de servidor junto, para o navegador. A query lê estes dois.
 */
export const MARKUP_VAREJO_PADRAO = 300;
export const MARKUP_ATACADO_PADRAO = 200;

/** Os três campos de preço com que um produto novo nasce. */
export interface PrecosDeCatalogo {
	readonly varejo: number;
	readonly atacado: number;
	readonly qtdMinimaAtacado: number;
}

/**
 * Os preços de catálogo que um custo já determina.
 *
 * Existe porque cadastrar produto tinha dois campos de preço em branco logo
 * abaixo de um custo recém-calculado — e a conta que preenche os dois é
 * sempre a mesma, feita de cabeça, toda vez, com chance de errar. Os markups
 * vêm da configuração (Calculadora → Configurar preços), não daqui: preço de
 * catálogo e preço da tabela têm de subir juntos quando a conta de luz sobe.
 *
 * Devolve `null` sem custo: preço de catálogo sem custo atrás é chute, e
 * chute preenchido pelo sistema é pior do que campo vazio, porque parece
 * conta.
 *
 * `repassadoPorPeca` é a parte do custo que entra no preço sem markup — os
 * componentes da peça, ver `custoRepassado`. Vindo da calculadora ela é
 * conhecida, e o produto nasce com o mesmo preço da tabela; com o custo
 * digitado à mão não há como separar, e o markup vai sobre tudo.
 */
export function precosDeCatalogo(
	custoUnitario: number,
	markupVarejoPct: number,
	markupAtacadoPct: number,
	repassadoPorPeca = 0,
): PrecosDeCatalogo | null {
	if (!Number.isFinite(custoUnitario) || custoUnitario <= 0) return null;
	const repasse = Math.min(Math.max(0, repassadoPorPeca), custoUnitario);
	const base = custoUnitario - repasse;
	const comMarkup = (pct: number) =>
		Math.round((base * (1 + Math.max(0, pct) / 100) + repasse) * 100) / 100;
	return {
		varejo: comMarkup(markupVarejoPct),
		atacado: comMarkup(markupAtacadoPct),
		qtdMinimaAtacado: QTD_MINIMA_ATACADO_PADRAO,
	};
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
	const lucro = recebido - custo.unidade.total;
	// O markup é sobre a mesma base que a tabela multiplica: sem os
	// componentes e o custo extra, que entram no preço pelo custo.
	const base = custo.unidade.total - custoRepassado(custo);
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
	/**
	 * O apelido estável do canal (`direto`, `shopee`), que sobrevive a
	 * renomear "Venda direta" para outra coisa. Quem precisa escolher um canal
	 * por padrão usa isto — "o primeiro da lista" quebra na primeira vez que
	 * alguém reordena o cadastro.
	 */
	readonly slug?: string;
	/** Fração: 20% é 0.2. Vale quando o canal não tem faixas. */
	readonly comissaoFrac: number;
	readonly taxaFixa: number;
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
			const r = aplicar(liquidoDesejado, f.comissaoFrac, f.taxaFixa);
			if (f.ateValor === null || r.preco <= f.ateValor + 0.005) return r;
		}
		const ultima = faixas.at(-1)!;
		return aplicar(liquidoDesejado, ultima.comissaoFrac, ultima.taxaFixa);
	}

	return aplicar(liquidoDesejado, canal.comissaoFrac, canal.taxaFixa);
}

function aplicar(
	liquidoDesejado: number,
	comissaoFrac: number,
	taxaFixa: number,
): PrecoNoCanal {
	const c = Math.min(0.95, Math.max(0, comissaoFrac));
	const t = Math.max(0, taxaFixa);
	const preco = (liquidoDesejado + t) / (1 - c);
	const comissao = preco * c + t;
	return { preco, comissao, liquido: preco - comissao, rotulo: rotuloTaxa(c, t) };
}

/** Quanto sobra por hora de impressora ocupada — o número que decide a fila. */
export function lucroPorHora(custo: ResultadoCusto, lucroPorPeca: number): number {
	if (custo.horasMaquina <= 0) return 0;
	return (lucroPorPeca * custo.unidades) / custo.horasMaquina;
}
