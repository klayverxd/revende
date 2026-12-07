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
 * Repalo): anel, disco, cruz e cápsula. QUATRO figuras e mais nenhuma —
 * nada de estrela, onda ou triângulo. A disciplina é o que faz um fundo
 * parecer uma marca em vez de um banco de clip-art.
 *
 * O ARCO (meio círculo) saiu em 2026-12-07, a pedido do usuário, junto com o
 * giro: girando, ele só balançava torto em volta de um centro que não é o
 * dele, e parado ele era o único sem par na página.
 *
 * A cápsula não é figura nova de verdade: é a forma do botão principal e do
 * chip, que a folha já reserva em `--lj-r-pilula`. Trazê-la para o fundo faz
 * o enfeite citar a interface em vez de inventar um repertório paralelo.
 * ────────────────────────────────────────────────────────────────────────────
 */

export type Figura = "anel" | "disco" | "cruz" | "capsula";

export interface Peca {
	readonly f: Figura;
	/** Lado do quadrado que a contém, em px. A cápsula é mais baixa. */
	readonly d: number;
	/** Um token de cor; a peça é desenhada com `currentColor`. */
	readonly cor: string;
	readonly top?: string;
	readonly bottom?: string;
	readonly left?: string;
	readonly right?: string;
	/** A pose da cruz e da cápsula. A cruz torta é o que ela tem de brincalhão. */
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
 * A cápsula é a única figura que não é quadrada, e precisa da proporção na
 * MEDIDA, não no `transform`: 34% da largura. É o que dá a barra do botão;
 * mais alta que isso ela vira um comprimido gordo, e no limite um disco
 * esticado.
 */
export const PROPORCAO: Partial<Record<Figura, number>> = { capsula: 0.34 };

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
	/*
	 * O herói ficou com duas peças: desde 2026-12-07 as formas do herói são
	 * as GOTAS com foto dentro (`heroi.tsx`). Forma vazia ao lado de forma
	 * com peça dentro só diz "enfeite".
	 *
	 * Saiu o disco azul-marinho do canto de baixo: as gotas são exatamente
	 * isso, e um disco parado ao lado delas parecia uma gota que não
	 * responde ao toque. E sem o arco o herói ficou mais baixo, e o canto de
	 * baixo à esquerda passou a ser o dos botões. O anel claro foi para o
	 * vão entre os botões e as gotas. No celular as duas somem (`longe`):
	 * ali as gotas ocupam a faixa de baixo do herói, onde elas moravam.
	 */
	heroi: [
		{ f: "cruz", d: 34, cor: "var(--lj-acao)", bottom: "9%", right: "8%", giro: 14, longe: true },
		{ f: "anel", d: 54, cor: "var(--lj-areia)", bottom: "6%", left: "44%", longe: true },
	],
	navy: [
		{ f: "anel", d: 200, cor: "var(--lj-navy-suave)", bottom: "8%", left: "7%", deriva: true },
		{ f: "disco", d: 64, cor: "var(--lj-acao)", top: "10%", right: "7%", deriva: true },
		{ f: "cruz", d: 40, cor: "var(--lj-navy-tinta)", top: "54%", right: "40%", giro: -12, longe: true },
		{ f: "capsula", d: 150, cor: "var(--lj-navy-realce)", bottom: "12%", right: "7%", giro: 24 },
	],
	/* Daqui para baixo: `top` negativo nunca; `bottom` negativo atravessa. */
	calma: [
		{ f: "disco", d: 120, cor: "var(--lj-palco)", top: "6%", right: "7%", deriva: true },
		{ f: "cruz", d: 28, cor: "var(--lj-acao)", bottom: "16%", left: "7%", giro: 18 },
		{ f: "capsula", d: 104, cor: "var(--lj-areia)", bottom: "10%", right: "35%", giro: -8, longe: true },
		{ f: "anel", d: 44, cor: "var(--lj-navy-suave)", top: "26%", left: "7%" },
	],
	secaoA: [
		{ f: "anel", d: 150, cor: "var(--lj-areia)", top: "11%", right: "7%", deriva: true },
		{ f: "cruz", d: 30, cor: "var(--lj-acao)", bottom: "8%", left: "7%", giro: -14 },
		{ f: "capsula", d: 118, cor: "var(--lj-palco)", top: "38%", left: "7%", giro: 72 },
		{ f: "disco", d: 20, cor: "var(--lj-navy-suave)", top: "13%", left: "38%", longe: true },
		/* Era um arco; virou cápsula quando o arco saiu, para a seção não
		   perder a peça que atravessa a emenda. */
		{ f: "capsula", d: 86, cor: "var(--lj-areia)", bottom: "-12px", left: "22%", giro: -10, longe: true },
	],
	secaoB: [
		{ f: "disco", d: 46, cor: "var(--lj-acao)", top: "14%", right: "7%", deriva: true },
		{ f: "capsula", d: 126, cor: "var(--lj-areia)", top: "9%", right: "30%", giro: -22, longe: true },
		{ f: "anel", d: 64, cor: "var(--lj-navy-suave)", bottom: "-28px", right: "43%", longe: true },
		{ f: "cruz", d: 24, cor: "var(--lj-navy)", bottom: "10%", left: "36%", longe: true, giro: 20 },
	],
	/** O topo do catálogo: a grade já é densa, então as peças ficam nas bordas. */
	catalogo: [
		{ f: "anel", d: 128, cor: "var(--lj-areia)", top: "7%", left: "7%", deriva: true },
		{ f: "capsula", d: 110, cor: "var(--lj-palco)", top: "26%", right: "7%", giro: 18 },
		{ f: "cruz", d: 26, cor: "var(--lj-acao)", bottom: "16%", right: "9%", giro: -10, longe: true },
		{ f: "disco", d: 34, cor: "var(--lj-navy-suave)", bottom: "8%", left: "28%", longe: true },
	],
	/** Páginas de texto: peças só nas margens, nunca atrás do parágrafo. */
	leitura: [
		{ f: "disco", d: 56, cor: "var(--lj-areia)", bottom: "16%", left: "7%" },
		{ f: "cruz", d: 26, cor: "var(--lj-acao)", top: "12%", left: "8%", giro: 16, longe: true },
		{ f: "capsula", d: 96, cor: "var(--lj-areia)", bottom: "-24px", left: "26%", giro: -12, longe: true },
	],
	rodape: [
		{ f: "anel", d: 96, cor: "var(--lj-acao)", top: "8%", left: "8%", deriva: true },
		{ f: "capsula", d: 128, cor: "var(--lj-navy-realce)", top: "40%", right: "37%", giro: -18, longe: true },
		{ f: "disco", d: 28, cor: "var(--lj-navy-suave)", bottom: "22%", left: "7%" },
	],
} satisfies Record<string, readonly Peca[]>;

