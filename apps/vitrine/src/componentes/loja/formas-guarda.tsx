"use client";

import { useEffect } from "react";

import { alcanceDaPeca, encostaEmTexto, type Caixa } from "./formas-arranjos";

/**
 * A GUARDA DO TEXTO: peça de cor nunca passa por trás de uma frase.
 *
 * As formas do fundo moram em porcentagem (`formas-arranjos.ts`) e andam —
 * flutuam até 22px e, onde há ponteiro, são puxadas mais 30. Em porcentagem
 * não dá para garantir que uma cruz coral fique longe do texto em todas as
 * larguras, e o usuário viu a falha duas vezes: no cartão de produto e,
 * em 2026-12-07, na guirlanda do Natal apagando a frase do catálogo.
 *
 * Então se MEDE. Depois que a página assenta, toda peça de ACENTO (de cor) que
 * estiver no papel tem o alcance dela — o lugar onde mora, crescido do voo e do
 * puxão — comparado com as linhas de texto da página. Encostou: ganha
 * `data-perto` e a folha a pinta no tom de fundo, a marca-d'água sobre a qual
 * o texto continua legível. A peça não some; a composição do arranjo fica.
 *
 * O lugar é lido por `offsetLeft/Top`, que ignoram `transform` e `translate`:
 * a medida é a do repouso, não a de onde a flutuação a deixou neste quadro.
 *
 * FICAM DE FORA:
 *   - a faixa navy e o rodapé: ali as peças já são vidro translúcido;
 *   - texto que tem chão próprio (cartão, botão, capa, campo): a peça passa
 *     por baixo do fundo dele, não da letra.
 *
 * Mede de novo quando a página muda de tamanho — fonte que chegou, filtro do
 * catálogo que trocou a grade, janela redimensionada.
 */

const ESCURO = ".lj-navy, .lj-rodape";

/**
 * A opacidade de uma cor calculada. O navegador devolve `rgba(…, a)` para as
 * cores comuns, mas `color(srgb … / a)` para as que saem de `color-mix` — a
 * barra do carrinho, por exemplo.
 */
function alfaDe(cor: string): number {
	if (cor === "transparent") return 0;
	const barra = /\/\s*([\d.]+)(%?)\s*\)$/.exec(cor);
	if (barra) return Number.parseFloat(barra[1] ?? "1") / (barra[2] ? 100 : 1);
	const rgba = /^rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)$/.exec(cor);
	if (rgba) return Number.parseFloat(rgba[1] ?? "1");
	return 1;
}

/**
 * Entre o texto e a seção das peças, algum elemento tem fundo que as cobre?
 *
 * A SEÇÃO não conta, mesmo pintada: as peças moram dentro dela, num
 * `z-index: -1` que fica acima do fundo da própria seção. Quem cobre a peça é
 * um bloco de dentro — o cartão, o botão, a capa, o campo.
 */
function temChaoProprio(el: Element, cache: Map<Element, boolean>): boolean {
	const guardado = cache.get(el);
	if (guardado !== undefined) return guardado;
	let resposta: boolean;
	if (el.classList.contains("lj-com-formas") || el.tagName === "MAIN") resposta = false;
	else if (alfaDe(getComputedStyle(el).backgroundColor) > 0.5) resposta = true;
	else resposta = el.parentElement ? temChaoProprio(el.parentElement, cache) : false;
	cache.set(el, resposta);
	return resposta;
}

function linhasDeTexto(raiz: Element): Caixa[] {
	const caixas: Caixa[] = [];
	const cache = new Map<Element, boolean>();
	const andar = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
	const faixa = document.createRange();
	while (andar.nextNode()) {
		const no = andar.currentNode;
		const pai = no.parentElement;
		if (!pai || !no.textContent?.trim()) continue;
		if (pai.closest(`${ESCURO}, [aria-hidden="true"]`)) continue;
		if (temChaoProprio(pai, cache)) continue;
		faixa.selectNodeContents(no);
		for (const r of faixa.getClientRects()) {
			if (r.width > 0 && r.height > 0) {
				caixas.push({ x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height });
			}
		}
	}
	return caixas;
}

function medir() {
	const raiz = document.querySelector("main");
	if (!raiz) return;
	const pecas = [...document.querySelectorAll<HTMLElement>('.lj-forma[data-tom="acento"]')].filter(
		el => !el.closest(ESCURO) && el.offsetWidth > 0,
	);
	if (pecas.length === 0) return;

	const textos = linhasDeTexto(raiz);
	const cursor = matchMedia("(hover: hover) and (pointer: fine)").matches;
	const parada = matchMedia("(prefers-reduced-motion: reduce)").matches;

	for (const el of pecas) {
		const casa = el.offsetParent?.getBoundingClientRect();
		if (!casa) continue;
		let w = el.offsetWidth;
		let h = el.offsetHeight;
		let x = casa.left + scrollX + el.offsetLeft;
		let y = casa.top + scrollY + el.offsetTop;
		// Quem gira varre um círculo do tamanho do lado maior (a cruz, 3% a mais).
		if (el.dataset.gira) {
			const lado = Math.max(w, h) * 1.03;
			x -= (lado - w) / 2;
			y -= (lado - h) / 2;
			w = h = lado;
		}
		const escala = Number.parseFloat(getComputedStyle(el).getPropertyValue("--lj-f-escala")) || 1;
		const alcance = alcanceDaPeca({ escala, cursor, parada });
		if (encostaEmTexto({ x, y, w, h }, alcance, textos)) el.dataset.perto = "1";
		else delete el.dataset.perto;
	}
}

export function GuardaDasFormas() {
	useEffect(() => {
		let pendente = 0;
		const agendar = () => {
			cancelAnimationFrame(pendente);
			pendente = requestAnimationFrame(medir);
		};

		agendar();
		void document.fonts?.ready.then(agendar);
		const observador = new ResizeObserver(agendar);
		const raiz = document.querySelector("main");
		if (raiz) observador.observe(raiz);
		addEventListener("resize", agendar, { passive: true });

		return () => {
			cancelAnimationFrame(pendente);
			observador.disconnect();
			removeEventListener("resize", agendar);
		};
	}, []);

	return null;
}
