"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Estado pressionado por ponteiro.
 *
 * No celular não existe hover, e `:active` é irregular no iOS. Todo efeito de
 * hover desta direção tem um gêmeo no toque, e o gatilho vem daqui: sai como
 * `data-pressionado` no elemento.
 */
export function usePressionado() {
	const [pressionado, setPressionado] = useState(false);

	const solta = () => setPressionado(false);

	return {
		pressionado,
		manipuladores: {
			onPointerDown: () => setPressionado(true),
			onPointerUp: solta,
			onPointerLeave: solta,
			onPointerCancel: solta,
		},
	};
}

/**
 * Dispara uma única vez quando o elemento entra na tela.
 *
 * É o que faz a capa de seção "imprimir" camada por camada uma vez só — nunca
 * em laço. Sem `IntersectionObserver` (ou sem JS), o conteúdo já nasce visível:
 * nada do que importa depende da animação.
 */
export function useNaTela<T extends HTMLElement>() {
	const ref = useRef<T | null>(null);
	const [naTela, setNaTela] = useState(false);

	useEffect(() => {
		const alvo = ref.current;
		if (!alvo) return;
		if (typeof IntersectionObserver === "undefined") {
			setNaTela(true);
			return;
		}
		const observador = new IntersectionObserver(
			entradas => {
				if (entradas.some(e => e.isIntersecting)) {
					setNaTela(true);
					observador.disconnect();
				}
			},
			{ rootMargin: "0px 0px -10% 0px" },
		);
		observador.observe(alvo);
		return () => observador.disconnect();
	}, []);

	return { ref, naTela };
}

/** Nome da cor do filamento. A cor nunca é o único sinal: o nome vai junto. */
const NOMES: Record<string, string> = {
	"#1e56d6": "Azul",
	"#e7000b": "Vermelho",
	"#16a34a": "Verde",
	"#ffc23d": "Amarelo",
	"#0a0a0a": "Preto",
	"#ffffff": "Branco",
};

export function nomeDaCor(hex: string): string {
	return NOMES[hex.toLowerCase()] ?? "Cor especial";
}

/** Desconto inteiro, para o selo de promoção. */
export function desconto(preco: number, precoDe: number): number {
	return Math.round((1 - preco / precoDe) * 100);
}
