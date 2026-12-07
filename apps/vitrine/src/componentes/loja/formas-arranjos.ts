/**
 * As peças do fundo e onde cada uma fica.
 *
 * ────────────────────────────────────────────────────────────────────────────
 * POR QUE ISTO É UM MÓDULO SEPARADO do componente que desenha.
 *
 * Porque é geometria, e geometria se testa. O arquivo ao lado (`formas.tsx`)
 * só transforma estes números em `style`; aqui ficam as peças, as proporções
 * e a conta de onde cada uma cai — e `formas-arranjos.test.ts` prova as duas
 * regras que ninguém consegue verificar lendo uma lista de percentuais.
 *
 * O VOCABULÁRIO é o das referências escolhidas pelo usuário (Kvarto, Ravlo,
 * Repalo): anel, disco, cruz, arco e cápsula. CINCO figuras e mais nenhuma —
 * nada de estrela, onda ou triângulo. A disciplina é o que faz um fundo
 * parecer uma marca em vez de um banco de clip-art.
 *
 * A cápsula não é figura nova de verdade: é a forma do botão principal e do
 * chip, que a folha já reserva em `--lj-r-pilula`. Trazê-la para o fundo faz
 * o enfeite citar a interface em vez de inventar um repertório paralelo.
 * ────────────────────────────────────────────────────────────────────────────
 */

export type Figura = "anel" | "disco" | "cruz" | "arco" | "capsula";

export interface Peca {
	readonly f: Figura;
	/** Lado do quadrado que a contém, em px. Arco e cápsula são mais baixos. */
	readonly d: number;
	/** Um token de cor; a peça é desenhada com `currentColor`. */
	readonly cor: string;
	readonly top?: string;
	readonly bottom?: string;
	readonly left?: string;
	readonly right?: string;
	/** Gira o arco, a cruz e a cápsula. A cruz torta é o que ela tem de brincalhão. */
	readonly giro?: number;
	/**
	 * Some no celular. Vale só para a peça que, em tela estreita, cairia por
	 * cima da coluna de texto — onde encolher não resolve.
	 */
	readonly longe?: boolean;
	/** Deriva alguns pixels conforme a seção passa pela tela. */
	readonly deriva?: boolean;
}

/**
 * Cada figura tem a sua proporção, e as duas que não são quadradas precisam
 * dela na MEDIDA, não no `transform`:
 *
 *   ARCO — metade da altura da largura. Com a caixa quadrada, a curva do topo
 *   vira um ovo em vez do semicírculo que a referência tem.
 *
 *   CÁPSULA — 34% da largura. É o que dá a barra do botão; mais alta que isso
 *   ela vira um comprimido gordo, e no limite um disco esticado.
 */
export const PROPORCAO: Partial<Record<Figura, number>> = { arco: 0.5, capsula: 0.34 };

export function alturaDaPeca(p: Peca): number {
	return p.d * (PROPORCAO[p.f] ?? 1);
}

/**
 * OS ARRANJOS, e as duas regras que valem para todos.
 *
 * ── 1. DUAS PEÇAS NUNCA SE ENCOSTAM ─────────────────────────────────────────
 *
 * Elas são chapadas e quase todas saem da mesma família de areia. Quando duas
 * se sobrepõem elas não parecem duas peças: FUNDEM numa terceira forma, torta,
 * que não está no vocabulário e que o olho lê como defeito de renderização.
 * Foi exatamente o que apareceu na tela — um arco grudado numa cápsula virando
 * um borrão.
 *
 * ── 2. EM SEÇÃO QUE SE REPETE, A PEÇA SÓ VAZA PELOS LADOS ───────────────────
 *
 * Vazar na horizontal é seguro: do lado da seção não existe nada. Vazar em
 * cima ou embaixo é justamente onde DUAS SEÇÕES SE ENCOSTAM, e aí a peça que
 * desce de uma encontra a que sobe da outra — a colisão que a regra 1 proíbe,
 * só que entre arranjos diferentes, onde ninguém a vê escrevendo um deles.
 *
 * A exceção são `heroi`, `navy` e `rodape`: as duas últimas têm fundo pintado
 * próprio, então a peça cortada na borda lê como recorte de propósito, e o
 * herói é o primeiro bloco da página.
 *
 * O teste ao lado confere as duas coisas em três alturas de seção.
 */
