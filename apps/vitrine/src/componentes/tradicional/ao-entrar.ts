"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Dispara uma vez, quando o elemento entra na tela.
 *
 * Serve para a capa "imprimir" camada por camada só na primeira vez que o
 * visitante chega nela. Depois disso o observador é desligado: a direção
 * tradicional não tem nada em laço, e uma capa que reimprime a cada rolagem
 * viraria enfeite.
 */
export function useAoEntrar<T extends HTMLElement>() {
	const ref = useRef<T>(null);
	const [visivel, setVisivel] = useState(false);

	useEffect(() => {
		const alvo = ref.current;
		if (!alvo) return;

		if (typeof IntersectionObserver === "undefined") {
			setVisivel(true);
			return;
		}

		const observador = new IntersectionObserver(
			entradas => {
				for (const entrada of entradas) {
					if (entrada.isIntersecting) {
						setVisivel(true);
						observador.disconnect();
					}
				}
			},
			{ rootMargin: "0px 0px -12% 0px", threshold: 0.2 },
		);

		observador.observe(alvo);
		return () => observador.disconnect();
	}, []);

	return { ref, visivel };
}
