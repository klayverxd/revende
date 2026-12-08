"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { FiltroLink, Produto, Secao } from "@/dados/loja";
import { CapaCurva, FioElo, FioFigura, Seta } from "./arte";
import { CartaoTrilho } from "./cartao";
import { Formas } from "./formas";
import { Revelar } from "./movimento";
import { Trilho } from "./trilho";

/** O link do catálogo que a seção abre — a capa e o filtro são a mesma ideia. */
export function linkDaSecao(f: FiltroLink): string {
	const params = new URLSearchParams();
	if (f.categoria) params.set("categoria", f.categoria);
	if (f.ocasiao) params.set("ocasiao", f.ocasiao);
	if (f.tema) params.set("tema", f.tema);
	if (f.disponibilidade) params.set("entrega", f.disponibilidade);
	if (f.personalizavel) params.set("personalizavel", "1");
	const texto = params.toString();
	return texto ? `/produtos?${texto}` : "/produtos";
}

/**
 * A capa divisória de uma seção.
 *
 * A figura se desenha **uma vez**, quando a capa entra na tela. O observador
 * só liga a animação: sem JavaScript, ou com `prefers-reduced-motion`, a
 * figura aparece pronta e a capa continua inteira. Decoração nunca pode
 * segurar conteúdo.
 */
export function Capa({ secao }: { secao: Secao }) {
	const [visivel, setVisivel] = useState(false);
	const alvo = useRef<HTMLElement>(null);

	useEffect(() => {
		const no = alvo.current;
		if (!no) return;
		const obs = new IntersectionObserver(
			entradas => {
				if (entradas.some(e => e.isIntersecting)) {
					setVisivel(true);
					obs.disconnect();
				}
			},
			{ threshold: 0.25 },
		);
		obs.observe(no);
		return () => obs.disconnect();
	}, []);

	return (
		<article ref={alvo} className="lj-capa" data-tema={secao.tema}>
			<div className="lj-capa-camadas camadas" aria-hidden="true" />
			<CapaCurva />
			<FioFigura tema={secao.tema} visivel={visivel} className="lj-capa-figura" />

			<div className="lj-capa-texto">
				<h2 className="lj-h2">{secao.titulo}</h2>
				<p className="mt-2 text-[1.0625rem] leading-snug">{secao.subtitulo}</p>
				<Link href={linkDaSecao(secao.filtro)} className="lj-link mt-3">
					{secao.chamada}
					<Seta />
				</Link>
			</div>
		</article>
	);
}

/**
 * Capa + carrossel. O trilho sangra até a borda da tela de propósito: um
 * cartão cortado na direita é o que diz "tem mais, arrasta" sem precisar de
 * seta nem de texto.
 */
export function SecaoProdutos({
	secao,
	lista,
	elo = true,
	ordem = 0,
}: {
	secao: Secao;
	/** As peças da seção, já resolvidas no servidor (`produtosPorIds`). */
	lista: Produto[];
	elo?: boolean;
	/** Posição na home. Só serve para alternar o arranjo do fundo. */
	ordem?: number;
}) {
	if (lista.length === 0) return null;

	/*
	 * As fileiras de produto se repetem descendo a página, e com um
	 * arranjo só a terceira denunciava a cópia: a mesma peça, no mesmo
	 * canto, três vezes. Espelhar de uma para a outra basta — o olho lê
	 * como variação, não como repetição.
	 */
	const arranjo = ordem % 2 === 0 ? "secaoB" : "secaoA";

	return (
		<section className="lj-secao lj-com-formas" data-tema={secao.tema}>
			<Formas arranjo={arranjo} />
			{elo && <FioElo className="lj-fio-tema mb-6" />}
			<div className="lj-faixa">
				<Capa secao={secao} />
			</div>
			{/*
			 * O trilho inteiro entra de uma vez, não cartão por cartão: ele
			 * rola na horizontal, e escalonar por cartão deixaria invisível
			 * tudo o que está fora da borda direita até alguém arrastar.
			 */}
			<Revelar className="mt-5">
				<Trilho>
					{lista.map(p => (
						<CartaoTrilho key={p.id} produto={p} />
					))}
				</Trilho>
			</Revelar>
		</section>
	);
}