export const ARRANJOS = {
	heroi: [
		{ f: "anel", d: 180, cor: "var(--lj-acao)", top: "-70px", right: "-60px", deriva: true },
		{ f: "disco", d: 88, cor: "var(--lj-navy)", bottom: "-28px", left: "-30px" },
		{ f: "arco", d: 120, cor: "var(--lj-areia)", top: "30%", left: "-56px", giro: 90 },
		{ f: "cruz", d: 34, cor: "var(--lj-acao)", bottom: "8%", right: "3%", giro: 14 },
		{ f: "capsula", d: 132, cor: "var(--lj-palco)", top: "4%", right: "30%", giro: -16, longe: true },
		{ f: "anel", d: 54, cor: "var(--lj-areia)", bottom: "4%", left: "38%", longe: true },
	],
	navy: [
		{ f: "anel", d: 200, cor: "var(--lj-navy-suave)", bottom: "-96px", left: "-72px", deriva: true },
		{ f: "disco", d: 64, cor: "var(--lj-acao)", top: "10%", right: "6%", deriva: true },
		{ f: "cruz", d: 40, cor: "var(--lj-navy-tinta)", top: "64%", right: "18%", giro: -12, longe: true },
		{ f: "arco", d: 96, cor: "var(--lj-navy-fio)", top: "-18px", left: "26%", giro: 180, longe: true },
		{ f: "capsula", d: 150, cor: "var(--lj-navy-realce)", bottom: "10%", right: "-46px", giro: 24 },
	],
	/* Daqui para baixo: nada de `top`/`bottom` negativo — ver a regra 2. */
	calma: [
		{ f: "disco", d: 120, cor: "var(--lj-palco)", top: "6px", right: "-44px", deriva: true },
		{ f: "cruz", d: 28, cor: "var(--lj-acao)", bottom: "14%", left: "3%", giro: 18 },
		{ f: "capsula", d: 104, cor: "var(--lj-areia)", bottom: "8%", right: "16%", giro: -8, longe: true },
		{ f: "anel", d: 44, cor: "var(--lj-navy-suave)", top: "22%", left: "-16px" },
	],
	secaoA: [
		{ f: "anel", d: 150, cor: "var(--lj-areia)", top: "10px", right: "-52px", deriva: true },
		{ f: "cruz", d: 30, cor: "var(--lj-acao)", bottom: "16%", left: "4%", giro: -14 },
		{ f: "capsula", d: 118, cor: "var(--lj-palco)", top: "34%", left: "-54px", giro: 72 },
		{ f: "disco", d: 20, cor: "var(--lj-navy-suave)", top: "8%", left: "28%", longe: true },
		{ f: "arco", d: 86, cor: "var(--lj-areia)", bottom: "6px", right: "16%", longe: true },
	],
	secaoB: [
		{ f: "arco", d: 140, cor: "var(--lj-palco)", bottom: "6px", left: "-50px", giro: 90, deriva: true },
		{ f: "disco", d: 46, cor: "var(--lj-acao)", top: "14%", right: "5%", deriva: true },
		{ f: "capsula", d: 126, cor: "var(--lj-areia)", top: "8px", right: "26%", giro: -22, longe: true },
		{ f: "anel", d: 64, cor: "var(--lj-navy-suave)", bottom: "22%", right: "-22px" },
		{ f: "cruz", d: 24, cor: "var(--lj-navy)", bottom: "8%", left: "34%", longe: true, giro: 20 },
	],
	/** O topo do catálogo: a grade já é densa, então as peças ficam nas bordas. */
	catalogo: [
		{ f: "anel", d: 128, cor: "var(--lj-areia)", top: "8px", left: "-44px", deriva: true },
		{ f: "capsula", d: 110, cor: "var(--lj-palco)", top: "22%", right: "-40px", giro: 18 },
		{ f: "cruz", d: 26, cor: "var(--lj-acao)", bottom: "14%", right: "7%", giro: -10, longe: true },
		{ f: "disco", d: 34, cor: "var(--lj-navy-suave)", bottom: "10px", left: "22%", longe: true },
	],
	/** Páginas de texto: peças só nas margens, nunca atrás do parágrafo. */
	leitura: [
		{ f: "arco", d: 128, cor: "var(--lj-palco)", top: "10px", right: "-48px", giro: 90, deriva: true },
		{ f: "disco", d: 56, cor: "var(--lj-areia)", bottom: "14%", left: "-24px" },
		{ f: "cruz", d: 26, cor: "var(--lj-acao)", top: "12%", left: "4%", giro: 16, longe: true },
		{ f: "capsula", d: 96, cor: "var(--lj-areia)", bottom: "8px", right: "30%", giro: -12, longe: true },
	],
	rodape: [
		{ f: "arco", d: 160, cor: "var(--lj-navy-suave)", bottom: "-40px", right: "-40px", longe: true },
		{ f: "anel", d: 96, cor: "var(--lj-acao)", top: "-36px", left: "10%", deriva: true },
		{ f: "capsula", d: 128, cor: "var(--lj-navy-realce)", top: "38%", right: "12%", giro: -18, longe: true },
		{ f: "disco", d: 28, cor: "var(--lj-navy-suave)", bottom: "20%", left: "4%" },
	],
} satisfies Record<string, readonly Peca[]>;

