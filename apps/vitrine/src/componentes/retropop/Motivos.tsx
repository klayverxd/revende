"use client";

import { useId, type CSSProperties } from "react";
import type { TemaId } from "@/dados/catalogo";

function idLimpo(bruto: string, prefixo: string) {
	return `${prefixo}${bruto.replace(/[^a-zA-Z0-9]/g, "")}`;
}

/**
 * Nota: `var()` não resolve em atributo de apresentação do SVG (`fill="var(…)"`)
 * nos navegadores — só em CSS. Por isso toda cor de token aqui entra por
 * `style`, e não por atributo.
 */
const preenche = (cor: string) => ({ fill: cor });

/** Faixa de arcos — a borda "de embalagem" que divide as seções. */
export function FaixaArcos({
	cor,
	className,
	altura = 16,
}: {
	cor: string;
	className?: string;
	altura?: number;
}) {
	const padrao = idLimpo(useId(), "rparc");
	const largura = altura * 2;
	return (
		<svg
			className={className}
			width="100%"
			height={altura}
			role="presentation"
			aria-hidden="true"
			style={{ display: "block" }}
		>
			<defs>
				<pattern id={padrao} width={largura} height={altura} patternUnits="userSpaceOnUse">
					<path
						d={`M0 ${altura} A${altura} ${altura} 0 0 0 ${largura} ${altura} Z`}
						style={preenche(cor)}
					/>
				</pattern>
			</defs>
			<rect width="100%" height={altura} fill={`url(#${padrao})`} />
		</svg>
	);
}

/** O bico da impressora, assinatura da marca. */
export function IconeBico({ className }: { className?: string }) {
	return (
		<svg viewBox="0 0 24 24" className={className} role="presentation" aria-hidden="true">
			<path
				d="M5 4h14v7a3 3 0 0 1-3 3h-1.2l-1.3 6h-5l-1.3-6H6a3 3 0 0 1-3-3V6a2 2 0 0 1 2-2Z"
				fill="currentColor"
			/>
		</svg>
	);
}

/** Carretel de filamento — o ícone do carrinho desta direção. */
export function IconeCarretel({ className }: { className?: string }) {
	return (
		<svg viewBox="0 0 24 24" className={className} role="presentation" aria-hidden="true">
			<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
			<circle cx="12" cy="12" r="3.2" fill="currentColor" />
			<path
				d="M12 3v2.4M12 18.6V21M3 12h2.4M18.6 12H21"
				stroke="currentColor"
				strokeWidth="2"
				strokeLinecap="round"
			/>
		</svg>
	);
}

/** O "certo" do toast, desenhado como uma linha de filamento que corre. */
export function IconeCerto({ className }: { className?: string }) {
	return (
		<svg viewBox="0 0 24 24" className={className} role="presentation" aria-hidden="true">
			<path
				className="rp-risca"
				d="M5 12.5 10 17.5 19 7"
				fill="none"
				stroke="currentColor"
				strokeWidth="3"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</svg>
	);
}

/**
 * O motivo decorativo da época: uma peça desenhada com o filamento contínuo,
 * na cor de destaque do tema (herdada por `currentColor`). É o único elemento
 * da capa que muda com a data — tipografia, grade e componentes seguem iguais.
 */
export function MotivoDoTema({
	tema,
	className,
	style,
}: {
	tema: TemaId;
	className?: string;
	style?: CSSProperties;
}) {
	const traco = {
		fill: "none",
		stroke: "currentColor",
		strokeWidth: 6,
		strokeLinecap: "round",
		strokeLinejoin: "round",
	} as const;

	return (
		<svg
			viewBox="0 0 80 80"
			className={className}
			style={style}
			role="presentation"
			aria-hidden="true"
		>
			{tema === "neutro" && (
				<>
					<path d="M14 62a26 26 0 0 1 52 0" {...traco} />
					<path d="M26 62a14 14 0 0 1 28 0" {...traco} />
					<path d="M14 70h52" {...traco} />
				</>
			)}
			{tema === "natal" && (
				<>
					<path d="M40 12 26 38h8L22 60h36L46 38h8Z" {...traco} />
					<path d="M40 60v8" {...traco} />
				</>
			)}
			{tema === "professores" && (
				<>
					<path d="M20 60 50 22l10 8L30 68Z" {...traco} />
					<path d="M20 60l10 8" {...traco} />
				</>
			)}
			{tema === "religioso" && (
				<>
					<path d="M24 66V40a16 16 0 0 1 32 0v26" {...traco} />
					<path d="M16 70h48" {...traco} />
					<path d="M40 30v-12M34 24h12" {...traco} />
				</>
			)}
		</svg>
	);
}

/**
 * O herói: o bico no trilho, o filamento saindo dele e a peça aparecendo
 * camada por camada. O azul da marca desenha a máquina e a peça; os quentes
 * ficam atrás, só decorando — é a regra da direção, aplicada ao desenho.
 */
export function CenaImpressao({
	imprimindo,
	className,
}: {
	imprimindo: boolean;
	className?: string;
}) {
	const padrao = idLimpo(useId(), "rpher");

	return (
		<svg
			viewBox="0 0 300 190"
			className={className}
			role="img"
			aria-label="Uma impressora 3D imprimindo um arco, camada por camada"
		>
			<defs>
				<pattern id={padrao} width="5" height="5" patternUnits="userSpaceOnUse">
					<rect width="5" height="5" style={preenche("var(--color-marca)")} />
					<rect width="5" height="1.2" style={preenche("rgb(255 255 255 / 0.3)")} />
				</pattern>
			</defs>

			{/* Fundo quente: arco e bolinhas, atrás de tudo */}
			<g style={{ opacity: "var(--rp-decor)" }}>
				<path
					d="M34 170a56 56 0 0 1 112 0Z"
					style={{ fill: "var(--rp-mostarda)", opacity: 0.5 }}
				/>
				<circle cx="252" cy="54" r="26" style={{ fill: "var(--rp-terracota)", opacity: 0.45 }} />
				<g style={{ fill: "var(--rp-laranja)", opacity: 0.45 }}>
					<circle cx="232" cy="118" r="4" />
					<circle cx="252" cy="118" r="4" />
					<circle cx="272" cy="118" r="4" />
					<circle cx="232" cy="138" r="4" />
					<circle cx="252" cy="138" r="4" />
					<circle cx="272" cy="138" r="4" />
				</g>
			</g>

			{/* A mesa */}
			<rect x="48" y="166" width="196" height="12" rx="6" fill="rgb(36 26 18 / 0.18)" />

			{/* A peça, aparecendo de baixo para cima */}
			<g className={imprimindo ? "imprimindo" : undefined}>
				<path
					d="M88 166v-42a56 56 0 0 1 112 0v42Z"
					fill={`url(#${padrao})`}
					strokeWidth="2"
					style={{ stroke: "var(--color-marca-escuro)" }}
				/>
				<circle cx="144" cy="120" r="19" style={preenche("var(--rp-creme)")} />
			</g>

			{/* O trilho e o carro */}
			<rect x="12" y="20" width="276" height="8" rx="4" fill="rgb(36 26 18 / 0.25)" />
			<rect x="118" y="12" width="52" height="24" rx="11" style={preenche("var(--color-marca)")} />
			<path d="M136 36h16l-5 13h-6Z" style={preenche("var(--color-marca-escuro)")} />

			{/* O filamento saindo do bico */}
			<path
				d="M144 49c0 12-10 13-8 24"
				fill="none"
				strokeWidth="5"
				strokeLinecap="round"
				style={{ stroke: "var(--color-marca)" }}
			/>
		</svg>
	);
}
