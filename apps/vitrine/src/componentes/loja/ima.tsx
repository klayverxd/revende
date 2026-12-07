"use client";

import { useEffect } from "react";

import { PUXAO } from "./formas-arranjos";

/**
 * O ímã do ponteiro: as formas do fundo são atraídas pelo mouse e voltam ao
 * lugar com elástico.
 *
 * Vale também para as gotas do herói (`[data-ima]`, pedido do usuário em
 * 2026-12-07). Cada gota existe em duas camadas — o líquido embaixo e a foto
 * em cima, ver `heroi.tsx` —, e as duas precisam se mover juntas, senão a
 * foto sai do aro. Por isso a gota de cima diz o nome do par
 * (`data-ima="liq-2"`), a de baixo responde com o mesmo nome
 * (`data-ima-eco="liq-2"`), e todo deslocamento é escrito nas duas no mesmo
 * quadro. A gota que está no meio de uma troca (`data-indo`) congela: a
 * geometria da troca foi medida com o deslocamento daquele instante.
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
 * AS PROPRIEDADES QUE NÃO BRIGAM
 *
 * Uma forma do fundo carrega quatro movimentos ao mesmo tempo, e eles vêm de
 * lugares diferentes — a folha, o ponteiro e o toque. Se todos escrevessem
 * `transform`, o último a escrever apagaria os outros. Foi o que já
 * aconteceu: uma animação em `transform` zerava o giro do arco, que ficava
 * reto. Por isso a peça tem DUAS camadas (ver `formas.tsx`), e cada
 * movimento tem a sua propriedade:
 *
 *   FORA     translate   o ÍMÃ, escrito aqui a cada quadro
 *            transform   a flutuação, na folha
 *   DENTRO   rotate      o giro periódico, na folha
 *            transform   o GIRO DO PONTEIRO E DO TOQUE, escrito aqui
 *
 * Mexer em qualquer um deles sem olhar os outros volta a apagar movimento
 * sem erro nenhum aparecer.
 *
 * ────────────────────────────────────────────────────────────────────────────
 * O GIRO — pedido do usuário em 2026-12-07
 *
 * "Quando passar com o mouse em cima, no efeito de ímã, aumenta a rotação
 * quando chega perto do ponto central." E no celular, ao tocar.
 *
 *   • A velocidade que o ponteiro pede cresce com o CUBO da proximidade: na
 *     borda do raio quase nada, a meio caminho um oitavo, no centro umas
 *     três voltas por segundo. Com queda linear, passar o mouse pela página
 *     faria meia dúzia de peças girarem de uma vez — o cubo concentra o
 *     efeito em quem o cursor de fato procurou.
 *   • A peça ALCANÇA essa velocidade depressa e a PERDE devagar, por atrito.
 *     É o que faz o giro parecer ter massa: ela arranca quando o cursor
 *     chega e continua rodando um pouco depois que ele sai, freando.
 *   • O toque dá um impulso — perto de duas voltas numa cruz, uma numa
 *     cápsula grande — que o mesmo atrito consome.
 *   • A peça para ONDE PARAR, sem voltar à pose. Roda de verdade não volta,
 *     e uma mola de volta faria o giro desfazer o próprio giro.
 *   • O sentido vem de `data-gira` (1 ou −1), o mesmo do giro periódico.
 *
 * O giro corre em tempo real, não por quadro: numa tela de 120 Hz um giro
 * medido em "graus por quadro" rodaria duas vezes mais rápido.
 *
 * ────────────────────────────────────────────────────────────────────────────
 * O QUE ELE NÃO FAZ, DE PROPÓSITO
 *
 *   • O ímã não roda no celular. `pointer: fine` é a condição: sem cursor
 *     não há de que fugir. No celular só o toque gira a peça, e o laço só
 *     acorda depois de um toque — o celular é de onde vem quase todo o
 *     tráfego, e laço de quadro em aparelho de bateria é custo.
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

/*
 * O quanto a peça mais leve anda, no máximo: `PUXAO`, em `formas-arranjos.ts`
 * — mora lá porque a guarda do texto (`formas-guarda.tsx`) soma o mesmo
 * número no alcance da peça.
 */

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

/** Graus por quadro de 60 Hz com o cursor no centro de uma peça de massa 1. */
const GIRO_MAXIMO = 18;

/** Graus por quadro que um toque acrescenta, numa peça de massa 1. */
const IMPULSO = 30;

