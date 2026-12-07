import type { TemaId } from "@/dados/loja";

/**
 * O desenho da Vitrine — fio, forma e volume num arquivo só.
 *
 * Toda peça desta folha obedece às três regras da identidade:
 *
 *   FIO     — um traço de 2px e nada mais. `non-scaling-stroke` mantém os 2px
 *             em 360px e em 1440px; sem ele a linha engorda junto com a tela e
 *             a assinatura se perde no desktop.
 *   FORMA   — curvas antes de cantos. Nenhuma peça é um retângulo.
 *   VOLUME  — a luz vem de cima e da esquerda. Toda peça apoia numa elipse de
 *             sombra que cai para a direita, e nenhuma inventa outra direção.
 *
 * Nada aqui usa imagem: são composições de SVG, que pesam quase nada no 4G,
 * trocam de cor com o tema e nunca ficam embaçadas.
 */

const TRACO = {
	fill: "none",
	stroke: "currentColor",
	strokeWidth: 2,
	strokeLinecap: "round",
	strokeLinejoin: "round",
	vectorEffect: "non-scaling-stroke",
} as const;

/* =============================================================== ícones === */

interface IconeProps {
	tamanho?: number;
}

function Icone({ tamanho = 22, children }: IconeProps & { children: React.ReactNode }) {
	return (
		<svg
			width={tamanho}
			height={tamanho}
			viewBox="0 0 24 24"
			aria-hidden="true"
			focusable="false"
		>
			{children}
		</svg>
	);
}

export function Lupa({ tamanho = 20 }: IconeProps) {
	return (
		<Icone tamanho={tamanho}>
			<circle cx="11" cy="11" r="6.5" {...TRACO} />
			<path d="M 15.8 15.8 L 20 20" {...TRACO} />
		</Icone>
	);
}

/**
 * Sacola — o ícone do carrinho.
 *
 * Era o carretel de filamento, que é a assinatura da marca e por isso parecia
 * a escolha certa. Só que ali em cima, do tamanho de 22px e ao lado de uma
 * lupa, ele vira dois círculos concêntricos: lê como alvo, botão de gravar ou
 * disco — qualquer coisa menos "o que eu já escolhi". O carretel continua
 * sendo a marca no resto do site; o lugar de dizer "carrinho" não é o lugar
 * de ser original.
 *
 * Os lados abaulam de leve e o fundo é arredondado: a forma da identidade não
 * tem canto vivo, nem aqui.
 */
export function Sacola({ tamanho = 22 }: IconeProps) {
	return (
		<Icone tamanho={tamanho}>
			<path
				d="M5.9 8h12.2a1 1 0 0 1 1 1.1l-.88 9.1A2.9 2.9 0 0 1 15.34 21H8.66a2.9 2.9 0 0 1-2.88-2.8L4.9 9.1A1 1 0 0 1 5.9 8z"
				{...TRACO}
			/>
			<path d="M9.2 10.3V7.6a2.8 2.8 0 0 1 5.6 0v2.7" {...TRACO} />
		</Icone>
	);
}

export function Mais({ tamanho = 20 }: IconeProps) {
	return (
		<Icone tamanho={tamanho}>
			<path d="M 12 5 L 12 19 M 5 12 L 19 12" {...TRACO} />
		</Icone>
	);
}

export function Menos({ tamanho = 20 }: IconeProps) {
	return (
		<Icone tamanho={tamanho}>
			<path d="M 5 12 L 19 12" {...TRACO} />
		</Icone>
	);
}

export function Fechar({ tamanho = 20 }: IconeProps) {
	return (
		<Icone tamanho={tamanho}>
			<path d="M 6 6 L 18 18 M 18 6 L 6 18" {...TRACO} />
		</Icone>
	);
}

export function Certo({ tamanho = 18 }: IconeProps) {
	return (
		<Icone tamanho={tamanho}>
			<path d="M 5 13 L 10 18 L 19 6" {...TRACO} />
		</Icone>
	);
}

export function Seta({ tamanho = 18 }: IconeProps) {
	return (
		<Icone tamanho={tamanho}>
			<path d="M 4 12 L 19 12 M 13 6 L 19 12 L 13 18" {...TRACO} />
		</Icone>
	);
}

