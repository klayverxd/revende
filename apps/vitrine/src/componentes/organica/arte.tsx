"use client";

import { useId } from "react";
import type { CSSProperties } from "react";
import type { TemaId } from "@/dados/catalogo";

/**
 * Arte da amostra "Formas orgânicas".
 *
 * Nenhuma foto, nenhum ícone de terceiros: tudo aqui é desenhado com os
 * motivos da casa — o bico, o filamento como uma linha contínua e as linhas de
 * camada. O blob só é a moldura; a personalidade vem do que acontece dentro.
 */

/* ----------------------------------------------------------------- cor --- */

function luz(hex: string): number {
	const limpo = hex.replace("#", "");
	const cheio =
		limpo.length === 3
			? limpo
					.split("")
					.map(c => c + c)
					.join("")
			: limpo;
	const canal = (i: number) => parseInt(cheio.slice(i, i + 2), 16) / 255;
	const linear = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
	return 0.2126 * linear(canal(0)) + 0.7152 * linear(canal(2)) + 0.0722 * linear(canal(4));
}

/** Decide se a peça precisa de linha de camada escura ou clara. */
export function ehClara(hex: string): boolean {
	return luz(hex) > 0.42;
}

/** Nome da cor do filamento, para quem navega por leitor de tela. */
export const NOME_CORES: Record<string, string> = {
	"#1e56d6": "Azul",
	"#e7000b": "Vermelho",
	"#16a34a": "Verde",
	"#ffc23d": "Amarelo",
	"#0a0a0a": "Preto",
	"#ffffff": "Branco",
};

export function nomeCor(hex: string): string {
	return NOME_CORES[hex.toLowerCase()] ?? "Cor do filamento";
}

/* ------------------------------------------------------------- camadas --- */

/** As linhas de camada, recortadas pela silhueta da peça. */
function Camadas({ clipe, cor, forca }: { clipe: string; cor: string; forca: number }) {
	const linhas = [];
	for (let y = 3; y < 120; y += 4.5) linhas.push(y);
	return (
		<g clipPath={`url(#${clipe})`} stroke={cor} strokeWidth="1.6" opacity={forca}>
			{linhas.map(y => (
				<line key={y} x1="0" x2="120" y1={y} y2={y} />
			))}
		</g>
	);
}

/* ------------------------------------------------------------- produto --- */

/** Silhuetas: só formas, sem pintura — servem de peça e de recorte. */
function Silhueta({ id }: { id: string }) {
	switch (id) {
		case "carimbo-logo":
			return (
				<>
					<rect x="46" y="20" width="28" height="18" rx="9" />
					<rect x="53" y="34" width="14" height="12" />
					<rect x="32" y="44" width="56" height="26" rx="11" />
					<rect x="26" y="70" width="68" height="13" rx="6" />
				</>
			);
		case "cortador-estrela":
			return (
				<path d="M60 18 L71.5 44 L99 47 L78 65.5 L84 93 L60 79 L36 93 L42 65.5 L21 47 L48.5 44 Z" />
			);
		case "letreiro-mesa":
			return (
				<>
					<rect x="26" y="48" width="15" height="38" rx="7.5" />
					<rect x="52" y="36" width="15" height="50" rx="7.5" />
					<rect x="78" y="56" width="15" height="30" rx="7.5" />
					<rect x="16" y="86" width="88" height="13" rx="6.5" />
				</>
			);
		case "miniatura-casal":
			return (
				<>
					<ellipse cx="60" cy="97" rx="33" ry="6" />
					<path d="M34 94 C34 68 40 56 46 56 C52 56 58 68 58 94 Z" />
					<circle cx="46" cy="44" r="11.5" />
					<path d="M62 94 C62 70 68 59 74 59 C80 59 86 70 86 94 Z" />
					<circle cx="74" cy="47" r="10.5" />
				</>
			);
		case "porta-caneta-geek":
			return (
				<path d="M36 50 L84 50 L80 90 Q79 98 71 98 L49 98 Q41 98 40 90 Z" />
			);
		default:
			// chaveiro-nome
			return <rect x="24" y="44" width="74" height="40" rx="18" />;
	}
}

