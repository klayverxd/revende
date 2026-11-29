"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Dispara uma vez, quando o elemento entra na tela.
 *
 * É o que faz a capa "imprimir" camada por camada só na hora em que o
 * visitante chega nela — e nunca de novo. Sem observador (ou sem JS), o
 * conteúdo já nasce visível: a animação é enfeite, não condição de leitura.
 */
export function useAoEntrar<T extends HTMLElement>(margem = "0px 0px -12% 0px") {
	const ref = useRef<T | null>(null);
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
			{ rootMargin: margem, threshold: 0.15 },
		);
		observador.observe(alvo);
		return () => observador.disconnect();
	}, [margem]);

	return { ref, visivel };
}