export function Filtro({ tamanho = 20 }: IconeProps) {
	return (
		<Icone tamanho={tamanho}>
			<path d="M 4 7 L 20 7 M 7 12 L 17 12 M 10 17 L 14 17" {...TRACO} />
		</Icone>
	);
}

export function Menu({ tamanho = 22 }: IconeProps) {
	return (
		<Icone tamanho={tamanho}>
			<path d="M 4 7 L 20 7 M 4 12 L 20 12 M 4 17 L 20 17" {...TRACO} />
		</Icone>
	);
}

export function Whats({ tamanho = 20 }: IconeProps) {
	return (
		<Icone tamanho={tamanho}>
			<path d="M 4 20 L 5.3 16.2 A 8 8 0 1 1 8 18.8 Z" {...TRACO} />
			<path d="M 9.2 9 C 9.2 11.6 12 14.4 14.6 14.6 L 15.6 13.2 L 14 12.3 L 13.1 13.1 C 12.2 12.7 11.2 11.7 10.8 10.8 L 11.6 9.9 L 10.7 8.3 Z" {...TRACO} />
		</Icone>
	);
}

export function Insta({ tamanho = 20 }: IconeProps) {
	return (
		<Icone tamanho={tamanho}>
			<rect x="4" y="4" width="16" height="16" rx="5" {...TRACO} />
			<circle cx="12" cy="12" r="3.6" {...TRACO} />
			<path d="M 16.8 7.4 L 16.81 7.4" {...TRACO} strokeWidth={2.6} />
		</Icone>
	);
}

/** O bico da impressora — o selo de "aqui é impressão 3D". */
export function Bico({ tamanho = 20 }: IconeProps) {
	return (
		<Icone tamanho={tamanho}>
			<path d="M 12 2 L 12 5" {...TRACO} />
			<path d="M 7 5 L 17 5 L 17 12 L 14 12 L 12.8 16 L 11.2 16 L 10 12 L 7 12 Z" {...TRACO} />
			<path d="M 5 21 L 19 21" {...TRACO} />
		</Icone>
	);
}

/** O lápis de "você escolhe": o nome, a cor e o tamanho saem de quem pede. */
export function Lapis({ tamanho = 20 }: IconeProps) {
	return (
		<Icone tamanho={tamanho}>
			<path d="M 5 19 L 6 14.5 L 15.5 5 L 19 8.5 L 9.5 18 Z" {...TRACO} />
			<path d="M 13.5 7 L 17 10.5" {...TRACO} />
		</Icone>
	);
}

/** A caixa em perspectiva — a peça embalada, e o volume que ela é. */
export function Caixa({ tamanho = 20 }: IconeProps) {
	return (
		<Icone tamanho={tamanho}>
			<path d="M 4 8 L 12 4 L 20 8 L 20 16.5 L 12 20.5 L 4 16.5 Z" {...TRACO} />
			<path d="M 4 8 L 12 12 L 20 8 M 12 12 L 12 20.5" {...TRACO} />
		</Icone>
	);
}

/* ================================================================ peças === */

/**
 * As peças do catálogo, cada uma numa linha só, dentro de 100×100 e apoiada
 * na mesma linha de bancada (y = 84). Desenhar todas com a mesma base é o que
 * faz a grade parecer uma prateleira, e não um mostruário de ícones soltos.
 */
