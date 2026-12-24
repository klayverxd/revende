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

/*
 * WhatsApp e Instagram são os desenhos que o usuário mandou (2026-12-07), e
 * não o traço de 2px dos outros ícones. São marcas de terceiros, e marca se
 * reconhece pelo desenho dela: o traço próprio deixava o ícone parecido, não
 * igual. Cheios de `currentColor`, pegam a cor do botão como os outros.
 *
 * A caixa (`viewBox`) é maior que o desenho, com folga dos quatro lados: um
 * ícone cheio ocupando a caixa inteira pesa o dobro de um de traço ao lado.
 * Com a folga, o desenho ocupa 78% da caixa.
 */
export function Whats({ tamanho = 20 }: IconeProps) {
	return (
		<svg width={tamanho} height={tamanho} viewBox="-3.15 -3.25 38.5 38.5" aria-hidden="true" focusable="false">
			<path fill="currentColor" d="M26.576 5.363c-2.69-2.69-6.406-4.354-10.511-4.354-8.209 0-14.865 6.655-14.865 14.865 0 2.732 0.737 5.291 2.022 7.491l-0.038-0.070-2.109 7.702 7.879-2.067c2.051 1.139 4.498 1.809 7.102 1.809h0.006c8.209-0.003 14.862-6.659 14.862-14.868 0-4.103-1.662-7.817-4.349-10.507l0 0zM16.062 28.228h-0.005c-0 0-0.001 0-0.001 0-2.319 0-4.489-0.64-6.342-1.753l0.056 0.031-0.451-0.267-4.675 1.227 1.247-4.559-0.294-0.467c-1.185-1.862-1.889-4.131-1.889-6.565 0-6.822 5.531-12.353 12.353-12.353s12.353 5.531 12.353 12.353c0 6.822-5.53 12.353-12.353 12.353h-0zM22.838 18.977c-0.371-0.186-2.197-1.083-2.537-1.208-0.341-0.124-0.589-0.185-0.837 0.187-0.246 0.371-0.958 1.207-1.175 1.455-0.216 0.249-0.434 0.279-0.805 0.094-1.15-0.466-2.138-1.087-2.997-1.852l0.010 0.009c-0.799-0.74-1.484-1.587-2.037-2.521l-0.028-0.052c-0.216-0.371-0.023-0.572 0.162-0.757 0.167-0.166 0.372-0.434 0.557-0.65 0.146-0.179 0.271-0.384 0.366-0.604l0.006-0.017c0.043-0.087 0.068-0.188 0.068-0.296 0-0.131-0.037-0.253-0.101-0.357l0.002 0.003c-0.094-0.186-0.836-2.014-1.145-2.758-0.302-0.724-0.609-0.625-0.836-0.637-0.216-0.010-0.464-0.012-0.712-0.012-0.395 0.010-0.746 0.188-0.988 0.463l-0.001 0.002c-0.802 0.761-1.3 1.834-1.3 3.023 0 0.026 0 0.053 0.001 0.079l-0-0.004c0.131 1.467 0.681 2.784 1.527 3.857l-0.012-0.015c1.604 2.379 3.742 4.282 6.251 5.564l0.094 0.043c0.548 0.248 1.25 0.513 1.968 0.74l0.149 0.041c0.442 0.14 0.951 0.221 1.479 0.221 0.303 0 0.601-0.027 0.889-0.078l-0.031 0.004c1.069-0.223 1.956-0.868 2.497-1.749l0.009-0.017c0.165-0.366 0.261-0.793 0.261-1.242 0-0.185-0.016-0.366-0.047-0.542l0.003 0.019c-0.092-0.155-0.34-0.247-0.712-0.434z" />
		</svg>
	);
}