/** O que fica por cima da peça: o fio que a desenhou e os detalhes. */
function Detalhes({ id, cor, tinta }: { id: string; cor: string; tinta: string }) {
	const fio = {
		fill: "none",
		stroke: cor,
		strokeWidth: 4,
		strokeLinecap: "round" as const,
		strokeLinejoin: "round" as const,
	};
	const risco = {
		fill: "none",
		stroke: tinta,
		strokeWidth: 3.2,
		strokeLinecap: "round" as const,
		opacity: 0.72,
	};

	switch (id) {
		case "carimbo-logo":
			return (
				<>
					<path d="M46 95 q7 -9 14 0 t14 0" {...risco} />
					<circle cx="60" cy="57" r="9" {...risco} />
				</>
			);
		case "cortador-estrela":
			return (
				<g transform="translate(60 58) scale(0.6) translate(-60 -58)">
					<path
						d="M60 18 L71.5 44 L99 47 L78 65.5 L84 93 L60 79 L36 93 L42 65.5 L21 47 L48.5 44 Z"
						{...risco}
					/>
				</g>
			);
		case "letreiro-mesa":
			return <path d="M33 46 q14 -18 27 -11 t26 20" {...fio} />;
		case "miniatura-casal":
			return (
				<>
					<path d="M46 32 q14 -12 28 4" {...fio} />
					<path d="M52 74 q8 6 16 0" {...risco} />
				</>
			);
		case "porta-caneta-geek":
			return (
				<>
					<path d="M52 52 L47 22" stroke={tinta} strokeWidth="5" strokeLinecap="round" />
					<path d="M62 52 L64 16" stroke={cor} strokeWidth="5" strokeLinecap="round" />
					<path d="M72 52 L79 26" stroke={tinta} strokeWidth="5" strokeLinecap="round" opacity="0.6" />
				</>
			);
		default:
			return (
				<>
					<circle cx="38" cy="64" r="6.5" fill="#fbf7f2" />
					<path d="M38 57 C 38 44, 22 44, 22 32 a9 9 0 1 1 18 0" {...fio} />
					<path d="M54 68 q7 -13 14 0 t14 0 t12 0" {...risco} />
				</>
			);
	}
}

/**
 * Peça do catálogo desenhada na cor do filamento escolhido.
 * A cor vem do dado, então o seletor de cor muda a arte de verdade.
 */
export function ArteProduto({ id, cor }: { id: string; cor: string }) {
	const bruto = useId();
	const clipe = `peca-${bruto.replace(/:/g, "")}`;
	const clara = ehClara(cor);
	const tinta = clara ? "#15192b" : "#ffffff";
	// peça clara some no creme se o contorno for tímido
	const contorno = clara ? "rgb(21 25 43 / 0.45)" : "rgb(21 25 43 / 0.25)";

	return (
		<svg viewBox="0 0 120 120" role="img" aria-hidden="true" focusable="false">
			{/* o fio atravessa a moldura: a peça saiu dele */}
			<path
				d="M-6 15 C 16 3, 32 27, 56 16 S 104 6, 126 20"
				fill="none"
				stroke={cor}
				strokeWidth="4.5"
				strokeLinecap="round"
				opacity="0.85"
			/>
			<defs>
				<clipPath id={clipe}>
					<Silhueta id={id} />
				</clipPath>
			</defs>
			<g fill={cor} stroke={contorno} strokeWidth="1.8">
				<Silhueta id={id} />
			</g>
			<Camadas clipe={clipe} cor={tinta} forca={clara ? 0.3 : 0.34} />
			<Detalhes id={id} cor={cor} tinta={tinta} />
		</svg>
	);
}

/* ----------------------------------------------------------------- bico --- */