const PECAS: Record<string, { d: string; rotulo: string }> = {
	chaveiro: {
		d: "M 50 16 A 10 10 0 1 1 50 36 A 10 10 0 1 1 50 16 M 50 36 L 50 42 M 40 42 L 60 42 C 68 42, 72 46, 72 54 L 72 72 C 72 80, 68 84, 60 84 L 40 84 C 32 84, 28 80, 28 72 L 28 54 C 28 46, 32 42, 40 42 M 38 60 L 62 60 M 38 70 L 54 70",
		rotulo: "Chaveiro",
	},
	bicho: {
		d: "M 24 84 C 18 76, 20 62, 30 58 C 30 46, 40 38, 50 38 C 60 38, 70 46, 70 58 C 80 62, 82 76, 76 84 M 42 52 L 42.5 52 M 58 52 L 58.5 52 M 42 64 C 46 70, 54 70, 58 64",
		rotulo: "Brinquedo",
	},
	polvo: {
		d: "M 28 52 C 28 30, 72 30, 72 52 C 72 60, 68 64, 62 64 L 38 64 C 32 64, 28 60, 28 52 M 42 48 L 42.5 48 M 58 48 L 58.5 48 M 43 56 C 47 60, 53 60, 57 56 M 36 64 C 32 72, 26 77, 21 84 M 46 64 C 44 72, 42 78, 41 84 M 54 64 C 56 72, 58 78, 59 84 M 64 64 C 68 72, 74 77, 79 84",
		rotulo: "Polvo sensorial",
	},
	dragao: {
		d: "M 14 80 C 14 68, 26 62, 36 66 C 46 70, 54 66, 58 58 C 62 48, 58 40, 50 38 C 50 26, 62 20, 72 26 C 82 32, 82 46, 72 50 C 66 53, 60 51, 58 46 M 68 34 L 68.5 34 M 74 24 L 82 16 M 66 22 L 68 12 M 30 64 L 25 56 M 42 68 L 39 60 M 53 62 L 56 54 M 10 84 L 90 84",
		rotulo: "Dragão articulado",
	},
	articulado: {
		d: "M 50 12 A 8 8 0 1 1 50 28 A 8 8 0 1 1 50 12 M 50 28 L 50 34 M 36 44 A 10 10 0 1 1 56 44 A 10 10 0 1 1 36 44 M 44 60 A 9 9 0 1 1 62 60 A 9 9 0 1 1 44 60 M 38 75 A 8 8 0 1 1 54 75 A 8 8 0 1 1 38 75",
		rotulo: "Chaveiro articulado",
	},
	coelho: {
		d: "M 36 44 C 32 32, 30 18, 36 14 C 42 10, 45 25, 45 40 M 64 44 C 68 32, 70 18, 64 14 C 58 10, 55 25, 55 40 M 50 40 C 36 40, 28 52, 28 65 C 28 77, 38 84, 50 84 C 62 84, 72 77, 72 65 C 72 52, 64 40, 50 40 M 44 58 L 44.5 58 M 56 58 L 56.5 58 M 45 68 C 47 71, 53 71, 55 68",
		rotulo: "Coelho",
	},
	medalha: {
		d: "M 36 20 L 46 44 M 64 20 L 54 44 M 50 44 A 20 20 0 1 1 50 84 A 20 20 0 1 1 50 44 M 50 54 A 10 10 0 1 1 50 74 A 10 10 0 1 1 50 54",
		rotulo: "Lembrancinha",
	},
	anjo: {
		d: "M 38 15 A 12 4 0 1 1 62 15 A 12 4 0 1 1 38 15 M 50 22 A 8 8 0 1 1 50 38 A 8 8 0 1 1 50 22 M 50 38 C 41 38, 35 52, 33 78 C 33 82, 35 84, 39 84 L 61 84 C 65 84, 67 82, 67 78 C 65 52, 59 38, 50 38 M 35 48 C 21 43, 12 54, 18 64 C 22 71, 31 69, 34 62 M 65 48 C 79 43, 88 54, 82 64 C 78 71, 69 69, 66 62",
		rotulo: "Anjo",
	},
	terco: {
		d: "M 50 10 C 34 10, 26 20, 27 32 C 28 42, 36 48, 50 48 C 64 48, 72 42, 73 32 C 74 20, 66 10, 50 10 M 44 53 L 56 53 L 56 64 L 66 64 L 66 74 L 56 74 L 56 86 L 44 86 L 44 74 L 34 74 L 34 64 L 44 64 Z",
		rotulo: "Porta-terço",
	},
	letreiro: {
		d: "M 18 84 L 82 84 M 24 84 L 24 68 M 24 68 C 24 48, 44 48, 44 68 L 44 84 M 24 76 L 44 76 M 56 84 L 56 50 C 56 44, 64 44, 68 50 C 72 56, 76 56, 78 50",
		rotulo: "Letreiro",
	},
	vaso: {
		d: "M 32 32 C 24 50, 26 72, 36 84 L 64 84 C 74 72, 76 50, 68 32 Z M 30 44 C 42 50, 58 50, 70 44 M 28 58 C 42 64, 58 64, 72 58 M 29 71 C 42 77, 58 77, 71 71",
		rotulo: "Vaso",
	},
	copo: {
		d: "M 32 34 L 36 84 L 64 84 L 68 34 Z M 33 48 L 67 48 M 34 62 L 66 62 M 44 34 L 44 18 M 52 34 L 52 14 M 60 34 L 60 22",
		rotulo: "Porta-caneta",
	},
	quadro: {
		d: "M 24 84 L 24 26 C 24 22, 26 20, 30 20 L 70 20 C 74 20, 76 22, 76 26 L 76 84 Z M 32 72 C 38 58, 46 54, 52 62 C 56 68, 62 56, 68 48 M 36 38 A 6 6 0 1 1 36 50 A 6 6 0 1 1 36 38",
		rotulo: "Quadro",
	},
	lua: {
		d: "M 50 22 A 30 30 0 1 1 50 82 A 30 30 0 1 1 50 22 M 40 40 A 6 6 0 1 1 40 52 A 6 6 0 1 1 40 40 M 62 56 A 8 8 0 1 1 62 72 A 8 8 0 1 1 62 56 M 60 36 A 4 4 0 1 1 60 44 A 4 4 0 1 1 60 36",
		rotulo: "Luminária",
	},
	cubo: {
		d: "M 50 16 L 80 32 L 80 66 L 50 84 L 20 66 L 20 32 Z M 50 16 L 50 48 M 50 48 L 80 32 M 50 48 L 20 32 M 50 48 L 50 84",
		rotulo: "Cubo",
	},
	miniatura: {
		d: "M 50 18 A 9 9 0 1 1 50 36 A 9 9 0 1 1 50 18 M 50 36 C 38 36, 32 48, 34 62 L 38 62 L 40 84 L 60 84 L 62 62 L 66 62 C 68 48, 62 36, 50 36 M 34 50 L 26 62 M 66 50 L 74 62",
		rotulo: "Miniatura",
	},
	presepio: {
		d: "M 50 16 L 20 40 L 20 84 L 80 84 L 80 40 Z M 36 84 L 36 60 C 36 50, 64 50, 64 60 L 64 84 M 44 68 A 6 6 0 1 1 56 68 M 50 24 L 50 32",
		rotulo: "Presépio",
	},
	caixa: {
		d: "M 18 36 L 50 20 L 82 36 L 50 52 Z M 18 36 L 18 68 L 50 84 L 82 68 L 82 36 M 50 52 L 50 84",
		rotulo: "Organizador",
	},
	carimbo: {
		d: "M 34 84 L 66 84 M 32 72 L 68 72 L 68 62 L 32 62 Z M 40 62 L 42 36 C 42 28, 58 28, 58 36 L 60 62 M 44 20 L 56 20",
		rotulo: "Carimbo",
	},
	estrela: {
		d: "M 50 16 L 60 42 L 86 44 L 66 60 L 73 84 L 50 70 L 27 84 L 34 60 L 14 44 L 40 42 Z",
		rotulo: "Cortador estrela",
	},
	arvore: {
		d: "M 50 14 L 34 42 L 42 42 L 28 64 L 38 64 L 22 84 L 78 84 L 62 64 L 72 64 L 58 42 L 66 42 Z M 44 84 L 44 90 L 56 90 L 56 84",
		rotulo: "Árvore",
	},
	bola: {
		d: "M 50 28 A 26 26 0 1 1 50 82 A 26 26 0 1 1 50 28 M 42 16 L 42 28 L 58 28 L 58 16 Z M 26 44 C 40 50, 60 50, 74 44 M 26 64 C 40 70, 60 70, 74 64",
		rotulo: "Enfeite",
	},
};

