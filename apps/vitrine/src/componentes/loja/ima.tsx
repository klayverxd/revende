"use client";

import { useEffect } from "react";

/**
 * O ímã do ponteiro: as formas do fundo são atraídas pelo mouse e voltam ao
 * lugar com elástico.
 *
 * ────────────────────────────────────────────────────────────────────────────
 * POR QUE SEM BIBLIOTECA
 *
 * Esta é exatamente a conta que a skill manda refazer: gesto e mola
 * interrompível são o caso em que Motion e GSAP ganham. Só que o que eles
 * trazem aqui — uma mola e um laço de quadro — são as quarenta linhas abaixo,
 * e a medição anterior do site foi dura: `motion/react`, só com o motor de
 * transform/opacidade, custou 53 kB de JS de primeira carga em TODAS as
 * páginas, porque o provedor mora no layout. Este arquivo custa menos de 2 kB
 * e não entra em página nenhuma que não tenha formas.
 *
 * ────────────────────────────────────────────────────────────────────────────
 * AS TRÊS PROPRIEDADES QUE NÃO BRIGAM
 *
 * Uma forma do fundo carrega três movimentos ao mesmo tempo, e eles vêm de
 * lugares diferentes — a folha, a rolagem e o ponteiro. Se os três escrevessem
 * `transform`, o último a escrever apagaria os outros dois. Foi o que já
 * acontecia: a deriva da rolagem zerava o giro do arco, que ficava reto.
 *
 * Por isso cada um tem a SUA propriedade, e o navegador compõe as três na
 * ordem `translate → rotate → transform`:
 *
 *   rotate     o giro da peça, fixo, escrito no `style` pelo componente
 *   translate  o ÍMÃ, escrito aqui a cada quadro
 *   transform  a deriva da rolagem (`animation-timeline: view()`), na folha
 *
 * Mexer em qualquer um deles sem olhar os outros dois volta a apagar movimento
 * sem erro nenhum aparecer.
 *
 * ────────────────────────────────────────────────────────────────────────────
 * O QUE ELE NÃO FAZ, DE PROPÓSITO
 *
 *   • Não roda no celular. `pointer: fine` é a condição: sem cursor não há de
 *     que fugir, e um laço de quadro num aparelho de bateria é custo pago por
 *     nada — e o celular é de onde vem quase todo o tráfego.
 *   • Não roda com `prefers-reduced-motion`. Movimento que persegue o cursor é
 *     o tipo que mais incomoda quem pediu para reduzir.
 *   • Não roda parado. O laço dorme quando toda peça está em repouso e só
 *     acorda no `pointermove` — em repouso o custo é zero, não "pouco".
 *   • Não olha a página inteira. Um `IntersectionObserver` mantém só as peças
 *     que estão na tela; a home tem 72, e medir as 72 por quadro seria
 *     desperdício de 80%.
 * ────────────────────────────────────────────────────────────────────────────
 */

/**
 * Até onde o ponteiro puxa, em px a partir do centro da peça.
 *
 * Começou em 190 e o usuário pediu mais alcance. 280 é generoso sem virar
 * "a tela inteira reage": acima disso meia página se move de uma vez, e
 * movimento que responde a tudo deixa de parecer resposta.
 */
const RAIO = 280;

/**
 * O quanto a peça mais leve anda, no máximo. Acima de ~34px ela se descola do
 * lugar e o fundo passa a disputar atenção com o produto, que é o assunto.
 */
const PUXAO = 30;

/**
 * Quanto do caminho até o cursor a peça percorre, no ponto mais forte.
 *
 * A primeira versão usava força de MAGNITUDE FIXA na direção do cursor, e
 * ficava bruta bem no meio da peça: ali a distância tende a zero, a direção
 * `(dx/d, dy/d)` vira do avesso ao menor tremor do mouse, e a força — que era
 * máxima justamente no centro — jogava a peça de um lado para o outro em
 * volta do ponteiro. O efeito não era ímã: era chiado.
 *
 * Agora o alvo é uma FRAÇÃO DO PRÓPRIO DESLOCAMENTO (`dx * k`), então ele
 * morre sozinho no centro: com o cursor em cima da peça, `dx` e `dy` são zero
 * e não há para onde puxar — que é o certo, porque ela já está lá. A queda é
 * quadrática, o que também apaga o degrau na borda do raio.
 */
const ATRACAO = 0.5;

/**
 * A mola. `RIGIDEZ` é a força de volta; `AMORTECIMENTO` abaixo de 1 deixa a
 * peça passar um pouco do lugar e voltar — é esse sobressalto que lê como
 * elástico. Com 0.9 ela balança demais; com 0.6 ela chega dura, sem elástico.
 */
const RIGIDEZ = 0.12;
const AMORTECIMENTO = 0.78;

/** Abaixo disto (px e px/quadro) a peça está parada e o laço pode dormir. */
const REPOUSO = 0.05;

interface Alvo {
	readonly el: HTMLElement;
	/** Deslocamento atual, em px, a partir do lugar de origem. */
	x: number;
	y: number;
	/** Velocidade, em px por quadro. */
	vx: number;
	vy: number;
	/**
	 * Peça grande anda menos. É o que separa "física" de "tudo escorregando
	 * junto": um anel de 200px reagindo como uma cruz de 24px denuncia que não
	 * há massa nenhuma na conta.
	 */
	readonly massa: number;
}

