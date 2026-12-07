"use client";

import type { CSSProperties, ReactNode } from "react";

import { Bico, Casa, Sacola, Whats } from "./arte";
import { useAoEntrar } from "./movimento";

/**
 * A ROTA ATÉ A SUA CASA — o herói do "Como funciona", desenhado aqui.
 *
 * Foi a terceira tentativa no mesmo dia (2026-12-07). O bico imprimindo um
 * domo não dizia "do carrinho até a sua casa"; a foto da caixa aberta dizia,
 * mas o usuário pediu "algo montado por você mesmo", e não foto. O que ficou
 * é a página inteira num desenho: o FIO — a mesma linha do caminho da home —
 * saindo do carrinho, passando pela conversa e pela impressão, e terminando
 * na casa, que é a única gota na cor de ação. É o título da página, visto.
 *
 * Coordenadas em porcentagem do palco quadrado: a linha é um SVG 100×100
 * esticado no palco, e as gotas são HTML posicionadas nos mesmos números —
 * então elas caem em cima da curva em qualquer largura. O traço é escalado
 * (0,6 de 100), não `non-scaling-stroke`: com ele o Chrome mede o tracejado
 * em pixels de tela e o desenho da entrada parava no meio (a mesma armadilha
 * registrada no caminho da home).
 *
 * As curvas são emendadas com tangentes iguais em cada gota, para a linha
 * não quebrar em lugar nenhum.
 */

interface Parada {
	readonly x: number;
	readonly y: number;
	readonly icone: ReactNode;
	readonly rotulo: string;
	readonly chegada?: boolean;
}

const PARADAS: readonly Parada[] = [
	{ x: 22, y: 18, icone: <Sacola tamanho={22} />, rotulo: "Carrinho" },
	{ x: 78, y: 36, icone: <Whats tamanho={22} />, rotulo: "WhatsApp" },
	{ x: 24, y: 58, icone: <Bico tamanho={22} />, rotulo: "Impressão" },
	{ x: 76, y: 76, icone: <Casa tamanho={26} />, rotulo: "Sua casa", chegada: true },
];

const ROTA =
	"M 22 18 C 42 12 68 22 78 36 " +
	"C 88 50 38 42 24 58 " +
	"C 10 74 52 82 76 76";

export function RotaAteCasa() {
	const { alvo, visivel } = useAoEntrar<HTMLDivElement>(0.4);

	return (
		<div
			ref={alvo}
			className="lj-rota"
			role="img"
			aria-label="Do carrinho até a sua casa: você escolhe no site, manda pelo WhatsApp, a gente imprime e a peça chega na sua casa."
			data-visivel={visivel ? "1" : undefined}
		>
			<svg
				className="lj-rota-fio"
				viewBox="0 0 100 100"
				preserveAspectRatio="none"
				aria-hidden="true"
				focusable="false"
			>
				<path
					d={ROTA}
					pathLength={100}
					fill="none"
					stroke="currentColor"
					strokeWidth={0.6}
					strokeLinecap="round"
				/>
			</svg>

			{PARADAS.map((p, i) => (
				<span
					key={p.rotulo}
					className="lj-rota-parada"
					data-chegada={p.chegada ? "" : undefined}
					style={{ "--x": p.x, "--y": p.y, "--i": i } as CSSProperties}
					aria-hidden="true"
				>
					<span className="lj-rota-gota">{p.icone}</span>
					<span className="lj-rota-rotulo">{p.rotulo}</span>
				</span>
			))}
		</div>
	);
}
