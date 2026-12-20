/**
 * Playful 3D — as peças.
 *
 * REGRA DA DIREÇÃO: todo objeto tridimensional desta página é uma peça do
 * catálogo (chaveiro, carimbo, cortador, letreiro, miniatura, porta-caneta) ou
 * um pedaço da impressora (mesa, bico, filamento). Nenhuma forma 3D decorativa
 * entra aqui. É o que separa "a impressão em perspectiva" de render genérico.
 *
 * Cada peça é desenhada com a projeção de `iso.ts`, em polígonos chapados:
 * topo claro, face esquerda no tom da cor, face direita escura — luz sempre de
 * cima e da esquerda. As faces verticais levam as linhas de camada da
 * impressão, na inclinação da própria face (+30° e −30°).
 *
 * Desempenho: SVG estático, sem filtro, sem sombra desfocada e sem biblioteca
 * 3D. A sombra do chão é uma elipse com gradiente, pintada uma vez; o
 * movimento fica por conta de `transform` no contêiner, nunca aqui dentro.
 */
import { memo, type CSSProperties, type ReactNode } from "react";
import {
	bloco,
	disco,
	ehEscura,
	estrela,
	placaY,
	placaZ,
	projetar,
	pts,
	DISCO_RX,
	DISCO_RY,
	type Faces,
} from "./iso";

/* ───────────────────────── definições compartilhadas ───────────────────── */

/**
 * Um bloco de `<defs>` para a página inteira: seis padrões e um gradiente,
 * usados por todas as peças. Repetir isso dentro de cada SVG multiplicaria os
 * nós à toa — e as linhas de camada são o motivo de a página ter textura sem
 * carregar nenhuma imagem.
 */
export function DefinicoesPecas() {
	return (
		<svg className="p3-defs" aria-hidden="true" focusable="false">
			<defs>
				{/* Linhas de camada: paralelas à aresta de topo de cada face. */}
				<pattern id="p3-cam-esq" width="4" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
					<rect width="4" height="1.1" fill="#0b1020" fillOpacity="0.17" />
				</pattern>
				<pattern id="p3-cam-dir" width="4" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)">
					<rect width="4" height="1.1" fill="#0b1020" fillOpacity="0.17" />
				</pattern>
				{/* Versões claras, para peça preta ou muito escura. */}
				<pattern id="p3-cam-esq-claro" width="4" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
					<rect width="4" height="1.1" fill="#ffffff" fillOpacity="0.24" />
				</pattern>
				<pattern id="p3-cam-dir-claro" width="4" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)">
					<rect width="4" height="1.1" fill="#ffffff" fillOpacity="0.24" />
				</pattern>
				{/* As duas direções cruzadas desenham a grade da mesa de impressão. */}
				<pattern id="p3-grade-a" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
					<rect width="9" height="0.9" fill="#ffffff" fillOpacity="0.28" />
				</pattern>
				<pattern id="p3-grade-b" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)">
					<rect width="9" height="0.9" fill="#ffffff" fillOpacity="0.28" />
				</pattern>
				<radialGradient id="p3-chao-grad">
					<stop offset="35%" stopColor="#0b1020" stopOpacity="0.2" />
					<stop offset="100%" stopColor="#0b1020" stopOpacity="0" />
				</radialGradient>
			</defs>
		</svg>
	);
}

/* ───────────────────────────── blocos e faces ──────────────────────────── */

function classeCamada(lado: "esq" | "dir", claro: boolean): string {
	return `p3-cam p3-cam-${lado}${claro ? " p3-cam-claro" : ""}`;
}

/** As três faces de um bloco, com as linhas de camada nas verticais. */
function Bloco({ faces, claro, cor }: { faces: Faces; claro: boolean; cor?: string }) {
	return (
		<g className={cor ? "p3-tom" : undefined} style={cor ? ({ "--p3-cor": cor } as CSSProperties) : undefined}>
			<polygon points={faces.esq} className="p3-f p3-f-esq" />
			<polygon points={faces.esq} className={classeCamada("esq", claro)} />
			<polygon points={faces.dir} className="p3-f p3-f-dir" />
			<polygon points={faces.dir} className={classeCamada("dir", claro)} />
			<polygon points={faces.topo} className="p3-f p3-f-topo" />
		</g>
	);
}

/** Marca gravada numa face (letra, sulco): escurece ou clareia o tom. */
function Marca({ points, claro }: { points: string; claro: boolean }) {
	return <polygon points={points} className={`p3-marca${claro ? " p3-marca-claro" : ""}`} />;
}

/* ──────────────────────────────── as peças ─────────────────────────────── */

interface Desenho {
	claro: boolean;
}

