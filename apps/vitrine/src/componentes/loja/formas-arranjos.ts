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
 * ── 2. PARA CIMA, NUNCA. PARA BAIXO, DE PROPÓSITO ──────────────────────────
 *
 * A emenda de duas seções não é borda da página: é o meio dela. Uma peça
 * cortada ali vira meia-lua encostada numa linha invisível, e o olho lê a
 * linha em vez da peça. Por isso `.lj-com-formas` corta só na horizontal
 * (`overflow-x: clip; overflow-y: visible`) e a peça ATRAVESSA — a mesma
 * figura aparece nas duas seções, que passam a ler como uma folha só.
 *
 * Atravessa quem DESCE, e só quem desce. Uma seção pinta depois da anterior:
 * o que vaza para baixo passa por baixo do conteúdo da seguinte, e o que
 * vazasse para cima passaria POR CIMA do texto da anterior — peça de fundo em
 * cima de parágrafo. Daí a regra ser assimétrica: `bottom` negativo pode,
 * `top` negativo não, fora dos arranjos de superfície pintada.
 *
 * O que a regra 1 proibia aqui continua proibido, só que agora medido ENTRE
 * ARRANJOS VIZINHOS: a peça que desce de um não pode encontrar a que mora no
 * topo do outro. É a colisão que ninguém enxerga escrevendo um arranjo só, e
 * é a que apareceu na tela — um arco grudado numa cápsula virando borrão.
 *
 * `heroi`, `navy` e `rodape` seguem livres nos dois sentidos: as duas últimas
 * têm fundo pintado próprio, onde a peça cortada na borda lê como recorte de
 * propósito, e o herói é o primeiro bloco da página.
 *
 * O teste ao lado confere tudo isso em três alturas e duas larguras.
 */
export const ARRANJOS = {
	heroi: [
		{ f: "anel", d: 180, cor: "var(--lj-acao)", top: "5%", right: "6%", deriva: true },
		{ f: "disco", d: 88, cor: "var(--lj-navy)", bottom: "7%", left: "5%" },
		{ f: "arco", d: 120, cor: "var(--lj-areia)", top: "24%", left: "4%", giro: 90 },
		{ f: "cruz", d: 34, cor: "var(--lj-acao)", bottom: "9%", right: "8%", giro: 14 },
		{ f: "capsula", d: 132, cor: "var(--lj-palco)", top: "6%", right: "38%", giro: -16, longe: true },
		{ f: "anel", d: 54, cor: "var(--lj-areia)", bottom: "6%", left: "38%", longe: true },
	],
	navy: [
		{ f: "anel", d: 200, cor: "var(--lj-navy-suave)", bottom: "8%", left: "4%", deriva: true },
		{ f: "disco", d: 64, cor: "var(--lj-acao)", top: "10%", right: "6%", deriva: true },
		{ f: "cruz", d: 40, cor: "var(--lj-navy-tinta)", top: "50%", right: "40%", giro: -12, longe: true },
		{ f: "arco", d: 96, cor: "var(--lj-navy-fio)", top: "8%", left: "34%", giro: 180, longe: true },
		{ f: "capsula", d: 150, cor: "var(--lj-navy-realce)", bottom: "12%", right: "5%", giro: 24 },
	],
	/* Daqui para baixo: `top` negativo nunca; `bottom` negativo atravessa. */
	calma: [
		{ f: "disco", d: 120, cor: "var(--lj-palco)", top: "6%", right: "5%", deriva: true },
		{ f: "cruz", d: 28, cor: "var(--lj-acao)", bottom: "16%", left: "5%", giro: 18 },
		{ f: "capsula", d: 104, cor: "var(--lj-areia)", bottom: "10%", right: "30%", giro: -8, longe: true },
		{ f: "anel", d: 44, cor: "var(--lj-navy-suave)", top: "26%", left: "6%" },
	],
	secaoA: [
		{ f: "anel", d: 150, cor: "var(--lj-areia)", top: "6%", right: "5%", deriva: true },
		{ f: "cruz", d: 30, cor: "var(--lj-acao)", bottom: "10%", left: "6%", giro: -14 },
		{ f: "capsula", d: 118, cor: "var(--lj-palco)", top: "38%", left: "5%", giro: 72 },
		{ f: "disco", d: 20, cor: "var(--lj-navy-suave)", top: "8%", left: "34%", longe: true },
		{ f: "arco", d: 86, cor: "var(--lj-areia)", bottom: "-30px", left: "22%", longe: true },
	],
	secaoB: [
		{ f: "arco", d: 140, cor: "var(--lj-palco)", bottom: "10%", left: "5%", giro: 90, deriva: true },
		{ f: "disco", d: 46, cor: "var(--lj-acao)", top: "14%", right: "6%", deriva: true },
		{ f: "capsula", d: 126, cor: "var(--lj-areia)", top: "7%", right: "30%", giro: -22, longe: true },
		{ f: "anel", d: 64, cor: "var(--lj-navy-suave)", bottom: "-28px", right: "45%" },
		{ f: "cruz", d: 24, cor: "var(--lj-navy)", bottom: "10%", left: "28%", longe: true, giro: 20 },
	],
	/** O topo do catálogo: a grade já é densa, então as peças ficam nas bordas. */
	catalogo: [
		{ f: "anel", d: 128, cor: "var(--lj-areia)", top: "7%", left: "5%", deriva: true },
		{ f: "capsula", d: 110, cor: "var(--lj-palco)", top: "26%", right: "6%", giro: 18 },
		{ f: "cruz", d: 26, cor: "var(--lj-acao)", bottom: "16%", right: "9%", giro: -10, longe: true },
		{ f: "disco", d: 34, cor: "var(--lj-navy-suave)", bottom: "8%", left: "28%", longe: true },
	],
	/** Páginas de texto: peças só nas margens, nunca atrás do parágrafo. */
	leitura: [
		{ f: "arco", d: 128, cor: "var(--lj-palco)", top: "8%", right: "6%", giro: 90, deriva: true },
		{ f: "disco", d: 56, cor: "var(--lj-areia)", bottom: "16%", left: "6%" },
		{ f: "cruz", d: 26, cor: "var(--lj-acao)", top: "12%", left: "8%", giro: 16, longe: true },
		{ f: "capsula", d: 96, cor: "var(--lj-areia)", bottom: "-24px", left: "26%", giro: -12, longe: true },
	],
	rodape: [
		{ f: "arco", d: 160, cor: "var(--lj-navy-suave)", bottom: "10%", right: "5%", longe: true },
		{ f: "anel", d: 96, cor: "var(--lj-acao)", top: "8%", left: "8%", deriva: true },
		{ f: "capsula", d: 128, cor: "var(--lj-navy-realce)", top: "40%", right: "34%", giro: -18, longe: true },
		{ f: "disco", d: 28, cor: "var(--lj-navy-suave)", bottom: "22%", left: "6%" },
	],
} satisfies Record<string, readonly Peca[]>;

