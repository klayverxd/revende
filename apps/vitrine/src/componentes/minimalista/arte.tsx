import type { ReactNode } from "react";

/**
 * As peças, desenhadas com o mesmo traço de 2px do fio.
 *
 * Nenhuma foto, nenhum render: cada produto é um desenho de linha contínua,
 * do mesmo jeito que a peça sai da máquina. Como todo traço é
 * `non-scaling-stroke`, o desenho de 52px da gaveta e o de 360px da página de
 * produto têm exatamente a mesma espessura de linha.
 *
 * A cor nunca está no desenho: ele herda `currentColor`. Em repouso é cinza;
 * ao toque vira azul; na página de produto vira a cor do filamento escolhido.
 */

const TRACO = {
	fill: "none",
	stroke: "currentColor",
	strokeWidth: 2,
	strokeLinecap: "round",
	strokeLinejoin: "round",
	vectorEffect: "non-scaling-stroke",
} as const;

/** Estrela de 5 pontas como contorno fechado — nada de linhas cruzadas. */
function estrela(cx: number, cy: number, fora: number, dentro: number): string {
	const pontos: string[] = [];
	for (let i = 0; i < 10; i++) {
		const raio = i % 2 === 0 ? fora : dentro;
		const angulo = (Math.PI / 5) * i - Math.PI / 2;
		const x = cx + raio * Math.cos(angulo);
		const y = cy + raio * Math.sin(angulo);
		pontos.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`);
	}
	return `${pontos.join(" ")} Z`;
}

const DESENHOS: Record<string, ReactNode> = {
	"chaveiro-nome": (
		<>
			<circle cx="28" cy="24" r="9" {...TRACO} />
			<path d="M 28 33 L 28 40" {...TRACO} />
			<rect x="14" y="40" width="72" height="36" rx="9" {...TRACO} />
			<path d="M 28 53 L 64 53 M 28 64 L 50 64" {...TRACO} />
		</>
	),
	"carimbo-logo": (
		<>
			<rect x="38" y="14" width="24" height="20" rx="10" {...TRACO} />
			<path d="M 50 34 L 50 42" {...TRACO} />
			<rect x="20" y="42" width="60" height="24" rx="5" {...TRACO} />
			<path d="M 34 54 L 66 54" {...TRACO} />
			<path d="M 14 76 L 86 76" {...TRACO} />
		</>
	),
	"cortador-estrela": (
		<>
			<path d={estrela(50, 50, 36, 16)} {...TRACO} />
			<path d={estrela(50, 50, 25, 11)} {...TRACO} opacity={0.45} />
		</>
	),
	"letreiro-mesa": (
		<>
			<rect x="12" y="22" width="76" height="42" rx="7" {...TRACO} />
			<path d="M 26 38 L 74 38 M 26 50 L 58 50" {...TRACO} />
			<path d="M 30 64 L 24 80 M 70 64 L 76 80" {...TRACO} />
			<path d="M 14 80 L 86 80" {...TRACO} />
		</>
	),
	"miniatura-casal": (
		<>
			<circle cx="34" cy="32" r="10" {...TRACO} />
			<circle cx="66" cy="32" r="10" {...TRACO} />
			<path d="M 20 80 L 20 58 A 14 14 0 0 1 48 58 L 48 80" {...TRACO} />
			<path d="M 52 80 L 52 58 A 14 14 0 0 1 80 58 L 80 80" {...TRACO} />
			<path d="M 12 84 L 88 84" {...TRACO} />
		</>
	),
	"porta-caneta-geek": (
		<>
			<path d="M 42 42 L 38 14 M 50 42 L 51 10 M 58 42 L 65 18" {...TRACO} />
			<ellipse cx="50" cy="46" rx="21" ry="6" {...TRACO} />
			<path d="M 29 46 L 33 84 L 67 84 L 71 46" {...TRACO} />
			<path d="M 31 64 L 69 64" {...TRACO} opacity={0.45} />
		</>
	),
};

/** Reserva: se um produto novo chegar sem desenho, vira um cubo de teste. */
const PADRAO: ReactNode = (
	<>
		<rect x="24" y="30" width="52" height="46" rx="6" {...TRACO} />
		<path d="M 24 46 L 76 46 M 24 60 L 76 60" {...TRACO} opacity={0.45} />
	</>
);

export function ArteProduto({ id, className = "" }: { id: string; className?: string }) {
	return (
		<svg className={className} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
			{DESENHOS[id] ?? PADRAO}
		</svg>
	);
}
