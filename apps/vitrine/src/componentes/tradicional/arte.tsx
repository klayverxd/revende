"use client";

import { useId, type ReactNode } from "react";
import type { TemaId } from "@/dados/catalogo";

/**
 * Desenhos da direção tradicional.
 *
 * Tudo aqui é vetor desenhado à mão, sem foto e sem clip-art: a peça aparece
 * como ilustração de catálogo antigo — contorno fino, volume chapado — com as
 * linhas de camada por cima. É a assinatura da impressão 3D aplicada do jeito
 * mais sóbrio possível, que é o que a direção pede.
 *
 * As formas são funções e não constantes porque cada peça é desenhada três
 * vezes: uma para o filamento (a cor), uma para as camadas e uma para o
 * contorno. É assim que um filamento branco continua visível num cartão branco.
 */

/** `useId` devolve caracteres que não servem como âncora de `url(#…)`. */
function chave(bruto: string): string {
	return bruto.replace(/[^a-zA-Z0-9]/g, "");
}

/* ---------------------------------------------------------------- marca */

/** O bico extrusor — o sinete da casa, usado no letreiro e nas réguas. */
export function Bico({ tamanho = 24 }: { tamanho?: number }) {
	return (
		<svg
			width={tamanho}
			height={tamanho}
			viewBox="0 0 24 24"
			fill="currentColor"
			aria-hidden="true"
			focusable="false"
		>
			<path d="M6 3h12l-1.7 7.6a2 2 0 0 1-.6 1.1L13 14.2V16h-2v-1.8l-2.7-2.5a2 2 0 0 1-.6-1.1L6 3Z" />
			<circle cx="12" cy="19.6" r="1.8" />
		</svg>
	);
}

/**
 * A régua ornamental da loja tradicional — só que o ornamento são as linhas
 * de camada. É o ponto da direção: o enfeite clássico e a impressão 3D são a
 * mesma coisa, não dois assuntos colados.
 */
export function ReguaCamadas({ motivo }: { motivo?: ReactNode }) {
	const listras = {
		backgroundImage:
			"repeating-linear-gradient(to bottom, var(--t-linha-forte) 0 1px, transparent 1px 4px)",
	};
	return (
		<div className="flex items-center gap-3" aria-hidden="true">
			<span className="h-[9px] flex-1" style={listras} />
			<span style={{ color: "var(--tema-destaque, #1e56d6)" }}>{motivo ?? <Bico tamanho={18} />}</span>
			<span className="h-[9px] flex-1" style={listras} />
		</div>
	);
}

/* ---------------------------------------------------------------- temas */

/**
 * O motivo da época, desenhado como um fio de filamento contínuo: traço de
 * espessura única, ponta arredondada, sem preenchimento. Muda a cor e o
 * desenho; não muda o tamanho nem o lugar.
 */
export function MotivoTema({ tema, tamanho = 24 }: { tema: TemaId; tamanho?: number }) {
	const traco = {
		fill: "none",
		stroke: "currentColor",
		strokeWidth: 1.7,
		strokeLinecap: "round" as const,
		strokeLinejoin: "round" as const,
	};
	return (
		<svg
			width={tamanho}
			height={tamanho}
			viewBox="0 0 24 24"
			aria-hidden="true"
			focusable="false"
			{...traco}
		>
			{tema === "neutro" && (
				<>
					<path d="M4 8c4-4 12-4 16 0" />
					<path d="M4 13c4-4 12-4 16 0" />
					<path d="M4 18c4-4 12-4 16 0" />
				</>
			)}
			{tema === "natal" && (
				<>
					<path d="M12 3 6.5 11H9l-4 6h14l-4-6h2.5L12 3Z" />
					<path d="M12 17v4" />
				</>
			)}
			{tema === "professores" && (
				<>
					<path d="M12 7c-2.2-1.7-5-2.3-8-1.9v12c3-.4 5.8.2 8 1.9 2.2-1.7 5-2.3 8-1.9v-12c-3-.4-5.8.2-8 1.9Z" />
					<path d="M12 7v11" />
				</>
			)}
			{tema === "religioso" && (
				<>
					<path d="M12 3v18" />
					<path d="M6.5 9h11" />
				</>
			)}
		</svg>
	);
}

/* --------------------------------------------------------------- selos */

const TRACO_SELO = {
	fill: "none",
	stroke: "currentColor",
	strokeWidth: 1.6,
	strokeLinecap: "round" as const,
	strokeLinejoin: "round" as const,
};

export function IconePrazo({ tamanho = 24 }: { tamanho?: number }) {
	return (
		<svg width={tamanho} height={tamanho} viewBox="0 0 24 24" aria-hidden="true" {...TRACO_SELO}>
			<circle cx="12" cy="12" r="8.5" />
			<path d="M12 7.5V12l3 2" />
		</svg>
	);
}

