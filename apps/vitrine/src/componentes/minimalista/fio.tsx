import type { TemaId } from "@/dados/catalogo";

/**
 * O fio — a assinatura desta direção.
 *
 * Tudo aqui é a mesma linha de 2px: o filamento que sai do bico, a peça que
 * nasce camada por camada no herói, o nó que costura uma seção na outra e o
 * desenho da época do ano. Por isso todo traço usa `non-scaling-stroke`: a
 * linha tem 2px em 360px e 2px em 1440px, e nunca engorda.
 */

const TRACO = {
	fill: "none",
	stroke: "currentColor",
	strokeWidth: 2,
	strokeLinecap: "round",
	strokeLinejoin: "round",
	vectorEffect: "non-scaling-stroke",
} as const;

/**
 * A peça sendo impressa: uma linha só, em vaivém, subindo camada por camada.
 *
 * É literalmente como a máquina trabalha — a mesma trajetória que o bico faz
 * para preencher uma camada. Gerado por código porque desenhar 15 fileiras à
 * mão é como o arquivo fica impossível de ajustar depois.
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

/**
 * Herói: o bico parado em cima, a mesa embaixo e a peça aparecendo entre os
 * dois. O gesto divertido da tela é este e só este — a peça se imprime uma
 * vez, de baixo para cima, com a classe `.imprimindo` do globals.
 */
export function ArteHeroi() {
	return (
		<svg viewBox="0 0 200 150" role="img" aria-label="Uma peça sendo impressa camada por camada">
			{/* o filamento chegando: o único trecho azul do desenho */}
			<path d="M 100 0 L 100 12" {...TRACO} stroke="var(--mi-acao)" />

			{/* o bico */}
			<path d="M 86 12 L 114 12 L 114 30 L 106 30 L 103 40 L 97 40 L 94 30 L 86 30 Z" {...TRACO} />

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

/**
 * O nó entre duas seções: o mesmo fio continuando a descer pela página.
 *
 * Tamanho fixo (sem esticar com a tela) para o nó não virar uma barriga larga
 * no desktop. Dentro da seção sazonal ele troca de cor — é a prova de que a
 * época é pele, não identidade.
 */
export function FioElo({ className = "" }: { className?: string }) {
	return (
		<svg
			className={`mi-fio ${className}`}
			viewBox="0 0 60 56"
			aria-hidden="true"
			focusable="false"
		>
			<path
				d="M 30 0 L 30 14 C 30 24, 12 23, 12 32 C 12 41, 30 40, 30 50 L 30 56"
				{...TRACO}
			/>
		</svg>
	);
}

/** O desenho da época: o mesmo fio, dobrado em outro formato. */
const FIGURAS: Record<TemaId, { d: string; rotulo: string }> = {
	neutro: {
		// o filamento enrolado no carretel
		d: "M 18 50 A 32 32 0 1 1 82 50 A 24 24 0 1 1 34 50 A 16 16 0 1 1 66 50 A 8 8 0 1 1 50 50",
		rotulo: "Filamento enrolado",
	},
	natal: {
		d: "M 50 10 L 30 44 L 40 44 L 24 68 L 38 68 L 18 90 L 82 90 L 62 68 L 76 68 L 60 44 L 70 44 Z",
		rotulo: "Pinheiro desenhado em uma linha",
	},
	professores: {
		// lápis: corpo, ponta e o corte da madeira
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
 * na tela — `visivel` vem do observador, e sem ele a página continua inteira
 * porque isto é decoração.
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
			{/* `pathLength` normaliza o comprimento: o traço leva o mesmo tempo para
			    ser desenhado em qualquer das quatro figuras, sem medir nada em JS. */}
			<path
				key={tema}
				className="mi-desenho"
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

/** O carretel, usado como ícone do carrinho. Mesma linha, mesma espessura. */
export function IconeCarretel({ tamanho = 22 }: { tamanho?: number }) {
	return (
		<svg
			width={tamanho}
			height={tamanho}
			viewBox="0 0 24 24"
			aria-hidden="true"
			focusable="false"
		>
			<circle cx="12" cy="12" r="9" {...TRACO} />
			<circle cx="12" cy="12" r="3" {...TRACO} />
			<path d="M 12 3 L 12 6 M 21 12 L 18 12" {...TRACO} />
		</svg>
	);
}

/** Seta da chamada: o fio terminando em ponta. */
export function Seta({ tamanho = 18 }: { tamanho?: number }) {
	return (
		<svg
			width={tamanho}
			height={tamanho}
			viewBox="0 0 24 24"
			aria-hidden="true"
			focusable="false"
		>
			<path d="M 4 12 L 19 12 M 13 6 L 19 12 L 13 18" {...TRACO} />
		</svg>
	);
}

/** Mais e menos, para o botão de adicionar e o controle de quantidade. */
export function Mais({ tamanho = 20 }: { tamanho?: number }) {
	return (
		<svg
			width={tamanho}
			height={tamanho}
			viewBox="0 0 24 24"
			aria-hidden="true"
			focusable="false"
		>
			<path d="M 12 5 L 12 19 M 5 12 L 19 12" {...TRACO} />
		</svg>
	);
}

export function Menos({ tamanho = 20 }: { tamanho?: number }) {
	return (
		<svg
			width={tamanho}
			height={tamanho}
			viewBox="0 0 24 24"
			aria-hidden="true"
			focusable="false"
		>
			<path d="M 5 12 L 19 12" {...TRACO} />
		</svg>
	);
}

export function Fechar({ tamanho = 20 }: { tamanho?: number }) {
	return (
		<svg
			width={tamanho}
			height={tamanho}
			viewBox="0 0 24 24"
			aria-hidden="true"
			focusable="false"
		>
			<path d="M 6 6 L 18 18 M 18 6 L 6 18" {...TRACO} />
		</svg>
	);
}

export function Certo({ tamanho = 18 }: { tamanho?: number }) {
	return (
		<svg
			width={tamanho}
			height={tamanho}
			viewBox="0 0 24 24"
			aria-hidden="true"
			focusable="false"
		>
			<path d="M 5 13 L 10 18 L 19 6" {...TRACO} />
		</svg>
	);
}
