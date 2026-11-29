"use client";

import type { ReactNode } from "react";

/**
 * As "fotos" da amostra: cada peça é um pedaço de massinha desenhado em SVG,
 * com as linhas de camada visíveis na superfície.
 *
 * Nenhuma foto de banco de imagens, nenhuma marca de terceiros — a peça é a
 * própria assinatura da impressão 3D.
 *
 * Receita de cada peça, sempre na mesma ordem, com `<use>` sobre uma única
 * geometria (quatro passadas baratas, nada de `filter`):
 *   1. a sombra projetada (cópia escura deslocada)
 *   2. a massinha na cor escolhida
 *   3. as linhas de camada (um `<pattern>` de linhas de 1px)
 *   4. o volume (gradiente: luz em cima, sombra embaixo)
 *   5. um contorno fino escuro — é ele que salva a peça branca sobre o palco
 *      pastel, onde só a sombra não daria conta
 */

/** Círculo como `path`, para poder virar furo com `fill-rule: evenodd`. */
function circulo(cx: number, cy: number, r: number): string {
	return `M${cx} ${cy - r}a${r} ${r} 0 1 0 0.01 0Z`;
}

/** Anel: círculo de fora e furo no meio. */
function anel(cx: number, cy: number, fora: number, dentro: number): string {
	return `${circulo(cx, cy, fora)}${circulo(cx, cy, dentro)}`;
}

/** Estrela de cinco pontas, para o cortador. */
function estrela(cx: number, cy: number, fora: number, dentro: number): string {
	const pontos: string[] = [];
	for (let i = 0; i < 10; i++) {
		const raio = i % 2 === 0 ? fora : dentro;
		const angulo = (Math.PI / 5) * i - Math.PI / 2;
		pontos.push(
			`${(cx + raio * Math.cos(angulo)).toFixed(2)},${(cy + raio * Math.sin(angulo)).toFixed(2)}`,
		);
	}
	return `M${pontos.join("L")}Z`;
}

interface Peca {
	/** Desenhado atrás da massinha, com cor própria (canetas, por exemplo). */
	fundo?: ReactNode;
	/** A geometria que recebe as cinco passadas. */
	forma: ReactNode;
	/** Detalhe em relevo: sai claro, com sombra própria, em qualquer cor de peça. */
	relevo?: ReactNode;
}

const PECAS: Record<string, Peca> = {
	"chaveiro-nome": {
		forma: (
			<>
				<path d={anel(24, 44, 12, 6)} fillRule="evenodd" />
				<rect x="32" y="26" width="78" height="58" rx="19" />
			</>
		),
		relevo: (
			<>
				<rect x="43" y="44" width="12" height="22" rx="5" />
				<rect x="59" y="44" width="9" height="22" rx="4.5" />
				<rect x="72" y="44" width="15" height="22" rx="5" />
				<rect x="91" y="44" width="9" height="22" rx="4.5" />
			</>
		),
	},
	"carimbo-logo": {
		forma: (
			<>
				<rect x="44" y="14" width="32" height="30" rx="15" />
				<rect x="52" y="40" width="16" height="16" rx="6" />
				<rect x="24" y="52" width="72" height="36" rx="13" />
			</>
		),
		relevo: (
			<>
				<path d={anel(60, 70, 12, 5.5)} fillRule="evenodd" />
				<path d={circulo(60, 70, 2.5)} />
			</>
		),
	},
	"cortador-estrela": {
		forma: (
			<path
				d={`${estrela(60, 58, 47, 19)}${estrela(60, 58, 36, 14.5)}`}
				fillRule="evenodd"
			/>
		),
		relevo: (
			<path
				d={`${estrela(60, 58, 44, 17.8)}${estrela(60, 58, 40.5, 16.4)}`}
				fillRule="evenodd"
			/>
		),
	},
	"letreiro-mesa": {
		forma: (
			<>
				<rect x="26" y="32" width="18" height="54" rx="6" />
				<rect x="50" y="24" width="18" height="62" rx="6" />
				<rect x="74" y="38" width="18" height="48" rx="6" />
				<rect x="14" y="84" width="92" height="16" rx="8" />
			</>
		),
		relevo: (
			<>
				<rect x="30" y="38" width="10" height="6" rx="3" />
				<rect x="54" y="30" width="10" height="6" rx="3" />
				<rect x="78" y="44" width="10" height="6" rx="3" />
			</>
		),
	},
	"miniatura-casal": {
		forma: (
			<>
				<ellipse cx="60" cy="100" rx="40" ry="9" />
				<rect x="28" y="48" width="28" height="48" rx="14" />
				<path d={circulo(42, 34, 14)} />
				<rect x="64" y="54" width="28" height="42" rx="14" />
				<path d={circulo(78, 40, 13)} />
			</>
		),
		relevo: (
			<>
				<path d={circulo(60, 76, 7)} />
				<rect x="33" y="58" width="18" height="5" rx="2.5" />
				<rect x="69" y="64" width="18" height="5" rx="2.5" />
			</>
		),
	},
	"porta-caneta-geek": {
		fundo: (
			<>
				<rect
					x="44"
					y="12"
					width="8"
					height="44"
					rx="4"
					fill="#171a35"
					transform="rotate(-11 48 34)"
				/>
				<rect x="57" y="6" width="8" height="50" rx="4" fill="#1e56d6" />
				<rect
					x="70"
					y="14"
					width="8"
					height="42"
					rx="4"
					fill="#b3123a"
					transform="rotate(9 74 35)"
				/>
			</>
		),
		forma: (
			<>
				<ellipse cx="60" cy="48" rx="28" ry="9" />
				<rect x="32" y="48" width="56" height="50" rx="15" />
			</>
		),
		relevo: (
			<>
				<rect x="42" y="68" width="36" height="6" rx="3" />
				<rect x="42" y="80" width="22" height="6" rx="3" />
			</>
		),
	},
};