const PECA_PADRAO = PECAS.cubo;

/**
 * A peça no palco: a silhueta de fio, a sombra de contato e, por cima, as
 * linhas de camada bem fracas — a peça parece ter saído da impressora, não
 * de um banco de ícones.
 *
 * A sombra é uma elipse pintada uma vez, nunca um `filter: blur` animado.
 */
export function Peca({ forma, titulo }: { forma: string; titulo?: string }) {
	const peca = PECAS[forma] ?? PECA_PADRAO;
	return (
		<svg viewBox="0 0 100 100" role="img" aria-label={titulo ?? peca.rotulo}>
			<defs>
				<radialGradient id={`sombra-${forma}`} cx="50%" cy="50%" r="50%">
					<stop offset="0%" stopColor="rgb(21 23 28 / 0.26)" />
					<stop offset="100%" stopColor="rgb(21 23 28 / 0)" />
				</radialGradient>
			</defs>
			{/* a sombra cai para a direita: a luz vem de cima e da esquerda */}
			<ellipse cx="54" cy="87" rx="30" ry="6" fill={`url(#sombra-${forma})`} />
			<path d={peca.d} {...TRACO} />
		</svg>
	);
}

/** Ícone de categoria: a mesma peça, menor, sem sombra nem bancada. */
export function IconeCategoria({ forma }: { forma: string }) {
	const peca = PECAS[forma] ?? PECA_PADRAO;
	return (
		<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
			<path d={peca.d} {...TRACO} strokeWidth={2.5} />
		</svg>
	);
}

