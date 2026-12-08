"use client";

import { useLayoutEffect } from "react";
import { temaDaPagina } from "@/dados/tema";

/**
 * A reserva do script que veste a pele da época (o `APLICAR_TEMA` do layout).
 *
 * O script só roda quando a página chega pronta do servidor. Há uma página que
 * o Next monta inteira no navegador: o 404 de uma peça que não existe (rota
 * dinâmica chamando `notFound()`). Ali o React insere o `<script>` sem
 * executá-lo, e a página saía no azul do ano todo em pleno Natal.
 *
 * Por isso este componente confere, antes da primeira pintura, se o script
 * deixou a marca dele (`data-anim`). Deixou: não faz nada. Não deixou: aplica a
 * mesma regra, de `@/dados/tema`. O movimento de entrada NÃO é ligado aqui: a
 * página já está montada, e esconder os blocos agora seria um pisca-pisca.
 */
export function TemaNoCliente() {
	useLayoutEffect(() => {
		const loja = document.querySelector<HTMLElement>(".loja");
		if (!loja || loja.dataset.anim) return;
		const previa = new URLSearchParams(window.location.search).get("tema");
		loja.dataset.tema = temaDaPagina(new Date(), previa);
	}, []);
	return null;
}