export function IconeMao({ tamanho = 24 }: { tamanho?: number }) {
	return (
		<svg width={tamanho} height={tamanho} viewBox="0 0 24 24" aria-hidden="true" {...TRACO_SELO}>
			<circle cx="10.5" cy="10.5" r="6.5" />
			<path d="M15.2 15.2 20 20" />
			<path d="M7.5 9.5h6M7.5 12h6" />
		</svg>
	);
}

export function IconeCaixa({ tamanho = 24 }: { tamanho?: number }) {
	return (
		<svg width={tamanho} height={tamanho} viewBox="0 0 24 24" aria-hidden="true" {...TRACO_SELO}>
			<path d="M3.5 7.5 12 3.5l8.5 4v9L12 20.5l-8.5-4v-9Z" />
			<path d="M3.5 7.5 12 11.5l8.5-4" />
			<path d="M12 11.5v9" />
		</svg>
	);
}

/* ------------------------------------------------------------- produtos */

/** A carretilha de filamento que serve de amostra de cor. */
export function Carretel({ cor, tamanho = 30 }: { cor: string; tamanho?: number }) {
	const id = chave(useId());
	return (
		<svg width={tamanho} height={tamanho} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
			<defs>
				<pattern id={`c${id}`} width="3" height="3" patternUnits="userSpaceOnUse">
					<rect width="3" height="1" fill="rgb(0 0 0 / 0.16)" />
				</pattern>
			</defs>
			<circle cx="16" cy="16" r="15" fill={cor} style={{ transition: "fill 200ms ease" }} />
			<circle cx="16" cy="16" r="15" fill={`url(#c${id})`} />
			<circle cx="16" cy="16" r="4.4" fill="#ffffff" />
			<g fill="none" stroke="#0f1f3d" strokeOpacity="0.3">
				<circle cx="16" cy="16" r="15" />
				<circle cx="16" cy="16" r="4.4" />
			</g>
		</svg>
	);
}

/**
 * As formas de cada peça, só com preenchimento: o contorno e as camadas são
 * aplicados por fora, sobre a mesma geometria.
 */
function formaDe(id: string): ReactNode {
	switch (id) {
		case "chaveiro-nome":
			return <rect x="16" y="38" width="88" height="46" rx="11" />;
		case "carimbo-logo":
			return (
				<>
					<rect x="46" y="20" width="28" height="26" rx="12" />
					<rect x="52" y="42" width="16" height="14" />
					<rect x="30" y="54" width="60" height="16" rx="3" />
					<rect x="34" y="70" width="52" height="14" rx="2" />
				</>
			);
		case "cortador-estrela":
			return (
				<path
					fillRule="evenodd"
					d="M60 20 69.4 45.1 96.1 46.3 75.2 62.9 82.3 88.7 60 74 37.7 88.7 44.8 62.9 23.9 46.3 50.6 45.1Z
					   M60 34.4 65.8 50 82.4 50.7 69.4 61.1 73.9 77.1 60 67.9 46.1 77.1 50.6 61.1 37.6 50.7 54.2 50Z"
				/>
			);
		case "letreiro-mesa":
			return (
				<>
					<rect x="18" y="82" width="84" height="12" rx="3" />
					<rect x="30" y="44" width="9" height="38" rx="2" />
					<path d="M46 44h9v30h15v8H46V44Z" />
					<path d="M76 44h26v8h-8.5v30h-9V52H76v-8Z" />
				</>
			);
		case "miniatura-casal":
			return (
				<>
					<ellipse cx="60" cy="98" rx="32" ry="7" />
					<circle cx="47" cy="44" r="10" />
					<path d="M47 56c-9 0-14 7-15 18l-1 20h32l-1-20c-1-11-6-18-15-18Z" />
					<circle cx="75" cy="49" r="9" />
					<path d="M75 60c-8 0-13 6-14 16l-1 18h30l-1-18c-1-10-6-16-14-16Z" />
				</>
			);
		case "porta-caneta-geek":
			return (
				<>
					<rect x="51" y="16" width="8" height="32" rx="2" transform="rotate(-11 55 32)" />
					<rect x="64" y="12" width="8" height="36" rx="2" transform="rotate(9 68 30)" />
					<path d="M34 48h52l-5 46a6 6 0 0 1-6 5H45a6 6 0 0 1-6-5l-5-46Z" />
					<rect x="31" y="42" width="58" height="10" rx="3" />
				</>
			);
		default:
			return (
				<>
					<path d="M60 26 94 44v32L60 94 26 76V44l34-18Z" />
				</>
			);
	}
}

/**
 * A peça impressa, em três passadas sobre a mesma geometria: a cor do
 * filamento, as linhas de camada e o contorno. A mesa de impressão fica
 * sempre embaixo — é o que lembra que aquilo saiu de uma máquina nossa.
 */
