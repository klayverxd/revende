"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Estado pressionado por ponteiro.
 *
 * No celular não existe hover: o "afundar" da direção brutalista precisa de um
 * gatilho que funcione no toque. `:active` é irregular no iOS, então o estado
 * vem de eventos de ponteiro e sai como `data-pressionado` no elemento.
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
 * Serve para a capa de seção "imprimir" camada por camada uma vez só — nunca
 * em laço. Sem `IntersectionObserver` (ou sem JS), o conteúdo já nasce visível.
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
			{ rootMargin: "0px 0px -8% 0px" },
		);
		observador.observe(alvo);
		return () => observador.disconnect();
	}, []);

	return { ref, naTela };
}