/** Chaveiro com nome: placa fina, furo, argola e o nome em relevo. */
function Chaveiro({ claro }: Desenho) {
	const placa = bloco({ l: 58, p: 24, a: 5 });
	const relevo = bloco({ l: 34, p: 13, a: 3, base: 5, cx: 8 });
	return (
		<>
			<Bloco faces={placa} claro={claro} />
			<ellipse className="p3-cavidade" {...disco(4.5, 5.02, -19, 0)} />
			<ellipse className="p3-arame" {...disco(9, 1, -25, 0)} />
			<Bloco faces={relevo} claro={claro} />
			{[-4, 5, 14].map(x => (
				<Marca key={x} points={placaZ(8.02, x, x + 5, -5, 5)} claro={claro} />
			))}
		</>
	);
}

/** Carimbo: base, plaqueta de montagem, cabo cônico e punho. */
function Carimbo({ claro }: Desenho) {
	return (
		<>
			<Bloco faces={bloco({ l: 46, p: 46, a: 8 })} claro={claro} />
			<Bloco faces={bloco({ l: 38, p: 38, a: 3, base: 8 })} claro={claro} />
			<Bloco faces={bloco({ l: 22, p: 22, a: 22, base: 11, lTopo: 16, pTopo: 16 })} claro={claro} />
			<Bloco faces={bloco({ l: 28, p: 28, a: 6, base: 33 })} claro={claro} />
		</>
	);
}

/** Cortador estrela: a parede extrudada e a cavidade por onde a massa passa. */
function Cortador({ claro }: Desenho) {
	const parede = pts(estrela(5, 34, 14, 0));
	const borda = pts(estrela(5, 34, 14, 12));
	const vazio = pts(estrela(5, 27, 10, 12));
	return (
		<>
			<polygon points={parede} className="p3-f p3-f-dir" />
			<polygon points={parede} className={classeCamada("esq", claro)} />
			<polygon points={borda} className="p3-f p3-f-topo" />
			<polygon points={vazio} className="p3-f p3-f-dir" />
		</>
	);
}

/** Letreiro de mesa: base e placa em pé, com a frase em relevo na face. */
function Letreiro({ claro }: Desenho) {
	const letras: Array<[number, number, number]> = [
		[-18, -13, 26],
		[-10, -5, 24],
		[-2, 4, 27],
		[7, 17, 23],
	];
	return (
		<>
			<Bloco faces={bloco({ l: 54, p: 20, a: 5 })} claro={claro} />
			<Bloco faces={bloco({ l: 46, p: 4, a: 30, base: 5 })} claro={claro} />
			{letras.map(([x0, x1, topo]) => (
				<Marca key={x0} points={placaY(2.02, x0, x1, 13, topo)} claro={claro} />
			))}
		</>
	);
}

/** Miniatura do casal: base redonda e duas figuras em bloco, sem rosto. */
function Miniatura({ claro }: Desenho) {
	const figuras = [
		{ cx: -8, cy: 8, altura: 26, cabeca: 7 },
		{ cx: 8, cy: -8, altura: 22, cabeca: 6.4 },
	];
	return (
		<>
			<ellipse className="p3-f p3-f-dir" {...disco(27, 0)} />
			<ellipse className="p3-f p3-f-topo" {...disco(27, 5)} />
			{figuras.map(f => {
				const [hx, hy] = projetar(f.cx, f.cy, 5 + f.altura + f.cabeca * 0.78);
				return (
					<g key={f.cx}>
						<Bloco
							faces={bloco({ l: 16, p: 16, a: f.altura, base: 5, cx: f.cx, cy: f.cy, lTopo: 10, pTopo: 10 })}
							claro={claro}
						/>
						<circle className="p3-f p3-f-esq" cx={hx} cy={hy} r={f.cabeca} />
						<circle className="p3-brilho" cx={hx - f.cabeca * 0.28} cy={hy - f.cabeca * 0.3} r={f.cabeca * 0.58} />
					</g>
				);
			})}
		</>
	);
}

/** Porta-caneta: caixa alta, cavidade aberta e duas canetas dentro. */
function PortaCaneta({ claro }: Desenho) {
	return (
		<>
			<Bloco faces={bloco({ l: 40, p: 40, a: 42 })} claro={claro} />
			<polygon points={placaZ(42, -15, 15, -15, 15)} className="p3-cavidade" />
			<Bloco faces={bloco({ l: 4.5, p: 4.5, a: 28, base: 30, cx: -7, cy: -4 })} claro cor="#767f95" />
			<Bloco faces={bloco({ l: 4.5, p: 4.5, a: 24, base: 30, cx: 6, cy: 5 })} claro={false} cor="#c7cedd" />
		</>
	);
}

/** Último recurso, se chegar um id fora do catálogo: um cubo com camadas. */
function Cubo({ claro }: Desenho) {
	return <Bloco faces={bloco({ l: 36, p: 36, a: 36 })} claro={claro} />;
}