export type ArranjoFormas = keyof typeof ARRANJOS;

/**
 * O quanto a peça anda sozinha, em px, para cada lado.
 *
 * É o raio do caminho que a flutuação percorre (`--lj-f-x1…y3` na folha).
 * Entra na folga do teste: duas peças a 16px uma da outra, cada uma
 * flutuando na direção da outra, se encostam — e peça encostada em peça é o
 * borrão que a regra 1 proíbe.
 *
 * Era 7, e com 7 a flutuação não aparecia: o usuário olhou a página e disse
 * que a animação estava faltando. Sete pixels numa peça de 120 é menos de 6%
 * do tamanho dela, e o olho não separa isso de uma peça parada. Pediu mais,
 * duas vezes ("ainda não está muito perceptível"), e 22 é onde a peça
 * claramente sai do lugar e volta.
 *
 * O preço foi pago no arranjo, não no teste: com 22 de cada lado, duas peças
 * precisam de 60px entre si (16 + 2 × 22), e a margem da borda subiu para
 * 30px. Metade das peças saiu de 5% para 7% da lateral por isso.
 *
 * No celular o voo encolhe para 70%, junto com a peça (`--lj-f-escala` na
 * folha) — o teste mede com a mesma escala.
 */
export const ANDA_SOZINHA = 22;

/**
 * O quanto o ponteiro puxa a peça mais leve, no máximo, em px.
 *
 * Mora aqui, e não só no ímã (`ima.tsx`), porque entra numa segunda conta: o
 * alcance com que a peça pode chegar perto de um texto (`alcanceDaPeca`).
 * Acima de ~34px ela se descola do lugar e o fundo passa a disputar atenção
 * com o produto, que é o assunto.
 */
export const PUXAO = 30;

/**
 * OS DOIS TONS DE PEÇA, e a regra que separa um do outro.
 *
 * FUNDO é a peça clara — areia, palco. É marca-d'água: pode passar por trás de
 * uma frase, porque o texto mais claro do site (`--lj-suave`) continua acima
 * de 4,5:1 sobre ela. É o tom das peças grandes.
 *
 * ACENTO é a peça de cor — coral, navy, e no Natal a guirlanda verde e a
 * estrela dourada. Ela NUNCA passa por trás de texto: coral sob o texto
 * cinza dá 2:1, e a guirlanda verde de 2026-12-07 apagou a frase do topo do
 * catálogo (o usuário mandou o print). Como a peça anda — flutua, e o ponteiro
 * puxa — "longe do texto" não dá para garantir no arranjo, em porcentagem,
 * para todas as larguras. É medido na página (`formas-guarda.tsx`): o acento
 * cujo alcance encosta num texto vira fundo naquela tela.
 */
