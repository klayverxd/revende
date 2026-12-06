"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Seta } from "./arte";

/**
 * O carrossel com aviso de que tem mais coisa para o lado.
 *
 * ────────────────────────────────────────────────────────────────────────────
 * POR QUE ELE EXISTE. O trilho sempre teve uma pista só: o último cartão
 * cortado na borda. Em teoria basta — é o que todo app de celular faz. Na
 * prática o usuário olhou o site no desktop e não viu que havia mais produto,
 * e com razão: no desktop ninguém arrasta por reflexo, o corte pode parecer
 * um erro de layout em vez de um convite, e não há barra de rolagem visível
 * (o trilho a esconde de propósito, senão ela desenha uma linha cinza debaixo
 * de cada fileira de produto).
 *
 * A RESPOSTA É DIFERENTE POR APARELHO, porque o gesto é diferente:
 *
 *   PONTEIRO (desktop) → duas SETAS. Quem tem mouse espera clicar, não
 *   arrastar. Elas aparecem só onde há para onde ir: no começo some a da
 *   esquerda, no fim some a da direita, e com tudo à vista não aparece
 *   nenhuma. Seta que não leva a lugar nenhum é pior que seta nenhuma.
 *
 *   TOQUE (celular) → uma BARRA de progresso. Arrastar já é o reflexo de
 *   quem está no celular; o que falta é saber QUANTO ainda tem. A barra diz
 *   as duas coisas de uma vez — que existe mais, e que você está no primeiro
 *   terço. Setas de 44px no celular comeriam a largura de meio cartão.
 *
 * E em ambos, o DESBOTADO na borda: o cartão não termina num corte reto, ele
 * se desfaz. É o mesmo recurso da régua de promessas.
 *
 * SEM JAVASCRIPT A PÁGINA NÃO PERDE NADA: o trilho continua rolando no dedo
 * e na roda do mouse, só sem setas nem barra. Por isso tudo aqui é adorno
 * ligado por estado, e nunca o que torna o conteúdo alcançável.
 * ────────────────────────────────────────────────────────────────────────────
 */

/** Folga de 1px: `scrollLeft` é fracionário em tela com zoom ou DPR alto. */
const FOLGA = 1;

interface Props {
	readonly children: ReactNode;
	/** Classes do invólucro — margens, no geral. */
	readonly className?: string;
	/** O que as setas movem. Lido por leitor de tela. */
	readonly rotulo?: string;
}

export function Trilho({ children, className = "", rotulo = "produtos" }: Props) {
	const pista = useRef<HTMLDivElement>(null);
	const [estado, setEstado] = useState({ rolavel: false, inicio: true, fim: false, p: 0, t: 1 });

	const medir = useCallback(() => {
		const no = pista.current;
		if (!no) return;
		const maximo = no.scrollWidth - no.clientWidth;
		setEstado({
			rolavel: maximo > FOLGA,
			inicio: no.scrollLeft <= FOLGA,
			fim: no.scrollLeft >= maximo - FOLGA,
			// A posição e o tamanho do polegar da barra, os dois entre 0 e 1.
			p: maximo > 0 ? no.scrollLeft / maximo : 0,
			t: no.scrollWidth > 0 ? no.clientWidth / no.scrollWidth : 1,
		});
	}, []);

	useEffect(() => {
		const no = pista.current;
		if (!no) return;
		medir();
		no.addEventListener("scroll", medir, { passive: true });
		/*
		 * `ResizeObserver` e não `window.resize`: o trilho também muda de
		 * tamanho quando a gaveta de filtros abre, quando a fonte termina de
		 * carregar e quando um cartão troca de altura — e nenhuma dessas
		 * dispara `resize` na janela.
		 */
		const ro = new ResizeObserver(medir);
		ro.observe(no);
		for (const filho of Array.from(no.children)) ro.observe(filho);
		return () => {
			no.removeEventListener("scroll", medir);
			ro.disconnect();
		};
	}, [medir]);

	function andar(sentido: 1 | -1) {
		const no = pista.current;
		if (!no) return;
		/*
		 * Um passo é quase uma tela, e não uma tela cheia: a sobra de 20%
		 * deixa um cartão conhecido na borda depois do salto, e é o que
		 * impede a sensação de ter pulado conteúdo.
		 */
		const passo = Math.max(160, no.clientWidth * 0.8);
		const suave = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		no.scrollBy({ left: sentido * passo, behavior: suave ? "smooth" : "auto" });
	}

	return (
		<div
			className={`lj-trilho-caixa ${className}`}
			data-rolavel={estado.rolavel ? "1" : undefined}
			data-inicio={estado.inicio ? "1" : undefined}
			data-fim={estado.fim ? "1" : undefined}
		>
			<div ref={pista} className="lj-trilho trilho">
				{children}
			</div>

			<button
				type="button"
				className="lj-trilho-seta"
				data-lado="antes"
				aria-label={`Ver os ${rotulo} anteriores`}
				onClick={() => andar(-1)}
			>
				<Seta tamanho={20} />
			</button>
			<button
				type="button"
				className="lj-trilho-seta"
				data-lado="depois"
				aria-label={`Ver mais ${rotulo}`}
				onClick={() => andar(1)}
			>
				<Seta tamanho={20} />
			</button>

			{/*
			 * A barra é desenho, não controle: quem lê com leitor de tela já
			 * recebe a lista inteira, e um "scrollbar" anunciado aqui só
			 * acrescentaria ruído ao que ele já pode percorrer item a item.
			 */}
			<div className="lj-trilho-barra" aria-hidden="true">
				<span
					style={{
						width: `${Math.max(estado.t, 0.12) * 100}%`,
						transform: `translateX(${(estado.p * (1 - Math.max(estado.t, 0.12)) * 100) / Math.max(estado.t, 0.12)}%)`,
					}}
				/>
			</div>
		</div>
	);
}