export function ImaDasFormas() {
	useEffect(() => {
		const janela = window;
		const quer = janela.matchMedia("(hover: hover) and (pointer: fine)");
		const calmo = janela.matchMedia("(prefers-reduced-motion: reduce)");
		if (!quer.matches || calmo.matches) return;

		const alvos = new Map<HTMLElement, Alvo>();
		let px = -1e4;
		let py = -1e4;
		let quadro = 0;

		const observador = new IntersectionObserver(
			entradas => {
				for (const e of entradas) {
					const el = e.target as HTMLElement;
					if (e.isIntersecting) {
						if (!alvos.has(el)) {
							const l = Number.parseFloat(getComputedStyle(el).width) || 40;
							alvos.set(el, { el, x: 0, y: 0, vx: 0, vy: 0, massa: 1 + l / 120 });
						}
					} else {
						const a = alvos.get(el);
						// Fora da tela ela volta ao lugar na hora: ninguém vê o salto,
						// e voltar animada seria gastar quadro com o que não aparece.
						if (a) {
							a.el.style.translate = "";
							alvos.delete(el);
						}
					}
				}
				if (alvos.size > 0) acordar();
			},
			{ rootMargin: "120px" },
		);

		for (const el of document.querySelectorAll<HTMLElement>(".lj-forma")) {
			observador.observe(el);
		}

		function acordar() {
			if (quadro === 0) quadro = requestAnimationFrame(passo);
		}

		function passo() {
			quadro = 0;
			let mexendo = false;

			/*
			 * LER TUDO, DEPOIS ESCREVER TUDO. Intercalar `getBoundingClientRect`
			 * com escrita de estilo faz o navegador recalcular o layout a cada
			 * peça — com quinze peças são quinze layouts por quadro em vez de um.
			 */
			const leituras: { a: Alvo; dx: number; dy: number }[] = [];
			for (const a of alvos.values()) {
				const r = a.el.getBoundingClientRect();
				/*
				 * O retângulo já inclui o deslocamento que escrevemos no quadro
				 * anterior. Subtraindo-o chegamos ao lugar de ORIGEM — sem isso a
				 * peça usa a própria posição deslocada como referência e foge da
				 * tela sozinha, acumulando a cada quadro.
				 */
				const cx = r.left + r.width / 2 - a.x;
				const cy = r.top + r.height / 2 - a.y;
				leituras.push({ a, dx: px - cx, dy: py - cy });
			}

			for (const { a, dx, dy } of leituras) {
				const d = Math.hypot(dx, dy);
				let ax = 0;
				let ay = 0;
				if (d < RAIO) {
					/*
					 * Queda quadrática: 0 na borda do raio, 1 colado na peça. E o
					 * alvo é uma fração do deslocamento, não um passo de tamanho
					 * fixo — é isso que faz a atração sumir no centro em vez de
					 * explodir ali (ver ATRACAO).
					 */
					const q = 1 - d / RAIO;
					let k = (q * q * ATRACAO) / a.massa;
					// Teto, para a peça grande não colar no cursor quando ele passa
					// raspando: ela acompanha, não gruda.
					const limite = PUXAO / a.massa;
					if (d * k > limite) k = limite / d;
					ax = dx * k;
					ay = dy * k;
				}

				a.vx = (a.vx + (ax - a.x) * RIGIDEZ) * AMORTECIMENTO;
				a.vy = (a.vy + (ay - a.y) * RIGIDEZ) * AMORTECIMENTO;
				a.x += a.vx;
				a.y += a.vy;

				const quieta =
					Math.abs(a.vx) < REPOUSO &&
					Math.abs(a.vy) < REPOUSO &&
					Math.abs(a.x - ax) < REPOUSO &&
					Math.abs(a.y - ay) < REPOUSO;

				if (quieta && ax === 0 && ay === 0) {
					if (a.x !== 0 || a.y !== 0) {
						a.x = 0;
						a.y = 0;
						a.el.style.translate = "";
					}
				} else {
					mexendo = true;
					a.el.style.translate = `${a.x.toFixed(2)}px ${a.y.toFixed(2)}px`;
				}
			}

			if (mexendo) quadro = requestAnimationFrame(passo);
		}

		function moveu(e: PointerEvent) {
			px = e.clientX;
			py = e.clientY;
			acordar();
		}

		function saiu() {
			px = -1e4;
			py = -1e4;
			acordar();
		}

		janela.addEventListener("pointermove", moveu, { passive: true });
		document.addEventListener("pointerleave", saiu);
		// Rolar muda a distância sem o ponteiro se mexer: sem isto a peça que
		// entra por baixo do cursor só reage no próximo tremor do mouse.
		janela.addEventListener("scroll", acordar, { passive: true });

		return () => {
			janela.removeEventListener("pointermove", moveu);
			document.removeEventListener("pointerleave", saiu);
			janela.removeEventListener("scroll", acordar);
			observador.disconnect();
			if (quadro) cancelAnimationFrame(quadro);
			for (const a of alvos.values()) a.el.style.translate = "";
		};
	}, []);

	return null;
}