const DESENHOS: Record<string, (props: Desenho) => ReactNode> = {
	"chaveiro-nome": Chaveiro,
	"carimbo-logo": Carimbo,
	"cortador-estrela": Cortador,
	"letreiro-mesa": Letreiro,
	"miniatura-casal": Miniatura,
	"porta-caneta-geek": PortaCaneta,
};

/** Raio da sombra no chão, por peça: acompanha o tamanho da base. */
const PEGADA: Record<string, number> = {
	"chaveiro-nome": 27,
	"carimbo-logo": 26,
	"cortador-estrela": 26,
	"letreiro-mesa": 28,
	"miniatura-casal": 27,
	"porta-caneta-geek": 24,
};

interface PropsPeca {
	/** Id do produto no catálogo. */
	produto: string;
	/** Cor do filamento. Define as três faces e a cor das linhas de camada. */
	cor: string;
	className?: string;
}

/**
 * `memo` de propósito: a peça é o nó mais pesado da página e nada nela muda
 * quando o carrinho muda. Sem isso, cada "adicionar" passaria uma dúzia de
 * SVGs pelo reconciliador à toa.
 */
export const Peca = memo(function Peca({ produto, cor, className = "" }: PropsPeca) {
	const Desenhar = DESENHOS[produto] ?? Cubo;
	const claro = ehEscura(cor);
	const raio = PEGADA[produto] ?? 26;
	return (
		<svg
			viewBox="-64 -72 128 128"
			className={`p3-peca ${className}`}
			style={{ "--p3-cor": cor } as CSSProperties}
			aria-hidden="true"
			focusable="false"
		>
			{/* Sombra no chão: sempre à direita e abaixo, em todas as peças. */}
			<ellipse className="p3-chao" cx={5} cy={4} rx={raio * DISCO_RX * 1.04} ry={raio * DISCO_RY * 1.04} />
			<Desenhar claro={claro} />
		</svg>
	);
});

/* ───────────────────────── pedaços da impressora ───────────────────────── */

/** Mesa de impressão: a grade sai das mesmas linhas de camada, cruzadas. */
export function Mesa() {
	const chapa = bloco({ l: 124, p: 98, a: 9 });
	const suporte = bloco({ l: 104, p: 80, a: 7, base: -7 });
	return (
		<svg viewBox="-108 -74 216 142" className="p3-mesa" aria-hidden="true" focusable="false">
			<g className="p3-tom" style={{ "--p3-cor": "#39415e" } as CSSProperties}>
				<polygon points={suporte.esq} className="p3-f p3-f-esq" />
				<polygon points={suporte.dir} className="p3-f p3-f-dir" />
			</g>
			<g className="p3-tom" style={{ "--p3-cor": "#4c5577" } as CSSProperties}>
				<polygon points={chapa.esq} className="p3-f p3-f-esq" />
				<polygon points={chapa.esq} className="p3-cam p3-cam-esq p3-cam-claro" />
				<polygon points={chapa.dir} className="p3-f p3-f-dir" />
				<polygon points={chapa.dir} className="p3-cam p3-cam-dir p3-cam-claro" />
				<polygon points={chapa.topo} className="p3-f p3-f-topo" />
				<polygon points={chapa.topo} className="p3-grade-a" />
				<polygon points={chapa.topo} className="p3-grade-b" />
			</g>
		</svg>
	);
}

/**
 * Bico e filamento. O filamento é a única linha contínua da página e é ele que
 * veste o tema: trocar de estação é trocar o rolo que está na máquina.
 */
export function Bico() {
	const corpo = bloco({ l: 26, p: 26, a: 20, base: 8 });
	const ponta = bloco({ l: 5, p: 5, a: 8, base: 0, lTopo: 15, pTopo: 15 });
	return (
		<svg viewBox="-60 -96 120 120" className="p3-bico" aria-hidden="true" focusable="false">
			<path className="p3-filamento" d="M54,-92 C30,-86 16,-70 6,-52 C2,-44 1,-38 0,-30" />
			<g className="p3-tom" style={{ "--p3-cor": "#49527a" } as CSSProperties}>
				<polygon points={corpo.esq} className="p3-f p3-f-esq" />
				<polygon points={corpo.esq} className="p3-cam p3-cam-esq p3-cam-claro" />
				<polygon points={corpo.dir} className="p3-f p3-f-dir" />
				<polygon points={corpo.topo} className="p3-f p3-f-topo" />
			</g>
			<g className="p3-tom" style={{ "--p3-cor": "#b8bfd2" } as CSSProperties}>
				<polygon points={ponta.esq} className="p3-f p3-f-esq" />
				<polygon points={ponta.dir} className="p3-f p3-f-dir" />
			</g>
		</svg>
	);
}
