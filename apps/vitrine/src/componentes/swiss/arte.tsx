"use client";

import { useId, type ReactNode } from "react";

/**
 * Arte da amostra suíça.
 *
 * Nenhuma foto, nenhum clip-art: toda peça é desenhada aqui, e desenhada do
 * mesmo jeito — silhueta simples preenchida por listras horizontais, que são
 * as camadas da impressão. É a assinatura da marca e, de quebra, a textura
 * que combina com a grade: linhas finas contra linhas finas.
 *
 * A cor da peça é o filamento. Cor é material aqui, nunca enfeite.
 *
 * Nota técnica: a cor entra por `style`, não por atributo de apresentação.
 * `fill="var(--x)"` não é válido em atributo — só em propriedade CSS —, e as
 * cores de tema desta página são variáveis.
 */

function idLimpo(bruto: string): string {
	return `sw${bruto.replace(/[^a-zA-Z0-9]/g, "")}`;
}

/** Listras de camada, em unidades do viewBox. */
function Camadas({ id, cor }: { id: string; cor: string }) {
	return (
		<defs>
			<pattern id={id} width="8" height="5" patternUnits="userSpaceOnUse">
				<rect width="8" height="3.2" style={{ fill: cor }} />
			</pattern>
		</defs>
	);
}

/** As seis silhuetas do catálogo, num viewBox de 120×120 com mesa em y=106. */
const SILHUETAS: Record<string, ReactNode> = {
	"chaveiro-nome": (
		<>
			<rect x="16" y="62" width="88" height="42" rx="7" />
			<rect x="46" y="74" width="9" height="18" />
			<rect x="61" y="74" width="9" height="18" />
			<rect x="76" y="74" width="9" height="18" />
			<circle cx="30" cy="83" r="6" style={{ fill: "var(--sw-painel)" }} />
		</>
	),
	"carimbo-logo": (
		<>
			<rect x="24" y="88" width="72" height="16" />
			<rect x="38" y="62" width="44" height="26" />
			<rect x="50" y="34" width="20" height="28" rx="10" />
		</>
	),
	"cortador-estrela": (
		<path d="M60 34 L68.8 57.9 L94.2 58.9 L74.3 74.6 L81.2 99.1 L60 85 L38.8 99.1 L45.7 74.6 L25.8 58.9 L51.2 57.9 Z" />
	),
	"letreiro-mesa": (
		<>
			<rect x="18" y="54" width="26" height="50" />
			<rect x="50" y="42" width="17" height="62" />
			<rect x="73" y="60" width="29" height="44" />
		</>
	),
	/* Os ombros encostam na cabeça de propósito: separados, viram quatro
	   manchas; encostados, viram duas pessoas — que é o que a peça é. */
	"miniatura-casal": (
		<>
			<circle cx="45" cy="48" r="12" />
			<path d="M30 104 L34 66 Q45 56 56 66 L60 104 Z" />
			<circle cx="77" cy="54" r="11" />
			<path d="M64 104 L67 72 Q77 63 87 72 L90 104 Z" />
		</>
	),
	"porta-caneta-geek": (
		<>
			<rect x="50" y="26" width="7" height="34" />
			<rect x="64" y="20" width="7" height="40" />
			<path d="M34 62 L60 50 L86 62 L86 94 L60 104 L34 94 Z" />
		</>
	),
};

export function Peca({
	produtoId,
	cor,
	className,
}: {
	produtoId: string;
	cor: string;
	className?: string;
}) {
	const padrao = idLimpo(useId());
	const forma = SILHUETAS[produtoId] ?? SILHUETAS["chaveiro-nome"];

	return (
		<svg viewBox="0 0 120 120" className={className} aria-hidden="true" focusable="false">
			<Camadas id={padrao} cor={cor} />
			{/*
			 * Contorno sempre em tinta, preenchimento sempre no filamento.
			 * Separar os dois é o que deixa a peça branca legível no painel
			 * claro — e é desenho de catálogo suíço: contorno e trama.
			 */}
			<g
				fill={`url(#${padrao})`}
				strokeWidth="1.2"
				strokeLinejoin="round"
				style={{ stroke: "var(--sw-tinta)" }}
			>
				{forma}
			</g>
			{/* mesa de impressão: o fio grosso em que toda peça se apoia */}
			<line x1="8" y1="106" x2="112" y2="106" stroke="currentColor" strokeWidth="2" />
		</svg>
	);
}

