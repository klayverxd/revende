"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Avisa uma única vez quando o elemento entra na tela.
 *
 * É o gatilho da capa que "imprime" camada por camada: a animação acontece na
 * primeira aparição e nunca mais. Sem observador disponível (ou com JavaScript
 * fora do ar), o conteúdo já nasce visível — a animação é acabamento, nunca
 * condição para ver produto e preço.
 */
export function useVisivelUmaVez<T extends HTMLElement>() {
	const ref = useRef<T | null>(null);
	const [visivel, setVisivel] = useState(false);

	useEffect(() => {
		const alvo = ref.current;
		if (!alvo || visivel) return;
		if (typeof IntersectionObserver === "undefined") {
			setVisivel(true);
			return;
		}
		const observador = new IntersectionObserver(
			entradas => {
				if (entradas.some(e => e.isIntersecting)) {
					setVisivel(true);
					observador.disconnect();
				}
			},
			{ rootMargin: "0px 0px -12% 0px", threshold: 0.2 },
		);
		observador.observe(alvo);
		return () => observador.disconnect();
	}, [visivel]);

	return { ref, visivel };
}
