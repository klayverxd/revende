/**
 * Playful 3D — a matemática isométrica da direção.
 *
 * Todas as peças desta amostra são desenhadas em três dimensões e projetadas
 * aqui. Ter uma projeção só é o que mantém a luz, a sombra e as linhas de
 * camada na mesma direção em todas elas: sem isso, cada desenho inventa a
 * própria perspectiva e a página vira colagem.
 *
 * Eixos do modelo: `x` cresce para a direita-e-baixo da tela, `y` para a
 * esquerda-e-baixo, `z` para cima. É a isometria clássica de 30°.
 *
 * Módulo puro: roda uma vez, no servidor, e o resultado é string de SVG.
 * Nada aqui depende de React, de navegador ou de estado.
 */

const COS30 = Math.cos(Math.PI / 6);

/**
 * Um círculo deitado na mesa sempre vira a MESMA elipse: eixo maior
 * horizontal, sem rotação. (Os valores são os de uma matriz de projeção com
 * valores singulares √1,5 e √0,5.) Serve para furos, bases redondas e sombras.
 */
export const DISCO_RX = Math.sqrt(1.5);
export const DISCO_RY = Math.SQRT1_2;

export type Ponto = readonly [x: number, y: number, z: number];

export function projetar(x: number, y: number, z: number): [number, number] {
	return [(x - y) * COS30, (x + y) / 2 - z];
}

function duasCasas(n: number): number {
	return Math.round(n * 100) / 100;
}

/** Lista de pontos 3D → atributo `points` de um `<polygon>`. */
export function pts(pontos: readonly Ponto[]): string {
	return pontos
		.map(([x, y, z]) => {
			const [sx, sy] = projetar(x, y, z);
			return `${duasCasas(sx)},${duasCasas(sy)}`;
		})
		.join(" ");
}

/**
 * As três faces que o olho vê de um bloco isométrico.
 *
 * `esq` é a face da frente-esquerda (plano y = máximo) e `dir` a da
 * frente-direita (plano x = máximo). A distinção não é decorativa: cada uma
 * recebe as linhas de camada na inclinação certa (+30° e −30°) e um tom de
 * sombreamento diferente, com a luz sempre vindo de cima e da esquerda.
 */
export interface Faces {
	topo: string;
	esq: string;
	dir: string;
}

export interface Medidas {
	/** Largura (eixo x) da base. */
	l: number;
	/** Profundidade (eixo y) da base. */
	p: number;
	/** Altura (eixo z). */
	a: number;
	/** Altura em que a base do bloco começa. */
	base?: number;
	cx?: number;
	cy?: number;
	/** Largura do topo, quando menor que a da base (tronco de pirâmide). */
	lTopo?: number;
	/** Profundidade do topo, idem. */
	pTopo?: number;
}

export function bloco({ l, p, a, base = 0, cx = 0, cy = 0, lTopo = l, pTopo = p }: Medidas): Faces {
	const z0 = base;
	const z1 = base + a;
	const bx0 = cx - l / 2;
	const bx1 = cx + l / 2;
	const by0 = cy - p / 2;
	const by1 = cy + p / 2;
	const tx0 = cx - lTopo / 2;
	const tx1 = cx + lTopo / 2;
	const ty0 = cy - pTopo / 2;
	const ty1 = cy + pTopo / 2;
	return {
		topo: pts([
			[tx0, ty0, z1],
			[tx1, ty0, z1],
			[tx1, ty1, z1],
			[tx0, ty1, z1],
		]),
		esq: pts([
			[tx0, ty1, z1],
			[tx1, ty1, z1],
			[bx1, by1, z0],
			[bx0, by1, z0],
		]),
		dir: pts([
			[tx1, ty0, z1],
			[tx1, ty1, z1],
			[bx1, by1, z0],
			[bx1, by0, z0],
		]),
	};
}

/** Retângulo deitado na altura `z` (uma marca no topo de uma peça). */
export function placaZ(z: number, x0: number, x1: number, y0: number, y1: number): string {
	return pts([
		[x0, y0, z],
		[x1, y0, z],
		[x1, y1, z],
		[x0, y1, z],
	]);
}

/** Retângulo em pé no plano y = `y` (uma letra na face de um letreiro). */
export function placaY(y: number, x0: number, x1: number, z0: number, z1: number): string {
	return pts([
		[x0, y, z1],
		[x1, y, z1],
		[x1, y, z0],
		[x0, y, z0],
	]);
}

export interface Disco {
	cx: number;
	cy: number;
	rx: number;
	ry: number;
}

/** Círculo deitado (furo, base redonda, sombra) → atributos de `<ellipse>`. */
export function disco(r: number, z: number, cx = 0, cy = 0): Disco {
	const [sx, sy] = projetar(cx, cy, z);
	return {
		cx: duasCasas(sx),
		cy: duasCasas(sy),
		rx: duasCasas(r * DISCO_RX),
		ry: duasCasas(r * DISCO_RY),
	};
}

/** Estrela deitada na altura `z` — o cortador do catálogo. */
export function estrela(pontas: number, raioExterno: number, raioInterno: number, z: number): Ponto[] {
	const saida: Ponto[] = [];
	for (let i = 0; i < pontas * 2; i += 1) {
		const r = i % 2 === 0 ? raioExterno : raioInterno;
		const angulo = (Math.PI * i) / pontas;
		saida.push([r * Math.cos(angulo), r * Math.sin(angulo), z]);
	}
	return saida;
}

/**
 * Luminância relativa, para decidir se as linhas de camada de uma peça são
 * escuras ou claras. Um chaveiro preto precisa de risco claro; um branco, de
 * risco escuro. É a diferença entre a peça ter textura e ser uma mancha.
 */
export function ehEscura(hex: string): boolean {
	const limpo = hex.replace("#", "");
	const cheio = limpo.length === 3 ? limpo.split("").map(c => c + c).join("") : limpo;
	const r = parseInt(cheio.slice(0, 2), 16);
	const g = parseInt(cheio.slice(2, 4), 16);
	const b = parseInt(cheio.slice(4, 6), 16);
	if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return false;
	return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 < 0.45;
}