export type ArranjoFormas = keyof typeof ARRANJOS;

/** Os arranjos que podem vazar na vertical. Ver a regra 2. */
export const PODE_VAZAR_NA_VERTICAL: readonly ArranjoFormas[] = ["heroi", "navy", "rodape"];

/* ───────────────────────────────────────────────────── geometria, para o teste */

export interface Caixa {
	readonly x: number;
	readonly y: number;
	readonly w: number;
	readonly h: number;
}

/** Lê `"-40px"` ou `"22%"` contra a medida do lado em que a peça se ancora. */
function medir(valor: string, referencia: number): number {
	if (valor.endsWith("%")) return (Number.parseFloat(valor) / 100) * referencia;
	return Number.parseFloat(valor);
}

/**
 * A caixa que a peça ocupa numa seção de `largura × altura`.
 *
 * O giro entra pela CAIXA ENVOLVENTE da peça girada, e não pelo retângulo
 * original: uma cápsula de 126px deitada a 22° ocupa bem mais altura do que os
 * 43px dela, e é essa altura a mais que encosta na peça de cima.
 */
export function caixaDaPeca(p: Peca, largura: number, altura: number): Caixa {
	const w = p.d;
	const h = alturaDaPeca(p);

	const rad = ((p.giro ?? 0) * Math.PI) / 180;
	const cos = Math.abs(Math.cos(rad));
	const sen = Math.abs(Math.sin(rad));
	const wg = w * cos + h * sen;
	const hg = h * cos + w * sen;

	// O giro é em torno do centro: a caixa cresce para os dois lados.
	const dx = (wg - w) / 2;
	const dy = (hg - h) / 2;

	const x =
		p.left !== undefined
			? medir(p.left, largura)
			: largura - medir(p.right ?? "0", largura) - w;
	const y =
		p.top !== undefined ? medir(p.top, altura) : altura - medir(p.bottom ?? "0", altura) - h;

	return { x: x - dx, y: y - dy, w: wg, h: hg };
}