export function Insta({ tamanho = 20 }: IconeProps) {
	return (
		<svg width={tamanho} height={tamanho} viewBox="-2.25 -2.25 20.5 20.5" aria-hidden="true" focusable="false">
			<path fill="currentColor" d="M8 0C5.829 0 5.556 0.01 4.703 0.048 3.85 0.088 3.269 0.222 2.76 0.42a3.9 3.9 0 0 0 -1.417 0.923A3.9 3.9 0 0 0 0.42 2.76C0.222 3.268 0.087 3.85 0.048 4.7 0.01 5.555 0 5.827 0 8.001c0 2.172 0.01 2.444 0.048 3.297 0.04 0.852 0.174 1.433 0.372 1.942 0.205 0.526 0.478 0.972 0.923 1.417 0.444 0.445 0.89 0.719 1.416 0.923 0.51 0.198 1.09 0.333 1.942 0.372C5.555 15.99 5.827 16 8 16s2.444 -0.01 3.298 -0.048c0.851 -0.04 1.434 -0.174 1.943 -0.372a3.9 3.9 0 0 0 1.416 -0.923c0.445 -0.445 0.718 -0.891 0.923 -1.417 0.197 -0.509 0.332 -1.09 0.372 -1.942C15.99 10.445 16 10.173 16 8s-0.01 -2.445 -0.048 -3.299c-0.04 -0.851 -0.175 -1.433 -0.372 -1.941a3.9 3.9 0 0 0 -0.923 -1.417A3.9 3.9 0 0 0 13.24 0.42c-0.51 -0.198 -1.092 -0.333 -1.943 -0.372C10.443 0.01 10.172 0 7.998 0zm-0.717 1.442h0.718c2.136 0 2.389 0.007 3.232 0.046 0.78 0.035 1.204 0.166 1.486 0.275 0.373 0.145 0.64 0.319 0.92 0.599s0.453 0.546 0.598 0.92c0.11 0.281 0.24 0.705 0.275 1.485 0.039 0.843 0.047 1.096 0.047 3.231s-0.008 2.389 -0.047 3.232c-0.035 0.78 -0.166 1.203 -0.275 1.485a2.5 2.5 0 0 1 -0.599 0.919c-0.28 0.28 -0.546 0.453 -0.92 0.598 -0.28 0.11 -0.704 0.24 -1.485 0.276 -0.843 0.038 -1.096 0.047 -3.232 0.047s-2.39 -0.009 -3.233 -0.047c-0.78 -0.036 -1.203 -0.166 -1.485 -0.276a2.5 2.5 0 0 1 -0.92 -0.598 2.5 2.5 0 0 1 -0.6 -0.92c-0.109 -0.281 -0.24 -0.705 -0.275 -1.485 -0.038 -0.843 -0.046 -1.096 -0.046 -3.233s0.008 -2.388 0.046 -3.231c0.036 -0.78 0.166 -1.204 0.276 -1.486 0.145 -0.373 0.319 -0.64 0.599 -0.92s0.546 -0.453 0.92 -0.598c0.282 -0.11 0.705 -0.24 1.485 -0.276 0.738 -0.034 1.024 -0.044 2.515 -0.045zm4.988 1.328a0.96 0.96 0 1 0 0 1.92 0.96 0.96 0 0 0 0 -1.92m-4.27 1.122a4.109 4.109 0 1 0 0 8.217 4.109 4.109 0 0 0 0 -8.217m0 1.441a2.667 2.667 0 1 1 0 5.334 2.667 2.667 0 0 1 0 -5.334" />
		</svg>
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

/** A casa — onde o pedido termina. */
export function Casa({ tamanho = 20 }: IconeProps) {
	return (
		<Icone tamanho={tamanho}>
			<path d="M 3.5 11 L 12 4 L 20.5 11" {...TRACO} />
			<path d="M 6 9.5 L 6 20 L 18 20 L 18 9.5" {...TRACO} />
			<path d="M 10 20 L 10 15 L 14 15 L 14 20" {...TRACO} />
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

/* ================================================================ herói === */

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
	confeitaria: {
		d:
			"M 24 56 L 76 56 L 69 90 L 31 90 Z M 37 56 L 40 90 M 50 56 L 50 90 M 63 56 L 60 90 " +
			"M 24 56 C 12 54 14 38 28 40 C 26 28 40 22 50 28 C 60 22 74 28 72 40 C 86 38 88 54 76 56 " +
			"M 50 28 C 46 20 52 12 58 10",
		rotulo: "Cupcake desenhado em uma linha",
	},
	negocios: {
		d:
			"M 16 38 L 84 38 L 84 52 L 16 52 Z M 22 52 L 22 90 L 78 90 L 78 52 M 50 38 L 50 90 " +
			"M 50 38 C 42 22 24 20 28 32 C 30 38 42 38 50 38 C 58 38 70 38 72 32 C 76 20 58 22 50 38",
		rotulo: "Caixa de presente desenhada em uma linha",
	},
	personalizado: {
		d:
			"M 50 88 C 24 70 12 54 14 38 C 16 24 30 16 42 22 C 46 24 49 28 50 32 " +
			"C 51 28 54 24 58 22 C 70 16 84 24 86 38 C 88 54 76 70 50 88 Z",
		rotulo: "Coração desenhado em uma linha",
	},
	sacramentos: {
		d:
			"M 28 34 L 72 34 C 72 52 62 62 50 62 C 38 62 28 52 28 34 Z M 50 62 L 50 80 " +
			"M 34 90 C 36 82 44 80 50 80 C 56 80 64 82 66 90 Z " +
			"M 39 20 A 11 11 0 1 0 61 20 A 11 11 0 1 0 39 20 M 50 14 L 50 26 M 44 20 L 56 20",
		rotulo: "Cálice com a hóstia desenhado em uma linha",
	},
	/*
	 * O fidget spinner: três lóbulos de raio 17 a 27 do centro, ligados por
	 * curvas de raio 10 que entram para dentro (raio do lóbulo + raio da curva
	 * = distância ao centro, e por isso as curvas encostam sem quina), e um
	 * rolamento em cada lóbulo e no meio.
	 */
	antiestresse: {
		d:
			"M 35.3 37.5 A 17 17 0 1 1 64.7 37.5 A 10 10 0 0 0 73.4 52.5 A 17 17 0 1 1 58.7 78 " +
			"A 10 10 0 0 0 41.3 78 A 17 17 0 1 1 26.6 52.5 A 10 10 0 0 0 35.3 37.5 Z " +
			"M 42 56 A 8 8 0 1 0 58 56 A 8 8 0 1 0 42 56 M 42 29 A 8 8 0 1 0 58 29 A 8 8 0 1 0 42 29 " +
			"M 65.4 69.5 A 8 8 0 1 0 81.4 69.5 A 8 8 0 1 0 65.4 69.5 M 18.6 69.5 A 8 8 0 1 0 34.6 69.5 A 8 8 0 1 0 18.6 69.5",
		rotulo: "Fidget spinner desenhado em uma linha",
	},
	/*
	 * O celular de frente, com a fenda do alto-falante, entrando no suporte
	 * de mesa: o aparelho some atrás da base, que abre para baixo. A primeira
	 * versão tinha um berço com haste e se lia como microfone de podcast; o
	 * suporte baixo, que é como a peça sai da impressora, não deixa dúvida.
	 */
	utilidades: {
		d:
			"M 33 63 L 33 15 A 5 5 0 0 1 38 10 L 62 10 A 5 5 0 0 1 67 15 L 67 63 " +
			"M 46 17 L 54 17 " +
			"M 25 63 L 75 63 L 81 86 A 4 4 0 0 1 77 91 L 23 91 A 4 4 0 0 1 19 86 Z",
		rotulo: "Celular no suporte desenhado em uma linha",
	},
};

/** Os traços de um desenho: cada `M` começa um. */
function tracos(d: string): string[] {
	return d
		.split(/(?=M)/)
		.map(s => s.trim())
		.filter(Boolean);
}

/**
 * A figura da capa. Nasce escondida e, quando a capa entra na tela, começa a
 * se desenhar e não para mais (a cobra, no `loja.css`). `pausado` congela o
 * traço onde estiver enquanto a capa está fora da tela — sem o observador a
 * página continua inteira, porque isto é decoração e decoração nunca pode
 * segurar conteúdo.
 */
export function FioFigura({
	tema,
	visivel,
	pausado = false,
	className = "",
}: {
	tema: TemaId;
	visivel: boolean;
	pausado?: boolean;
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
			    em qualquer figura, sem medir nada em JS.

			    SEM `non-scaling-stroke`, ao contrário do resto da folha: com ele
			    o Chrome mede o tracejado em pixels de tela, e no desktop, com a
			    figura a 168px, o "100" do `pathLength` cobria só 60% dela — o
			    pinheiro, a cruz e a espiral paravam no meio (usuário,
			    2026-12-20). O mesmo defeito do fio de `caminho-da-peca`. A
			    espessura de 2,5px na tela vem do CSS, por tamanho da figura.

			    UM `<path>` POR TRAÇO (cada `M` do desenho). O Chrome recomeça o
			    tracejado em cada subcaminho, medido no comprimento do caminho
			    inteiro: no spinner e no cálice, rolamento e hóstia são curtos e
			    cabiam inteiros num traço ou num vão da cobra — piscavam,
			    inteiros, em vez de serem desenhados (usuário, 2026-12-21).
			    Separados, cada traço tem o seu `pathLength` e dá a sua volta,
			    todos no mesmo compasso. */}
			{tracos(figura.d).map((d, i) => (
				<path
					key={`${tema}-${i}`}
					className="lj-desenho"
					data-visivel={visivel ? "1" : undefined}
					data-pausado={pausado ? "" : undefined}
					style={{ "--traco": 100 } as React.CSSProperties}
					pathLength={100}
					d={d}
					fill="none"
					stroke="currentColor"
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
			))}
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
