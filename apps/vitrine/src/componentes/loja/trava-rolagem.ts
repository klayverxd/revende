"use client";

import { useEffect } from "react";

/**
 * Trava a rolagem da página enquanto uma gaveta está aberta.
 *
 * O problema que ela resolve aparece só no celular: com a gaveta aberta, o
 * dedo encostando fora dela — no véu escuro, que ocupa a tela inteira — rola
 * o catálogo atrás. A pessoa fecha a gaveta e não está mais onde estava.
 *
 * `overflow: hidden` no body **não** segura o iOS: lá ele continua rolando.
 * O que segura é tirar o body do fluxo (`position: fixed`) e devolver a
 * posição ao fechar — por isso o `top` negativo, que mantém a página no
 * mesmo lugar em vez de saltar para o topo.
 *
 * `overflow-y: scroll` preserva a calha da barra de rolagem: sem ela o
 * conteúdo pula alguns pixels para o lado no desktop, no instante em que a
 * gaveta abre.
 */
export function useTravaRolagem(ativo: boolean) {
	useEffect(() => {
		if (!ativo) return;

		const y = window.scrollY;
		const corpo = document.body;
		const antes = {
			position: corpo.style.position,
			top: corpo.style.top,
			left: corpo.style.left,
			right: corpo.style.right,
			overflowY: corpo.style.overflowY,
		};

		corpo.style.position = "fixed";
		corpo.style.top = `-${y}px`;
		corpo.style.left = "0";
		corpo.style.right = "0";
		corpo.style.overflowY = "scroll";

		return () => {
			corpo.style.position = antes.position;
			corpo.style.top = antes.top;
			corpo.style.left = antes.left;
			corpo.style.right = antes.right;
			corpo.style.overflowY = antes.overflowY;
			// `scrollTo` sem suavização: a gaveta fechando já é o movimento.
			window.scrollTo(0, y);
		};
	}, [ativo]);
}