/** A peça de cada categoria do catálogo — a porta de entrada visual. */
export const FORMA_DA_CATEGORIA: Record<string, string> = {
	chaveiros: "chaveiro",
	lembrancinhas: "medalha",
	letreiros: "letreiro",
	decoracao: "vaso",
	luminarias: "lua",
	brinquedos: "bicho",
	miniaturas: "miniatura",
	religioso: "anjo",
	utilidades: "caixa",
	cozinha: "carimbo",
};

/* ================================================================ herói === */

/**
 * A peça sendo impressa: uma linha só, em vaivém, subindo camada por camada.
 *
 * É literalmente a trajetória que o bico faz para preencher uma camada.
 * Gerada por código porque escrever 15 fileiras à mão é o que torna o arquivo
 * impossível de ajustar depois.
 */
function domoEmVaivem(): string {
	const cx = 100;
	const base = 124;
	const altura = 64;
	const raio = 46;
	const passo = 4.4;

	const partes: string[] = [];
	let paraDireita = true;

	for (let y = base; y >= base - altura; y -= passo) {
		const h = (base - y) / altura;
		const meia = raio * Math.sqrt(Math.max(0, 1 - h * h));
		if (meia < 2) break;
		const inicio = paraDireita ? cx - meia : cx + meia;
		const fim = paraDireita ? cx + meia : cx - meia;
		partes.push(`${partes.length === 0 ? "M" : "L"} ${inicio.toFixed(1)} ${y.toFixed(1)}`);
		partes.push(`L ${fim.toFixed(1)} ${y.toFixed(1)}`);
		paraDireita = !paraDireita;
	}

	return partes.join(" ");
}

const DOMO = domoEmVaivem();

/** O herói: o bico em cima, a mesa embaixo, a peça nascendo entre os dois. */
/**
 * A peca do heroi, encostada EMBAIXO da caixa que a recebe.
 *
 * `preserveAspectRatio="xMidYMax meet"` nao e detalhe: no palco em arco a
 * caixa e 4:5 e o desenho e 4:3, e com o padrao `xMidYMid` a mesa de
 * impressao ficaria boiando no meio do arco, com folga igual em cima e
 * embaixo. Ancorada embaixo, a mesa e a base da forma e a altura livre fica
 * em cima -- que e por onde o filamento desce.
 */
export function ArteHeroi() {
	return (
		<svg
			viewBox="0 0 200 150"
			preserveAspectRatio="xMidYMax meet"
			role="img"
			aria-label="Uma peça sendo impressa"
		>
			<defs>
				<radialGradient id="heroi-sombra" cx="50%" cy="50%" r="50%">
					<stop offset="0%" stopColor="rgb(21 23 28 / 0.22)" />
					<stop offset="100%" stopColor="rgb(21 23 28 / 0)" />
				</radialGradient>
			</defs>

			{/* o filamento chegando: o único trecho azul do desenho */}
			<path d="M 100 0 L 100 12" {...TRACO} stroke="var(--lj-navy)" />

			{/* o bico */}
			<path d="M 86 12 L 114 12 L 114 30 L 106 30 L 103 40 L 97 40 L 94 30 L 86 30 Z" {...TRACO} />

			{/* a sombra da peça na mesa, caindo para a direita */}
			<ellipse cx="106" cy="126" rx="48" ry="5" fill="url(#heroi-sombra)" />

			{/* a mesa de impressão */}
			<path d="M 40 128 L 160 128" {...TRACO} />
			<path d="M 52 128 L 46 136 M 100 128 L 94 136 M 148 128 L 142 136" {...TRACO} opacity={0.4} />

			{/* a peça, em uma linha só */}
			<g className="imprimindo">
				<path d={DOMO} {...TRACO} />
			</g>
		</svg>
	);
}

