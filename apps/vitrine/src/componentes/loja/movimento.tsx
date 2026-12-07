"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/**
 * O movimento da loja.
 *
 * A folha já cuidava das microinterações (hover, toque, o `+` do cartão). O
 * que faltava era a entrada: a página chegava inteira, de uma vez, sem nada
 * contar ao olho o que olhar primeiro. É o que vive aqui.
 *
 * POR QUE NÃO O MOTION. A primeira versão disto usava `motion/react` com
 * `LazyMotion` e só o motor de transform/opacidade — e mesmo assim a home
 * saiu de 118 kB para 171 kB de JavaScript de primeira carga, em TODAS as
 * páginas, porque o provedor mora no layout. São 53 kB antes de a primeira
 * peça aparecer, num site aberto no 4G vindo do Instagram.
 *
 * Motion e GSAP ganham a conta quando há gesto, arrasto, FLIP de layout ou
 * mola interrompível. Aqui não há nada disso: é opacidade e um deslocamento
 * de 18px. Uma transição de CSS com um `IntersectionObserver` de quinze
 * linhas dá o mesmo resultado por zero byte — e a orientação das duas
 * bibliotecas (só `transform` e `opacity`, cascata curta, curva de saída
 * rápida, `prefers-reduced-motion` sempre) continua valendo e está aplicada.
 *
 * SEM JAVASCRIPT. O estado escondido só existe sob `.loja[data-anim="1"]`,
 * que o script síncrono do layout escreve antes da primeira pintura. Se o JS
 * não chegar, o atributo não existe e a página aparece inteira — num site de
 * venda, conteúdo invisível é o pior desfecho possível.
 */

/**
 * Liga a revelação quando o bloco entra na tela. Uma vez só.
 *
 * Exportado para quem tem entrada própria e não quer o deslize do `Revelar`
 * — o caminho da peça, que se desenha em vez de subir.
 */
export function useAoEntrar<T extends HTMLElement>(limiar = 0.12) {
	const alvo = useRef<T>(null);
	const [visivel, setVisivel] = useState(false);

	useEffect(() => {
		const no = alvo.current;
		if (!no) return;

		// Navegador sem observador: mostra e pronto. Decoração nunca segura
		// conteúdo.
		if (typeof IntersectionObserver === "undefined") {
			setVisivel(true);
			return;
		}

		const obs = new IntersectionObserver(
			entradas => {
				if (entradas.some(e => e.isIntersecting)) {
					setVisivel(true);
					obs.disconnect();
				}
			},
			// Um pouco antes de encostar na borda de baixo: a entrada termina
			// com o bloco já confortavelmente na tela, não depois.
			{ threshold: limiar, rootMargin: "0px 0px -6% 0px" },
		);
		obs.observe(no);
		return () => obs.disconnect();
	}, [limiar]);

	return { alvo, visivel };
}

type Tag = "div" | "section" | "ul";

interface RevelarProps {
	readonly children: ReactNode;
	readonly className?: string;
	/** Posição na cascata de irmãos; vira atraso de 70 ms por passo. */
	readonly atraso?: number;
	readonly como?: Tag;
}

/**
 * Aparece ao entrar na tela, uma vez só.
 *
 * Reaparecer a cada rolagem vira ruído em quem está procurando preço, e no
 * celular a página sobe e desce o tempo todo.
 */
export function Revelar({ children, className, atraso = 0, como = "div" }: RevelarProps) {
	const { alvo, visivel } = useAoEntrar<HTMLElement>();
	const Marca = como;

	return (
		<Marca
			ref={alvo as never}
			className={`lj-revelar ${className ?? ""}`.trim()}
			data-visivel={visivel ? "1" : undefined}
			style={atraso ? ({ "--i": atraso } as CSSProperties) : undefined}
		>
			{children}
		</Marca>
	);
}

/**
 * O mesmo, para uma lista que entra em cascata.
 *
 * O escalonamento é curto de propósito (70 ms): o suficiente para o olho ler
 * "um, depois o outro", curto demais para alguém esperar. Numa grade de 26
 * cartões, 150 ms viraria quatro segundos de espera.
 *
 * O atraso mora no FILHO, calculado pela posição — por isso não há contexto
 * nenhum entre os dois componentes.
 */
export function RevelarCascata({
	children,
	className,
	como = "div",
}: {
	readonly children: ReactNode;
	readonly className?: string;
	readonly como?: "div" | "ul";
}) {
	const { alvo, visivel } = useAoEntrar<HTMLElement>();
	const Marca = como;

	return (
		<Marca
			ref={alvo as never}
			className={`lj-cascata ${className ?? ""}`.trim()}
			data-visivel={visivel ? "1" : undefined}
		>
			{children}
		</Marca>
	);
}

/** Um filho da cascata. Precisa ser irmão direto de `RevelarCascata`. */
export function ItemCascata({
	children,
	className,
	indice = 0,
	como = "div",
}: {
	readonly children: ReactNode;
	readonly className?: string;
	/** Posição na lista: 70 ms de atraso por passo. */
	readonly indice?: number;
	readonly como?: "div" | "li";
}) {
	const Marca = como;
	return (
		<Marca className={className} style={{ "--i": indice } as CSSProperties}>
			{children}
		</Marca>
	);
}