/**
 * A cena do hero: trilho, bico e filamento.
 *
 * O filamento carregado na máquina tem a cor da campanha. É assim que a troca
 * de tema aparece no topo da página sem virar enfeite: a estação é, literalmente,
 * o filamento que está na impressora hoje.
 */
export function CenaImpressao({ cor }: { cor: string }) {
	return (
		<svg viewBox="0 0 200 160" aria-hidden="true" focusable="false">
			{/* trilho do eixo X */}
			<line
				x1="0"
				y1="26"
				x2="200"
				y2="26"
				stroke="currentColor"
				strokeWidth="1.2"
				opacity="0.35"
			/>

			{/* filamento entrando no bico */}
			<path
				d="M196 8 C 160 14, 126 6, 108 24"
				fill="none"
				strokeWidth="2.4"
				strokeLinecap="round"
				style={{ stroke: cor }}
			/>

			{/* bico */}
			<path d="M88 16 h24 v20 l-7 10 h-10 l-7 -10 z" fill="currentColor" />

			{/* mesa */}
			<line x1="14" y1="140" x2="186" y2="140" stroke="currentColor" strokeWidth="2.4" />
			<line
				x1="14"
				y1="146"
				x2="186"
				y2="146"
				stroke="currentColor"
				strokeWidth="1"
				opacity="0.4"
			/>
		</svg>
	);
}

/** A peça do hero, separada para poder "imprimir" sozinha ao entrar na tela. */
export function PecaDoHero({ cor, className }: { cor: string; className?: string }) {
	const padrao = idLimpo(useId());

	return (
		<svg viewBox="0 0 200 160" className={className} aria-hidden="true" focusable="false">
			<Camadas id={padrao} cor={cor} />
			<path
				d="M62 140 L62 96 C62 66, 138 66, 138 96 L138 140 Z"
				fill={`url(#${padrao})`}
				strokeWidth="1.4"
				style={{ stroke: cor }}
			/>
		</svg>
	);
}

/**
 * Arte de capa: a coleção como um conjunto de peças de alturas diferentes.
 * Mesma gramática da peça — silhueta e camadas —, em escala de capa.
 */
export function ArteColecao({ cor, className }: { cor: string; className?: string }) {
	const padrao = idLimpo(useId());
	const barras = [
		{ x: 6, largura: 30, altura: 34 },
		{ x: 42, largura: 22, altura: 54 },
		{ x: 70, largura: 34, altura: 24 },
		{ x: 110, largura: 18, altura: 46 },
		{ x: 134, largura: 28, altura: 62 },
		{ x: 168, largura: 24, altura: 30 },
	];

	return (
		<svg viewBox="0 0 200 76" className={className} aria-hidden="true" focusable="false">
			<Camadas id={padrao} cor={cor} />
			<g fill={`url(#${padrao})`} strokeWidth="1.1" style={{ stroke: cor }}>
				{barras.map(b => (
					<rect key={b.x} x={b.x} y={70 - b.altura} width={b.largura} height={b.altura} />
				))}
			</g>
			<line x1="0" y1="70" x2="200" y2="70" strokeWidth="2" style={{ stroke: cor }} />
		</svg>
	);
}

/**
 * A linha contínua de filamento — o único traço que atravessa a grade.
 *
 * Sai do texto de apresentação e termina exatamente onde está o botão de falar com
 * a gente: por isso é azul. O azul é o canal da ação; aqui ele é a ação
 * desenhada. `vectorEffect` mantém a espessura do fio mesmo com o viewBox
 * esticado na largura da página.
 */
export function LinhaFilamento({ className }: { className?: string }) {
	return (
		<svg
			viewBox="0 0 400 100"
			preserveAspectRatio="none"
			className={className}
			aria-hidden="true"
			focusable="false"
		>
			<path
				className="sw-linha__traco"
				vectorEffect="non-scaling-stroke"
				d="M2 6 C 2 44, 54 52, 96 36 C 140 19, 150 74, 196 78 C 240 82, 248 30, 292 30 C 330 30, 332 72, 370 78 C 384 80, 392 86, 396 94"
			/>
		</svg>
	);
}