export function ArteProduto({
	produtoId,
	cor,
	imprimindo = false,
}: {
	produtoId: string;
	cor: string;
	imprimindo?: boolean;
}) {
	const id = chave(useId());
	const forma = formaDe(produtoId);
	const nome = produtoId === "chaveiro-nome";

	return (
		<svg
			viewBox="0 0 120 120"
			className={imprimindo ? "imprimindo" : undefined}
			aria-hidden="true"
			focusable="false"
			style={{ display: "block", width: "100%", height: "auto" }}
		>
			<defs>
				<pattern id={`p${id}`} width="4" height="4" patternUnits="userSpaceOnUse">
					<rect width="4" height="1" fill="rgb(0 0 0 / 0.15)" />
				</pattern>
			</defs>

			{/* mesa de impressão */}
			<rect x="10" y="104" width="100" height="3" rx="1.5" fill="#c3ccda" />
			<rect x="18" y="107" width="84" height="2" rx="1" fill="#dde3ec" />

			<g fill={cor} style={{ transition: "fill 220ms ease" }}>
				{forma}
			</g>
			<g fill={`url(#p${id})`}>{forma}</g>
			<g fill="none" stroke="#0f1f3d" strokeOpacity="0.28" strokeWidth="1.6">
				{forma}
			</g>

			{nome && (
				<>
					<circle cx="30" cy="61" r="7" fill="#ffffff" stroke="#0f1f3d" strokeOpacity="0.28" strokeWidth="1.6" />
					<path
						d="M45 70c2-13 6-13 8-2 2-11 6-11 8 1 2-12 6-12 8 1 1 5 4 5 6 0"
						fill="none"
						stroke="#0f1f3d"
						strokeOpacity="0.45"
						strokeWidth="2.4"
						strokeLinecap="round"
					/>
				</>
			)}
		</svg>
	);
}

/**
 * A peça saindo da máquina, para o topo da página: a mesma ilustração, com o
 * bico em cima e o fio descendo. Aparece uma vez, de baixo para cima.
 */
export function ArteTopo({ cor, imprimindo }: { cor: string; imprimindo: boolean }) {
	/* Dois SVGs e não um: a revelação camada por camada é `clip-path` numa div,
	 * que tem caixa previsível. Por isso a geometria dos dois é casada na mão —
	 * o fio sai do bico no x 110 e termina rente à borda, e a peça começa no
	 * mesmo x, logo abaixo. Sem isso fica um vão entre o fio e a peça. */
	return (
		<div className="relative">
			<svg viewBox="0 0 220 52" className="block w-full" aria-hidden="true" focusable="false">
				{/* trilho do eixo e o bico, parados: nada aqui fica em laço */}
				<rect x="0" y="6" width="220" height="3" rx="1.5" fill="#c3ccda" />
				<g transform="translate(96 9)">
					<path d="M0 0h28l-4 17-6 5v5h-8v-5l-6-5L0 0Z" fill="#0f1f3d" opacity="0.85" />
					<rect x="12" y="27" width="4" height="25" fill="var(--tema-destaque, #1e56d6)" />
				</g>
			</svg>
			<div className={imprimindo ? "imprimindo" : undefined}>
				<svg viewBox="0 0 220 132" className="block w-full" aria-hidden="true" focusable="false">
					<g transform="translate(50 -14)">
						<ArteCoracaoImpresso cor={cor} />
					</g>
					<rect x="20" y="118" width="180" height="4" rx="2" fill="#c3ccda" />
					<rect x="38" y="122" width="144" height="2.5" rx="1.25" fill="#dde3ec" />
				</svg>
			</div>
		</div>
	);
}

/**
 * A peça do topo: um laço de filamento contínuo, a linha que desenha a forma.
 * Não é um coração por acaso — é lembrancinha, que é o que a oficina mais faz.
 */
function ArteCoracaoImpresso({ cor }: { cor: string }) {
	const id = chave(useId());
	const d =
		"M60 124C26 100 10 80 10 56 10 36 24 24 40 24c10 0 18 5 20 13 2-8 10-13 20-13 16 0 30 12 30 32 0 24-16 44-50 68Z";
	return (
		<>
			<defs>
				<pattern id={`h${id}`} width="5" height="5" patternUnits="userSpaceOnUse">
					<rect width="5" height="1.4" fill="rgb(0 0 0 / 0.2)" />
				</pattern>
			</defs>
			<path d={d} fill={cor} style={{ transition: "fill 220ms ease" }} />
			<path d={d} fill={`url(#h${id})`} />
			<path d={d} fill="none" stroke="#0f1f3d" strokeOpacity="0.3" strokeWidth="2" />
		</>
	);
}