/** O bico da impressora, de onde sai tudo nesta página. */
export function Bico({ tamanho = 28 }: { tamanho?: number }) {
	return (
		<svg
			width={tamanho}
			height={tamanho}
			viewBox="0 0 40 40"
			aria-hidden="true"
			focusable="false"
		>
			<rect x="7" y="5" width="26" height="15" rx="5" fill="currentColor" />
			<rect x="10" y="9" width="20" height="2.4" rx="1.2" fill="#fbf7f2" opacity="0.55" />
			<rect x="10" y="14" width="20" height="2.4" rx="1.2" fill="#fbf7f2" opacity="0.55" />
			<path d="M13 20 H27 L22 31 H18 Z" fill="currentColor" />
			<path
				d="M20 31 C20 35 20 36 20 38"
				stroke="var(--tema-destaque)"
				strokeWidth="3.5"
				strokeLinecap="round"
				fill="none"
			/>
		</svg>
	);
}

/* ---------------------------------------------------------------- hero --- */

/** O contorno do blob, do alto no sentido horário, sem fechar. */
const CONTORNO_BLOB =
	"C232 42 290 78 292 128 C294 178 248 222 186 228 C124 234 72 212 58 166 C44 120 76 62 128 50 C145 46 158 47 175 46";

const BLOB_GRANDE = `M175 46 ${CONTORNO_BLOB} Z`;

/** O mesmo traço, só que começando na ponta do bico: é um fio só. */
const FIO_DO_BICO = `M175 36 C175 40 175 43 175 46 ${CONTORNO_BLOB}`;

/**
 * Abertura: o bico extruda um fio que contorna o blob inteiro, de uma vez só.
 * O blob grande é sempre o azul da marca; a época do ano entra na peça de
 * dentro e no blob menor — a âncora não muda com o calendário.
 */
export function HeroArte({ desenhando }: { desenhando: boolean }) {
	const bruto = useId().replace(/:/g, "");
	const clipeBlob = `blob-${bruto}`;
	const clipeEstrela = `estrela-${bruto}`;

	return (
		<svg
			viewBox="0 0 320 250"
			className="h-auto w-full"
			role="img"
			aria-label="Um bico de impressora 3D extrudando um fio de filamento que desenha uma peça, camada por camada."
		>
			<defs>
				<clipPath id={clipeBlob}>
					<path d={BLOB_GRANDE} />
				</clipPath>
				<clipPath id={clipeEstrela}>
					{/* o transform vai no próprio path: <g> dentro de clipPath é ignorado */}
					<path
						transform="translate(118 80) scale(0.95)"
						d="M60 18 L71.5 44 L99 47 L78 65.5 L84 93 L60 79 L36 93 L42 65.5 L21 47 L48.5 44 Z"
					/>
				</clipPath>
			</defs>

			{/* blob secundário: a cor da época */}
			<path
				d="M44 168 C62 146 98 152 104 178 C110 204 86 230 60 228 C34 226 26 190 44 168 Z"
				fill="var(--tema-destaque)"
				stroke="var(--tema-capa)"
				strokeWidth="5"
			/>

			{/* blob da marca, com as linhas de camada */}
			<path d={BLOB_GRANDE} fill="var(--color-marca)" />
			<g clipPath={`url(#${clipeBlob})`} stroke="#ffffff" strokeWidth="2" opacity="0.2">
				{Array.from({ length: 38 }, (_, i) => 40 + i * 5).map(y => (
					<line key={y} x1="30" x2="300" y1={y} y2={y} />
				))}
			</g>

			{/* a peça que está sendo impressa dentro do blob */}
			<g transform="translate(118 80) scale(0.95)">
				<path
					d="M60 18 L71.5 44 L99 47 L78 65.5 L84 93 L60 79 L36 93 L42 65.5 L21 47 L48.5 44 Z"
					fill="var(--tema-capa)"
				/>
			</g>
			<g clipPath={`url(#${clipeEstrela})`} stroke="var(--tema-destaque)" strokeWidth="2.4" opacity="0.6">
				{Array.from({ length: 30 }, (_, i) => 80 + i * 4).map(y => (
					<line key={y} x1="100" x2="260" y1={y} y2={y} />
				))}
			</g>
			{/* a primeira camada, que sempre sobra um fio para fora */}
			<g transform="translate(118 80) scale(0.95)">
				<path
					d="M60 18 L71.5 44 L99 47 L78 65.5 L84 93 L60 79 L36 93 L42 65.5 L21 47 L48.5 44 Z"
					fill="none"
					stroke="var(--tema-destaque)"
					strokeWidth="3"
					strokeLinejoin="round"
				/>
			</g>

			{/* o bico */}
			<g fill="#15192b">
				<rect x="152" y="0" width="46" height="23" rx="8" />
				<rect x="158" y="6" width="34" height="3.4" rx="1.7" fill="#fbf7f2" opacity="0.5" />
				<rect x="158" y="13" width="34" height="3.4" rx="1.7" fill="#fbf7f2" opacity="0.5" />
				<path d="M162 23 H188 L180 38 H170 Z" />
			</g>

			{/* o filamento: uma linha só, do bico até fechar a peça */}
			<path
				d={FIO_DO_BICO}
				fill="none"
				stroke="#ffffff"
				strokeWidth="5"
				strokeLinecap="round"
				className={desenhando ? "o-fio" : undefined}
				style={{ "--traco": "820" } as CSSProperties}
			/>

			{/* respingos de filamento */}
			<circle cx="276" cy="196" r="7" fill="var(--tema-destaque)" />
			<circle cx="40" cy="92" r="5" fill="var(--color-marca)" opacity="0.55" />
		</svg>
	);
}

