"use client";

/**
 * Playful 3D — os três ganchos da amostra.
 *
 * Todos existem para a mesma coisa: colocar movimento na página sem fazer o
 * React re-renderizar a cada quadro. A profundidade é escrita direto numa
 * variável CSS, o "imprimiu" acontece uma única vez por elemento e o pulo do
 * contador é uma classe que entra e sai.
 */
import { useEffect, useRef, useState, type RefObject } from "react";

function aceitaMovimento(): boolean {
	if (typeof window === "undefined" || !window.matchMedia) return false;
	return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Marca o elemento como "já entrou na tela", uma vez só.
 *
 * É o que dispara a peça sendo impressa camada por camada nas capas de seção:
 * a animação acontece na primeira vez que a capa aparece e nunca mais, que é a
 * regra do catálogo de microinterações (nada em laço).
 */
export function useAoEntrar<T extends HTMLElement>(): [RefObject<T | null>, boolean] {
	const ref = useRef<T | null>(null);
	const [entrou, setEntrou] = useState(false);

	useEffect(() => {
		const el = ref.current;
		if (!el || entrou) return;
		if (typeof IntersectionObserver === "undefined") {
			setEntrou(true);
			return;
		}
		const observador = new IntersectionObserver(
			entradas => {
				if (entradas.some(e => e.isIntersecting)) {
					setEntrou(true);
					observador.disconnect();
				}
			},
			{ rootMargin: "0px 0px -12% 0px" },
		);
		observador.observe(el);
		return () => observador.disconnect();
	}, [entrou]);

	return [ref, entrou];
}

/**
 * Profundidade em camadas: escreve `--p3-rolagem` (0 → 1) no contêiner da
 * cena, e o CSS decide quanto cada camada anda.
 *
 * O que isso tem de cuidado com celular fraco:
 * - um único ouvinte de rolagem, passivo, para a cena inteira;
 * - o trabalho é jogado para o próximo quadro com `requestAnimationFrame`, e
 *   nunca enfileira dois;
 * - um `IntersectionObserver` desliga tudo quando o topo sai da tela, então
 *   rolar o resto da página custa zero;
 * - ninguém re-renderiza: o valor vai direto para o estilo do elemento.
 */
export function useProfundidade<T extends HTMLElement>(): RefObject<T | null> {
	const ref = useRef<T | null>(null);

	useEffect(() => {
		const el = ref.current;
		if (!el || !aceitaMovimento()) return;

		let visivel = false;
		let agendado = 0;

		const medir = () => {
			agendado = 0;
			const caixa = el.getBoundingClientRect();
			const altura = caixa.height || 1;
			const bruto = -caixa.top / altura;
			const valor = bruto < 0 ? 0 : bruto > 1 ? 1 : bruto;
			el.style.setProperty("--p3-rolagem", valor.toFixed(3));
		};

		const agendar = () => {
			if (!visivel || agendado) return;
			agendado = requestAnimationFrame(medir);
		};

		const observador = new IntersectionObserver(entradas => {
			visivel = entradas.some(e => e.isIntersecting);
			if (visivel) agendar();
		});
		observador.observe(el);
		window.addEventListener("scroll", agendar, { passive: true });
		window.addEventListener("resize", agendar, { passive: true });

		return () => {
			observador.disconnect();
			window.removeEventListener("scroll", agendar);
			window.removeEventListener("resize", agendar);
			if (agendado) cancelAnimationFrame(agendado);
		};
	}, []);

	return ref;
}

/**
 * Verdadeiro por ~340 ms toda vez que `valor` muda — o pulo do contador do
 * carrinho e o estufar do botão depois de adicionar.
 */
export function usePulo(valor: number): boolean {
	const [pulando, setPulando] = useState(false);
	const anterior = useRef(valor);

	useEffect(() => {
		if (anterior.current === valor) return;
		anterior.current = valor;
		if (!aceitaMovimento()) return;
		setPulando(true);
		const id = window.setTimeout(() => setPulando(false), 340);
		return () => window.clearTimeout(id);
	}, [valor]);

	return pulando;
}
