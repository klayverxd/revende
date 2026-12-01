"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { velocidadeDaBorda, virouArrasto } from "@/modules/pedido/rolagem";

/**
 * Os três jeitos de mover o quadro para o lado.
 *
 * O quadro é mais largo que a tela e a roda do mouse só rola para baixo.
 * Antes daqui, andar de lado era arrastar uma barra de 8px — que, por cima,
 * estava invisível porque usava um token da paleta que foi removida.
 *
 *   1. ARRASTANDO UM CARD, o ponteiro na borda faz o quadro andar sozinho,
 *      como no Trello. É o que torna possível ir da primeira coluna à última
 *      sem soltar o card no meio do caminho.
 *   2. PUXANDO O VAZIO com o botão esquerdo — a bancada do quadro, a parte
 *      vazia de uma coluna. Card, botão e campo continuam sendo deles.
 *   3. COM O BOTÃO DO MEIO, em qualquer lugar. É o gesto de quem está com a
 *      mão na roda do mouse e não quer mirar em nada.
 *
 * A conta de velocidade mora em `@/modules/pedido/rolagem`, com testes. Aqui
 * fica só a parte que precisa de DOM.
 */

/** O que pertence a quem está em cima: nada disso vira alça de arrasto. */
const INTERATIVO =
	'a, button, input, select, textarea, [contenteditable="true"], [draggable="true"]';

export function useRolagemLateral() {
	const trilhoRef = useRef<HTMLDivElement>(null);
	const [agarrando, setAgarrando] = useState(false);

	// ── 1. a borda que puxa enquanto um card está no ar ───────────────────

	const ponteiroX = useRef(0);
	const quadro = useRef<number | null>(null);
	const instanteAnterior = useRef(0);

	const parar = useCallback(() => {
		if (quadro.current !== null) cancelAnimationFrame(quadro.current);
		quadro.current = null;
		instanteAnterior.current = 0;
	}, []);

	/**
	 * Anda o que couber no tempo que passou desde o quadro anterior.
	 *
	 * O teto de 50ms existe para o engasgo: uma aba que ficou em segundo
	 * plano volta com meio segundo acumulado, e multiplicar por isso daria um
	 * salto de meio quadro de uma vez — com um card no ar, parando no lugar
	 * errado.
	 */
	const passo = useCallback(
		(agora: number) => {
			const el = trilhoRef.current;
			if (!el) return parar();

			const anterior = instanteAnterior.current || agora;
			const segundos = Math.min(50, agora - anterior) / 1000;
			instanteAnterior.current = agora;

			const caixa = el.getBoundingClientRect();
			const v = velocidadeDaBorda(ponteiroX.current, caixa.left, caixa.width);
			if (v !== 0) el.scrollLeft += v * segundos;

			quadro.current = requestAnimationFrame(passo);
		},
		[parar]
	);

	/**
	 * Vai no `onDragOver` do trilho.
	 *
	 * O `preventDefault` não é só para permitir o drop: é o que faz o
	 * `dragover` continuar disparando sobre os VÃOS entre colunas e sobre o
	 * espaço depois da última. Sem ele, a borda direita — justamente onde a
	 * pessoa leva o card para fazer o quadro andar — é um buraco onde o
	 * evento não chega.
	 */
	const aoArrastarSobre = useCallback(
		(evento: React.DragEvent) => {
			evento.preventDefault();
			ponteiroX.current = evento.clientX;
			if (quadro.current === null) {
				quadro.current = requestAnimationFrame(passo);
			}
		},
		[passo]
	);

	useEffect(() => {
		// `dragend` cobre o cancelamento (Esc, soltar fora); `drop` cobre o
		// caso normal. Os dois na janela, porque o ponteiro pode ter saído do
		// trilho na hora de soltar.
		const fim = () => parar();
		window.addEventListener("dragend", fim);
		window.addEventListener("drop", fim);
		return () => {
			window.removeEventListener("dragend", fim);
			window.removeEventListener("drop", fim);
			parar();
		};
	}, [parar]);

	// ── 2 e 3. puxar o quadro com o mouse ─────────────────────────────────

	const aoApontar = useCallback((evento: React.PointerEvent) => {
		const el = trilhoRef.current;
		if (!el) return;
		// No dedo o navegador já rola, e melhor: com inércia.
		if (evento.pointerType !== "mouse") return;

		const doMeio = evento.button === 1;
		const daEsquerda = evento.button === 0;
		if (!doMeio && !daEsquerda) return;

		if (daEsquerda && (evento.target as HTMLElement).closest(INTERATIVO)) return;
		// Mata a rolagem automática do sistema, que roubaria o gesto.
		if (doMeio) evento.preventDefault();

		const inicioX = evento.clientX;
		const inicioScroll = el.scrollLeft;
		let andou = false;

		function mover(ev: PointerEvent) {
			const dx = ev.clientX - inicioX;
			if (!andou) {
				if (!virouArrasto(dx)) return;
				andou = true;
				setAgarrando(true);
			}
			el!.scrollLeft = inicioScroll - dx;
		}

		function engolirClique(ev: Event) {
			ev.stopPropagation();
			ev.preventDefault();
		}

		function soltar() {
			window.removeEventListener("pointermove", mover);
			window.removeEventListener("pointerup", soltar);
			window.removeEventListener("pointercancel", soltar);
			setAgarrando(false);
			/*
			 * O navegador dispara um `click` no fim do arrasto, e sem isto
			 * puxar o quadro pelo vazio de uma coluna recolhia a coluna —
			 * exatamente o que a pessoa não pediu.
			 */
			if (andou) {
				window.addEventListener("click", engolirClique, {
					capture: true,
					once: true,
				});
			}
		}

		window.addEventListener("pointermove", mover);
		window.addEventListener("pointerup", soltar);
		window.addEventListener("pointercancel", soltar);
	}, []);

	return { trilhoRef, aoArrastarSobre, aoApontar, agarrando };
}