/** Palco de cada peça: a massinha de fundo muda, a peça continua a mesma. */
const PALCOS: Record<string, string> = {
	"chaveiro-nome": "var(--massa-ceu)",
	"carimbo-logo": "var(--massa-manteiga)",
	"cortador-estrela": "var(--massa-rosa)",
	"letreiro-mesa": "var(--massa-lavanda)",
	"miniatura-casal": "var(--massa-pessego)",
	"porta-caneta-geek": "var(--massa-menta)",
};

export function palcoDoProduto(produtoId: string): string {
	return PALCOS[produtoId] ?? "var(--massa-ceu)";
}

interface PecaProps {
	produtoId: string;
	cor: string;
	className?: string;
	/** Com rótulo a peça é conteúdo; sem rótulo é enfeite ao lado do nome. */
	rotulo?: string;
}

export function PecaDeBarro({ produtoId, cor, className, rotulo }: PecaProps) {
	const peca = PECAS[produtoId] ?? PECAS["chaveiro-nome"];
	// Id estável (nada de aleatório): o SSR e o cliente desenham igual.
	const chave = `clay-${produtoId}-${cor.replace("#", "")}`;
	const idForma = `${chave}-f`;
	const idRelevo = `${chave}-r`;
	const idCamadas = `${chave}-c`;
	const idVolume = `${chave}-v`;

	return (
		<svg
			viewBox="0 0 120 120"
			className={className}
			role={rotulo ? "img" : undefined}
			aria-label={rotulo}
			aria-hidden={rotulo ? undefined : true}
			focusable="false"
		>
			<defs>
				<g id={idForma}>{peca.forma}</g>
				{peca.relevo ? <g id={idRelevo}>{peca.relevo}</g> : null}
				{/*
				 * Cada camada é um vale escuro com uma crista clara logo acima.
				 * Com uma linha escura só, a assinatura sumia na peça preta e
				 * quase não aparecia na azul; com o par, ela lê em qualquer cor.
				 */}
				<pattern id={idCamadas} width="4" height="4" patternUnits="userSpaceOnUse">
					<line
						x1="0"
						y1="3.5"
						x2="4"
						y2="3.5"
						stroke="#171a35"
						strokeOpacity="0.26"
						strokeWidth="1"
					/>
					<line
						x1="0"
						y1="0.5"
						x2="4"
						y2="0.5"
						stroke="#ffffff"
						strokeOpacity="0.3"
						strokeWidth="1"
					/>
				</pattern>
				<linearGradient id={idVolume} x1="0" y1="0" x2="0.25" y2="1">
					<stop offset="0" stopColor="#ffffff" stopOpacity="0.6" />
					<stop offset="0.45" stopColor="#ffffff" stopOpacity="0.04" />
					<stop offset="0.72" stopColor="#171a35" stopOpacity="0.06" />
					<stop offset="1" stopColor="#171a35" stopOpacity="0.26" />
				</linearGradient>
			</defs>

			{peca.fundo}

			<use href={`#${idForma}`} fill="#171a35" fillOpacity="0.16" transform="translate(3.5,5)" />
			<use href={`#${idForma}`} fill={cor} style={{ transition: "fill 220ms ease" }} />
			<use href={`#${idForma}`} fill={`url(#${idCamadas})`} />
			<use href={`#${idForma}`} fill={`url(#${idVolume})`} />

			{peca.relevo ? (
				<>
					<use
						href={`#${idRelevo}`}
						fill="#171a35"
						fillOpacity="0.28"
						transform="translate(0,2.4)"
					/>
					<use href={`#${idRelevo}`} fill="#ffffff" fillOpacity="0.66" />
				</>
			) : null}

			{/* O contorno é o que mantém a peça branca visível sobre o palco pastel. */}
			<use
				href={`#${idForma}`}
				fill="none"
				stroke="#171a35"
				strokeOpacity="0.3"
				strokeWidth="1.4"
			/>
		</svg>
	);
}

/**
 * A cena do topo: o filamento como linha contínua, o bico e a peça subindo.
 * Envolvida por um elemento com a classe global `.imprimindo`, ela aparece
 * camada por camada, de baixo para cima, uma única vez.
 */