/**
 * Quanto da diferença para a velocidade pedida a peça recupera por quadro, e
 * quanto da velocidade ela guarda por quadro quando ninguém pede nada. O par
 * é assimétrico de propósito: arranca em um terço de segundo, freia em dois.
 */
const PEGA = 0.1;
const ATRITO = 0.96;

/** Graus por quadro abaixo dos quais o giro acabou. */
const GIRO_PARADO = 0.08;

/** Folga em volta da peça para o toque contar, em px. A cruz tem 17px no celular. */
const ALCANCE_DO_TOQUE = 20;

/** Um quadro de 60 Hz, em ms: a unidade em que as constantes acima foram afinadas. */
const QUADRO = 1000 / 60;

/** Tudo o que o ímã puxa: as formas do fundo e as gotas do herói. */
const SELETOR = ".lj-forma, [data-ima]";

interface Alvo {
	readonly el: HTMLElement;
	/** O par na outra camada, que recebe o mesmo deslocamento (gotas do herói). */
	readonly eco: HTMLElement | null;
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
	/** A camada de dentro, a que gira. */
	readonly corpo: HTMLElement | null;
	/** 1 ou −1; 0 para anel e disco, que não giram. */
	readonly sentido: number;
	/** Giro acumulado, em graus, e a velocidade dele, em graus por quadro. */
	ang: number;
	w: number;
}