/* ================================================================== fio === */

/** O elo entre duas seções: o mesmo fio continuando a descer pela página. */
export function FioElo({ className = "" }: { className?: string }) {
	return (
		<svg className={`lj-fio ${className}`} viewBox="0 0 60 56" aria-hidden="true" focusable="false">
			<path d="M 30 0 L 30 14 C 30 24, 12 23, 12 32 C 12 41, 30 40, 30 50 L 30 56" {...TRACO} />
		</svg>
	);
}

/** O desenho da época: o mesmo fio, dobrado em outro formato. */
const FIGURAS: Record<TemaId, { d: string; rotulo: string }> = {
	neutro: {
		d: "M 18 50 A 32 32 0 1 1 82 50 A 24 24 0 1 1 34 50 A 16 16 0 1 1 66 50 A 8 8 0 1 1 50 50",
		rotulo: "Espiral desenhada em uma linha",
	},
	natal: {
		d: "M 50 10 L 30 44 L 40 44 L 24 68 L 38 68 L 18 90 L 82 90 L 62 68 L 76 68 L 60 44 L 70 44 Z",
		rotulo: "Pinheiro desenhado em uma linha",
	},
	professores: {
		d: "M 16 84 L 24 60 L 68 16 L 84 32 L 40 76 Z M 24 60 L 40 76",
		rotulo: "Lápis desenhado em uma linha",
	},
	religioso: {
		d: "M 42 10 L 58 10 L 58 38 L 86 38 L 86 54 L 58 54 L 58 92 L 42 92 L 42 54 L 14 54 L 14 38 L 42 38 Z",
		rotulo: "Cruz desenhada em uma linha",
	},
};

/**
 * A figura da capa. Nasce escondida e se desenha uma vez, quando a capa entra
 * na tela — sem o observador a página continua inteira, porque isto é
 * decoração e decoração nunca pode segurar conteúdo.
 */
export function FioFigura({
	tema,
	visivel,
	className = "",
}: {
	tema: TemaId;
	visivel: boolean;
	className?: string;
}) {
	const figura = FIGURAS[tema];
	return (
		<svg
			className={className}
			viewBox="0 0 100 100"
			role="img"
			aria-label={figura.rotulo}
			style={{ overflow: "visible" }}
		>
			{/* `pathLength` normaliza o comprimento: o traço leva o mesmo tempo
			    em qualquer das quatro figuras, sem medir nada em JS. */}
			<path
				key={tema}
				className="lj-desenho"
				data-visivel={visivel ? "1" : undefined}
				style={{ "--traco": 100 } as React.CSSProperties}
				pathLength={100}
				d={figura.d}
				{...TRACO}
				strokeWidth={2.5}
			/>
		</svg>
	);
}

/**
 * A curva que fecha a capa de seção — a contribuição orgânica da junção.
 * É a mesma linha, só que cheia: nenhuma capa termina num canto vivo.
 */
export function CapaCurva() {
	return (
		<svg
			className="lj-capa-curva"
			viewBox="0 0 400 300"
			preserveAspectRatio="none"
			aria-hidden="true"
			focusable="false"
		>
			<path
				d="M 400 300 L 400 96 C 330 64, 296 150, 214 142 C 132 134, 96 42, 0 86 L 0 300 Z"
				fill="currentColor"
			/>
		</svg>
	);
}

/** Nada encontrado: o carretel vazio, no mesmo traço do resto. */
export function CarretelVazio() {
	return (
		<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
			<circle cx="50" cy="50" r="34" {...TRACO} />
			<circle cx="50" cy="50" r="11" {...TRACO} />
			<path d="M 50 16 L 50 27 M 84 50 L 73 50 M 26 74 L 74 26" {...TRACO} />
		</svg>
	);
}
