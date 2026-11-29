"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Dispara uma vez, quando o elemento entra na tela, e desliga o observador.
 *
 * É o que faz a capa de seção "imprimir" camada por camada só na primeira
 * aparição — a regra da skill é uma vez, nunca em laço.
 */
export function useVisivelUmaVez<T extends HTMLElement>() {
	const ref = useRef<T | null>(null);
	const [visivel, setVisivel] = useState(false);

	useEffect(() => {
		const elemento = ref.current;
		if (!elemento || visivel) return;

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
			{ rootMargin: "0px 0px -12% 0px", threshold: 0.15 },
		);

		observador.observe(elemento);
		return () => observador.disconnect();
	}, [visivel]);

	return { ref, visivel };
}