export function ImaDasFormas() {
	useEffect(() => {
		const janela = window;
		const calmo = janela.matchMedia("(prefers-reduced-motion: reduce)");
		if (calmo.matches) return;
		const temCursor = janela.matchMedia("(hover: hover) and (pointer: fine)").matches;

		const alvos = new Map<HTMLElement, Alvo>();
		let px = -1e4;
		let py = -1e4;
		let quadro = 0;
		let ultimo = 0;

		function alvoDe(el: HTMLElement): Alvo {
			let a = alvos.get(el);
			if (!a) {
				const l = Number.parseFloat(getComputedStyle(el).width) || 40;
				const par = el.dataset.ima;
				a = {
					el,
					eco: par ? document.querySelector<HTMLElement>(`[data-ima-eco="${par}"]`) : null,
					x: 0,
					y: 0,
					vx: 0,
					vy: 0,
					massa: 1 + l / 120,
					corpo: el.querySelector<HTMLElement>(".lj-forma-corpo"),
					sentido: Number(el.dataset.gira ?? 0) || 0,
					ang: 0,
					w: 0,
				};
				alvos.set(el, a);
			}
			return a;
		}

		const observador = new IntersectionObserver(
			entradas => {
				for (const e of entradas) {
					const el = e.target as HTMLElement;
					if (e.isIntersecting) {
						alvoDe(el);
					} else {
						const a = alvos.get(el);
						// Fora da tela ela volta ao lugar e à pose na hora: ninguém vê o
						// salto, e voltar animada seria gastar quadro com o que não
						// aparece.
						if (a) {
							deslocar(a, "");
							if (a.corpo) a.corpo.style.transform = "";
							alvos.delete(el);
						}
						// Saiu da página (navegação): para de observar.
						if (!el.isConnected) observador.unobserve(el);
					}
				}
				if (temCursor && alvos.size > 0) acordar();
			},
			{ rootMargin: "120px" },
		);

		function vigiar(raiz: ParentNode) {
			for (const el of raiz.querySelectorAll<HTMLElement>(SELETOR)) observador.observe(el);
		}
		vigiar(document);

		/*
		 * O que entra DEPOIS. O ímã mora no layout, que não remonta ao trocar de
		 * página: sem isto, as formas da página seguinte — e o herói, quando se
		 * volta para a home — nunca entrariam na conta. Observar o mesmo
		 * elemento duas vezes não faz nada, então não há o que desduplicar.
		 */
		const mutacoes = new MutationObserver(lista => {
			for (const m of lista) {
				for (const no of m.addedNodes) {
					if (!(no instanceof HTMLElement)) continue;
					if (no.matches(SELETOR)) observador.observe(no);
					vigiar(no);
				}
			}
		});
		mutacoes.observe(document.body, { childList: true, subtree: true });

		/** O deslocamento do ímã, na peça e no par dela. */
		function deslocar(a: Alvo, valor: string) {
			a.el.style.translate = valor;
			if (a.eco) a.eco.style.translate = valor;
		}

		function acordar() {
			if (quadro === 0) quadro = requestAnimationFrame(passo);
		}

		function passo(agora: number) {
			quadro = 0;
			// Quantos quadros de 60 Hz se passaram. O teto evita o salto depois
			// de uma aba que ficou em segundo plano.
			const dt = ultimo ? Math.min(3, Math.max(0.25, (agora - ultimo) / QUADRO)) : 1;
			ultimo = agora;
			let mexendo = false;

			/*
			 * LER TUDO, DEPOIS ESCREVER TUDO. Intercalar `getBoundingClientRect`
			 * com escrita de estilo faz o navegador recalcular o layout a cada
			 * peça — com quinze peças são quinze layouts por quadro em vez de um.
			 */
			const leituras: { a: Alvo; dx: number; dy: number }[] = [];
			for (const a of alvos.values()) {
				// Sem cursor não há distância a medir: só o toque gira a peça.
				if (!temCursor) {
					leituras.push({ a, dx: 1e4, dy: 1e4 });
					continue;
				}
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
				if (girar(a, d, dt)) mexendo = true;
				if (!temCursor) continue;
				// Gota no meio da troca: fica onde está até a troca acabar.
				if (a.el.hasAttribute("data-indo")) continue;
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
						deslocar(a, "");
					}
				} else {
					mexendo = true;
					deslocar(a, `${a.x.toFixed(2)}px ${a.y.toFixed(2)}px`);
				}
			}

			if (mexendo) quadro = requestAnimationFrame(passo);
			else ultimo = 0;
		}

		/** Avança o giro de uma peça. Devolve se ela ainda está girando. */
		function girar(a: Alvo, d: number, dt: number): boolean {
			if (a.sentido === 0 || !a.corpo) return false;
			const q = d < RAIO ? 1 - d / RAIO : 0;
			const pedido = (GIRO_MAXIMO * q * q * q) / a.massa;

			// A velocidade no sentido da peça. Sobe depressa até o que o
			// ponteiro pede; acima disso, só o atrito a consome.
			let v = a.w * a.sentido;
			if (pedido > v) v += (pedido - v) * (1 - Math.pow(1 - PEGA, dt));
			else v = Math.max(pedido, v * Math.pow(ATRITO, dt));
			if (pedido === 0 && v < GIRO_PARADO) v = 0;

			a.w = v * a.sentido;
			if (v === 0) return false;
			// O resto da divisão é invisível — 360° é a mesma pose — e impede o
			// número de crescer sem fim numa aba aberta o dia inteiro.
			a.ang = (a.ang + a.w * dt) % 360;
			a.corpo.style.transform = `rotate(${a.ang.toFixed(2)}deg)`;
			return true;
		}

		/*
		 * O TOQUE. A peça está atrás do conteúdo e sem `pointer-events`, então
		 * ela nunca recebe o clique: quem recebe é a página, e aqui se confere
		 * se o ponto caiu em cima de alguma peça que gira. `click`, e não
		 * `pointerdown`, para que rolar a página com o dedo em cima de uma peça
		 * não conte como toque.
		 */
		function tocou(e: MouseEvent) {
			let achou = false;
			for (const el of document.querySelectorAll<HTMLElement>(".lj-forma[data-gira]")) {
				const r = el.getBoundingClientRect();
				if (r.width === 0) continue; // `longe`, escondida no celular
				if (
					e.clientX >= r.left - ALCANCE_DO_TOQUE &&
					e.clientX <= r.right + ALCANCE_DO_TOQUE &&
					e.clientY >= r.top - ALCANCE_DO_TOQUE &&
					e.clientY <= r.bottom + ALCANCE_DO_TOQUE
				) {
					const a = alvoDe(el);
					a.w += (IMPULSO / a.massa) * a.sentido;
					achou = true;
				}
			}
			if (achou) acordar();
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

		document.addEventListener("click", tocou);
		if (temCursor) {
			janela.addEventListener("pointermove", moveu, { passive: true });
			document.addEventListener("pointerleave", saiu);
			// Rolar muda a distância sem o ponteiro se mexer: sem isto a peça
			// que entra por baixo do cursor só reage no próximo tremor do mouse.
			janela.addEventListener("scroll", acordar, { passive: true });
		}

		return () => {
			document.removeEventListener("click", tocou);
			janela.removeEventListener("pointermove", moveu);
			document.removeEventListener("pointerleave", saiu);
			janela.removeEventListener("scroll", acordar);
			observador.disconnect();
			mutacoes.disconnect();
			if (quadro) cancelAnimationFrame(quadro);
			for (const a of alvos.values()) {
				deslocar(a, "");
				if (a.corpo) a.corpo.style.transform = "";
			}
		};
	}, []);

	return null;
}
