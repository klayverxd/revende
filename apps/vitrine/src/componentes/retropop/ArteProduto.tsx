"use client";

import { useId } from "react";
import { contornoDaPeca, linhaDeCamada } from "./paleta";

/**
 * A "foto" do produto, desenhada em SVG.
 *
 * Nenhuma peça é clip-art: cada uma é a própria peça, preenchida com as linhas
 * de camada da impressão e, quando faz sentido, desenhada como um filamento
 * contínuo (o cortador e o letreiro são literalmente uma linha só).
 *
 * A cor vem do filamento escolhido, e por isso a arte troca de cor junto com o
 * seletor de cor da página de produto.
 */
export function ArteProduto({
	produtoId,
	cor,
	fundo = "var(--rp-tom-1)",
	className,
}: {
	produtoId: string;
	cor: string;
	fundo?: string;
	className?: string;
}) {
	const bruto = useId();
	const padrao = `rpcam${bruto.replace(/[^a-zA-Z0-9]/g, "")}`;
	const tinta = `url(#${padrao})`;
	const contorno = contornoDaPeca(cor);
	const relevo = "rgb(36 26 18 / 0.2)";

	const peca = {
		fill: tinta,
		stroke: contorno,
		strokeWidth: 1.5,
	} as const;

	const filamento = {
		fill: "none",
		stroke: tinta,
		strokeLinecap: "round",
		strokeLinejoin: "round",
	} as const;

	return (
		<svg
			viewBox="0 0 120 120"
			className={className}
			role="presentation"
			aria-hidden="true"
			style={{ transition: "opacity 180ms linear" }}
		>
			<defs>
				{/* As linhas de camada: 1px claro (ou escuro) a cada 4px. */}
				<pattern id={padrao} width="4" height="4" patternUnits="userSpaceOnUse">
					<rect width="4" height="4" fill={cor} />
					<rect width="4" height="1" fill={linhaDeCamada(cor)} />
				</pattern>
			</defs>

			{produtoId === "chaveiro-nome" && (
				<>
					<rect x="16" y="42" width="88" height="40" rx="20" {...peca} />
					{/* O furo do chaveiro mostra o fundo do cartão; `var()` só resolve em CSS. */}
					<circle cx="31" cy="62" r="6.5" strokeWidth="1.5" style={{ fill: fundo, stroke: contorno }} />
					<rect x="48" y="54" width="8" height="17" rx="4" fill={relevo} />
					<rect x="62" y="50" width="8" height="25" rx="4" fill={relevo} />
					<rect x="76" y="57" width="8" height="12" rx="4" fill={relevo} />
				</>
			)}

			{produtoId === "carimbo-logo" && (
				<>
					<rect x="34" y="22" width="52" height="26" rx="13" {...peca} />
					<rect x="52" y="46" width="16" height="22" rx="6" {...peca} />
					<rect x="28" y="64" width="64" height="14" rx="7" {...peca} />
					<rect x="22" y="78" width="76" height="20" rx="8" {...peca} />
					<circle cx="60" cy="88" r="5" fill={relevo} />
				</>
			)}

			{produtoId === "cortador-estrela" && (
				<polygon
					points="60,24 69.4,49.1 96.1,50.3 75.2,66.9 82.3,92.7 60,78 37.7,92.7 44.8,66.9 23.9,50.3 50.6,49.1"
					{...filamento}
					strokeWidth="11"
				/>
			)}

			{produtoId === "letreiro-mesa" && (
				<>
					<path
						d="M26 80 C26 46 52 42 52 70 C52 88 34 86 41 70 C48 54 64 52 71 70 C77 86 93 78 95 54"
						{...filamento}
						strokeWidth="8"
					/>
					<rect x="18" y="88" width="84" height="14" rx="7" {...peca} />
				</>
			)}

			{produtoId === "miniatura-casal" && (
				<>
					<rect x="20" y="98" width="80" height="9" rx="4.5" {...peca} />
					<circle cx="45" cy="36" r="12" {...peca} />
					<path d="M32 98 V70 a13 13 0 0 1 26 0 V98 Z" {...peca} />
					<circle cx="77" cy="42" r="11" {...peca} />
					<path d="M66 98 V76 a11 11 0 0 1 22 0 V98 Z" {...peca} />
					<path d="M58 78 h8" stroke={relevo} strokeWidth="4" strokeLinecap="round" />
				</>
			)}

			{produtoId === "porta-caneta-geek" && (
				<>
					<path d="M48 54 L43 24" stroke={relevo} strokeWidth="6" strokeLinecap="round" />
					<path d="M61 54 L63 18" stroke={relevo} strokeWidth="6" strokeLinecap="round" />
					<path d="M74 54 L81 28" stroke={relevo} strokeWidth="6" strokeLinecap="round" />
					<path
						d="M28 50 H92 L85 94 a10 10 0 0 1 -10 9 H45 a10 10 0 0 1 -10 -9 Z"
						{...peca}
					/>
				</>
			)}
		</svg>
	);
}