export function CenaDoBico({ className }: { className?: string }) {
	return (
		<svg
			viewBox="0 0 240 150"
			className={className}
			role="img"
			aria-label="O filamento entra no bico da impressora e a peça sobe camada por camada"
			focusable="false"
		>
			<defs>
				<pattern id="clay-cena-cam" width="4" height="4" patternUnits="userSpaceOnUse">
					<line
						x1="0"
						y1="3.5"
						x2="4"
						y2="3.5"
						stroke="#171a35"
						strokeOpacity="0.26"
						strokeWidth="1"
					/>
					<line
						x1="0"
						y1="0.5"
						x2="4"
						y2="0.5"
						stroke="#ffffff"
						strokeOpacity="0.3"
						strokeWidth="1"
					/>
				</pattern>
				<linearGradient id="clay-cena-vol" x1="0" y1="0" x2="0.2" y2="1">
					<stop offset="0" stopColor="#ffffff" stopOpacity="0.62" />
					<stop offset="0.5" stopColor="#ffffff" stopOpacity="0.04" />
					<stop offset="1" stopColor="#171a35" stopOpacity="0.24" />
				</linearGradient>
				{/* A peça: seis camadas empilhadas, que é como ela nasce mesmo. */}
				<g id="clay-cena-peca">
					<rect x="114" y="112" width="92" height="14" rx="7" />
					<rect x="120" y="98" width="80" height="13" rx="6.5" />
					<rect x="126" y="85" width="68" height="12" rx="6" />
					<rect x="134" y="73" width="52" height="11" rx="5.5" />
					<rect x="142" y="62" width="36" height="10" rx="5" />
					<rect x="149" y="53" width="22" height="8" rx="4" />
				</g>
				<g id="clay-cena-carretel">
					<path d={anel(38, 102, 30, 10)} fillRule="evenodd" />
				</g>
			</defs>

			{/* O carretel, de onde o filamento sai. */}
			<use
				href="#clay-cena-carretel"
				fill="#171a35"
				fillOpacity="0.16"
				transform="translate(3,4)"
			/>
			<use href="#clay-cena-carretel" fill="var(--tema-destaque)" />
			<use href="#clay-cena-carretel" fill="url(#clay-cena-cam)" />
			<use
				href="#clay-cena-carretel"
				fill="none"
				stroke="#171a35"
				strokeOpacity="0.3"
				strokeWidth="1.4"
			/>
			<path d={circulo(38, 102, 11)} fill="#3b4068" />
			<path d={circulo(38, 102, 4)} fill="#f1edf8" />

			{/* O filamento: uma linha contínua do carretel até o bico. */}
			<path
				d="M38 72 C 40 38, 74 62, 100 36 C 122 14, 134 6, 160 8"
				fill="none"
				stroke="var(--tema-destaque)"
				strokeWidth="6"
				strokeLinecap="round"
			/>

			{/* O bico, bem em cima da camada que está saindo. */}
			<rect x="143" y="4" width="34" height="30" rx="9" fill="#3b4068" />
			<path d="M151 34 h18 l-6 15 h-6 z" fill="#3b4068" />
			<rect x="150" y="11" width="20" height="5" rx="2.5" fill="#ffffff" fillOpacity="0.4" />

			{/* A peça, em camadas. */}
			<use
				href="#clay-cena-peca"
				fill="#171a35"
				fillOpacity="0.16"
				transform="translate(4,5)"
			/>
			<use href="#clay-cena-peca" fill="var(--massa-tema)" />
			<use href="#clay-cena-peca" fill="url(#clay-cena-cam)" />
			<use href="#clay-cena-peca" fill="url(#clay-cena-vol)" />
			<use
				href="#clay-cena-peca"
				fill="none"
				stroke="#171a35"
				strokeOpacity="0.28"
				strokeWidth="1.4"
			/>
		</svg>
	);
}

/**
 * Enfeite de capa: bolotas de massinha com linhas de camada, sem significado
 * próprio — some para quem usa leitor de tela.
 */
export function BolotasDeMassa({ chave, className }: { chave: string; className?: string }) {
	const idCam = `clay-bolota-cam-${chave}`;
	const idBolotas = `clay-bolotas-${chave}`;
	return (
		<svg viewBox="0 0 180 90" className={className} aria-hidden="true" focusable="false">
			<defs>
				<pattern id={idCam} width="4" height="4" patternUnits="userSpaceOnUse">
					<line
						x1="0"
						y1="3.5"
						x2="4"
						y2="3.5"
						stroke="#171a35"
						strokeOpacity="0.14"
						strokeWidth="1"
					/>
				</pattern>
				<g id={idBolotas}>
					<path d={circulo(36, 54, 28)} />
					<path d={circulo(92, 38, 20)} />
					<path d={circulo(140, 58, 24)} />
				</g>
			</defs>
			<use
				href={`#${idBolotas}`}
				fill="#171a35"
				fillOpacity="0.12"
				transform="translate(3,4)"
			/>
			<use href={`#${idBolotas}`} fill="var(--massa-tema)" />
			<use href={`#${idBolotas}`} fill={`url(#${idCam})`} />
			<use
				href={`#${idBolotas}`}
				fill="none"
				stroke="#171a35"
				strokeOpacity="0.22"
				strokeWidth="1.3"
			/>
		</svg>
	);
}
