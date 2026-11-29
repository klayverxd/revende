"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Avisa uma vez, quando o elemento entra na tela.
 *
 * Serve para o fio da capa se desenhar na hora em que o visitante chega nela,
 * e nunca de novo. O que ele controla é sempre decoração (`aria-hidden`):
 * título, preço e botão já nascem prontos no HTML, sem depender disto.
 */
export function useAoEntrar<T extends Element>(margem = "0px 0px -10% 0px") {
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
			{ rootMargin: margem, threshold: 0.2 },
		);
		observador.observe(alvo);
		return () => observador.disconnect();
	}, [margem]);

	return { ref, visivel };
}