export type ArranjoFormas = keyof typeof ARRANJOS;

/**
 * O quanto a peça anda sozinha, em px, para cada lado.
 *
 * É a amplitude da flutuação (`--lj-f-sobe` na folha) e o teto do ímã do
 * ponteiro. Entra na folga do teste: duas peças a 16px uma da outra, cada uma
 * flutuando 7px na direção da outra, se encostam — e peça encostada em peça é
 * o borrão que a regra 1 proíbe.
 */
export const ANDA_SOZINHA = 7;

/**
 * Margem que toda peça guarda da borda lateral da seção.
 *
 * NENHUMA PEÇA É CORTADA PELOS LADOS (pedido do usuário, 2026-12-07). Era o
 * contrário: metade delas nascia com `left`/`right` negativo, de propósito,
 * para o fundo parecer maior que a tela. Só que o que aparecia não era uma
 * peça saindo da tela — era meia peça, encostada na borda, lida como erro de
 * recorte.
 *
 * `overflow-x: clip` continua na folha, mas vira rede de segurança: o que
 * garante a margem é esta conta, conferida no teste nas três larguras.
 */
export const MARGEM_LATERAL = 8;

/** Os arranjos de superfície pintada, livres nos dois sentidos. Ver a regra 2. */
export const PODE_VAZAR_NA_VERTICAL: readonly ArranjoFormas[] = ["heroi", "navy", "rodape"];

/**
 * Quem encosta em quem, na ordem em que a página empilha.
 *
 * SÓ ENTRAM OS PARES EM QUE A TRAVESSIA APARECE. A peça que desce para dentro
 * de `navy` ou de `rodape` não encosta em nada: as duas têm fundo pintado e
 * pintam depois, então o fundo delas cobre o que veio de cima. O par só
 * importa quando a seção de baixo é transparente.
 *
 * A lista veio da home medida no navegador, não de leitura do JSX:
 *
 *   heroi → secaoA → (secaoB ⇄ secaoA, uma vez por fileira de produto) →
 *   navy → calma → leitura → secaoB → navy → secaoA → rodape
 *
 * Foi essa medição que revelou `secaoB` duas vezes seguidas — a chamada de
 * revendedores repetia o arranjo das dúvidas, logo abaixo dela. Hoje ela é
 * `leitura`.
 */
export const VIZINHOS: readonly (readonly [ArranjoFormas, ArranjoFormas])[] = [
	["heroi", "secaoA"],
	["secaoB", "secaoA"],
	["secaoA", "secaoB"],
	["calma", "leitura"],
	["leitura", "secaoB"],
];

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
 *
 * `escala` é o encolhimento do celular (0.7 abaixo de 768px, na folha). A
 * MEDIDA encolhe, a ÂNCORA não: `left: "16%"` continua valendo 16% da largura
 * nova. Por isso a conta precisa dos dois separados — e por isso uma peça
 * pode caber no desktop e estourar a margem no celular, que foi exatamente o
 * que este parâmetro passou a pegar.
 */
export function caixaDaPeca(
	p: Peca,
	largura: number,
	altura: number,
	escala = 1,
): Caixa {
	const w = p.d * escala;
	const h = alturaDaPeca(p) * escala;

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