/* -------------------------------------------------------------- motivos --- */

/**
 * O enfeite da época, sempre desenhado com um fio só.
 * Nas datas religiosas o motivo é um arco sóbrio, não um símbolo de devoção:
 * quem compra lembrancinha de batizado quer o nome da criança em evidência.
 */
export function MotivoTema({ tema, tamanho = 44 }: { tema: TemaId; tamanho?: number }) {
	const d =
		tema === "natal"
			? "M24 6 L13 21 H19 L8 36 H40 L29 21 H35 Z M24 36 V43"
			: tema === "professores"
				? "M24 7 L32 39 L7 19 H41 L16 39 Z"
				: tema === "religioso"
					? "M11 43 V23 A13 13 0 0 1 37 23 V43 M24 5 V12"
					: "M24 9 A15 15 0 1 1 13 35 A10 10 0 1 1 32 21 A5 5 0 1 1 24 28";

	return (
		<svg
			width={tamanho}
			height={tamanho}
			viewBox="0 0 48 48"
			aria-hidden="true"
			focusable="false"
		>
			<path
				d={d}
				fill="none"
				stroke="currentColor"
				strokeWidth="3.4"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</svg>
	);
}

/** Um fio por baixo da palavra que importa. */
export function Rabisco({ desenhando }: { desenhando: boolean }) {
	return (
		<svg
			viewBox="0 0 200 14"
			preserveAspectRatio="none"
			className="block h-[10px] w-full"
			aria-hidden="true"
			focusable="false"
		>
			<path
				d="M4 9 C 30 2, 54 13, 80 8 S 130 1, 156 9 S 188 12, 196 5"
				fill="none"
				stroke="var(--tema-destaque)"
				strokeWidth="5"
				strokeLinecap="round"
				className={desenhando ? "o-fio" : undefined}
				style={{ "--traco": "220" } as CSSProperties}
			/>
		</svg>
	);
}

/** Costura de filamento entre as seções. */
export function Costura() {
	return (
		<svg
			className="o-costura"
			viewBox="0 0 400 22"
			preserveAspectRatio="none"
			aria-hidden="true"
			focusable="false"
		>
			<path
				d="M0 11 C 25 0, 50 22, 75 11 S 125 0, 150 11 S 200 22, 225 11 S 275 0, 300 11 S 350 22, 375 11 S 395 6, 400 11"
				fill="none"
				stroke="currentColor"
				strokeWidth="3"
				strokeLinecap="round"
			/>
		</svg>
	);
}