export type TomDaPeca = "fundo" | "acento";

export const CORES_DE_FUNDO: readonly string[] = ["var(--lj-areia)", "var(--lj-palco)"];

export function tomDaPeca(p: Pick<Peca, "cor">): TomDaPeca {
	return CORES_DE_FUNDO.includes(p.cor) ? "fundo" : "acento";
}

/** Folga entre o alcance da peça e a letra: encostar já atrapalha a leitura. */
export const FOLGA_DO_TEXTO = 4;

/**
 * Até onde a peça pode ir a partir do lugar dela, em px: o voo da flutuação,
 * na escala da tela, mais o puxão do ponteiro onde há ponteiro. Com movimento
 * reduzido ela não anda, e só conta a folga.
 */
export function alcanceDaPeca(op: {
	readonly escala: number;
	readonly cursor: boolean;
	readonly parada: boolean;
}): number {
	if (op.parada) return FOLGA_DO_TEXTO;
	return ANDA_SOZINHA * op.escala + (op.cursor ? PUXAO : 0) + FOLGA_DO_TEXTO;
}

/** A peça, crescida do alcance para os quatro lados, toca alguma das caixas? */
export function encostaEmTexto(
	peca: Caixa,
	alcance: number,
	textos: readonly Caixa[],
): boolean {
	const x0 = peca.x - alcance;
	const y0 = peca.y - alcance;
	const x1 = peca.x + peca.w + alcance;
	const y1 = peca.y + peca.h + alcance;
	return textos.some(t => t.x < x1 && t.x + t.w > x0 && t.y < y1 && t.y + t.h > y0);
}

/**
 * As figuras que giram: a cruz e a cápsula — o "mais" e o "menos".
 *
 * Anel e disco ficam de fora porque círculo girando é círculo parado: a
 * animação custaria uma camada de composição por peça e não mudaria um pixel
 * (o usuário apontou o mesmo, em 2026-12-07).
 *
 * Girar muda a GEOMETRIA, não só o enfeite: uma cápsula de 150 × 51 que dá a
 * volta varre um círculo de 158px de diâmetro. É por isso que `caixaDaPeca`
 * pergunta isto antes de medir.
 */
export const GIRAM: readonly Figura[] = ["cruz", "capsula"];

/**
 * O diâmetro do círculo que cada figura varre ao girar, em múltiplos de `d`.
 *
 * NÃO É A DIAGONAL DA CAIXA, e a diferença decide se o arranjo cabe:
 *
 *   CRUZ — o que vai mais longe do centro é o canto da ponta da barra, em
 *   (d/2, 0,12·d): as barras têm 24% de espessura (`inset 38%` na folha).
 *   Dá 1,03·d. A diagonal daria 1,41·d — uma cruz de 34px ocupando 48.
 *
 *   CÁPSULA — as pontas são meio círculo, então o ponto mais longe é a
 *   ponta, a d/2 do centro. Ela varre exatamente o próprio comprimento.
 */
const VARRE: Partial<Record<Figura, number>> = {
	cruz: 2 * Math.hypot(0.5, 0.12),
	capsula: 1,
};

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
 * QUEM GIRA OCUPA UM CÍRCULO. A cruz e a cápsula dão a volta inteira (ver
 * `GIRAM`), então a caixa é o quadrado em volta do círculo que a peça varre
 * (`VARRE`), centrado no centro dela. O ângulo inicial deixa
 * de importar — em algum momento da volta ela passa por todos.
 *
 * Quem não gira (anel e disco) ocupa o próprio retângulo; o `giro` entra pela
 * caixa envolvente, por via das dúvidas, mas hoje nenhuma peça redonda tem.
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

	let wg: number;
	let hg: number;
	if (GIRAM.includes(p.f)) {
		wg = hg = w * (VARRE[p.f] ?? Math.SQRT2);
	} else {
		const rad = ((p.giro ?? 0) * Math.PI) / 180;
		const cos = Math.abs(Math.cos(rad));
		const sen = Math.abs(Math.sin(rad));
		wg = w * cos + h * sen;
		hg = h * cos + w * sen;
	}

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
