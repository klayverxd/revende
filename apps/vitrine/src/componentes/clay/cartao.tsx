"use client";

import { useState, type CSSProperties } from "react";
import { preco, type Produto } from "@/dados/catalogo";
import { PecaDeBarro, palcoDoProduto } from "./arte";

interface CartaoProps {
	produto: Produto;
	onAdicionar: (produto: Produto) => void;
	/** Força o estado afundado — serve ao quadro dos quatro estados. */
	pressionadoFixo?: boolean;
	className?: string;
}

/**
 * Cartão de produto em massinha.
 *
 * O que sustenta o WCAG AA aqui, e não a sombra:
 * - o contorno de 1,5px do cartão (define a forma mesmo com a sombra apagada);
 * - o botão "Adicionar", que tem borda de 2px escura e texto em 16px;
 * - o preço e o nome em `--barro-tinta`, que dá 16,3:1 sobre a superfície;
 * - os selos de promoção e de esgotado, que são cor **e** palavra.
 *
 * O estado pressionado existe para o toque: a massinha afunda (sombra interna
 * invertida) sem depender de hover, que no celular não existe.
 */
export function CartaoProduto({
	produto,
	onAdicionar,
	pressionadoFixo = false,
	className,
}: CartaoProps) {
	const [tocando, setTocando] = useState(false);
	const [comprimindo, setComprimindo] = useState(false);
	const pressionado = pressionadoFixo || tocando;

	function adicionar() {
		setComprimindo(true);
		window.setTimeout(() => setComprimindo(false), 280);
		onAdicionar(produto);
	}

	return (
		<article
			className={`barro-cartao p-3 ${className ?? ""}`}
			data-pressionado={pressionado ? "sim" : "nao"}
			data-esgotado={produto.esgotado ? "sim" : "nao"}
			onPointerDown={() => setTocando(true)}
			onPointerUp={() => setTocando(false)}
			onPointerCancel={() => setTocando(false)}
			onPointerLeave={() => setTocando(false)}
		>
			<div
				className="barro-palco relative"
				style={{ "--massa-palco": palcoDoProduto(produto.id) } as CSSProperties}
			>
				<div className="camadas barro-camadas" />
				<PecaDeBarro produtoId={produto.id} cor={produto.cores[0] ?? "#1e56d6"} className="relative block w-full" />
				{(produto.precoDe !== null || produto.esgotado) && (
					<div className="absolute left-2 top-2 flex flex-col items-start gap-1">
						{produto.esgotado ? (
							<span className="barro-selo barro-selo-esgotado">Esgotado</span>
						) : (
							<span className="barro-selo barro-selo-promo">Promoção</span>
						)}
					</div>
				)}
			</div>

			<div className="mt-3 flex flex-1 flex-col gap-1">
				<p className="t-2 text-[13px] font-semibold uppercase tracking-wide">
					{produto.categoria}
				</p>
				<h3 className="t-1 text-[17px] leading-snug">{produto.nome}</h3>
				<p className="t-2 text-[14px]">Pronto em {produto.prazo}</p>

				<p className="mt-1 flex flex-wrap items-baseline gap-x-2">
					{produto.precoDe !== null && (
						<span className="t-2 text-[14px] line-through">{preco(produto.precoDe)}</span>
					)}
					<strong className="t-1 text-[19px] font-bold">{preco(produto.preco)}</strong>
				</p>
			</div>

			<button
				type="button"
				className={`barro-botao barro-botao-pequeno ${produto.esgotado ? "" : "barro-botao-tema"} ${
					comprimindo ? "barro-comprimindo" : ""
				} mt-3 w-full`}
				data-pressionado={pressionadoFixo && !produto.esgotado ? "sim" : undefined}
				disabled={produto.esgotado}
				onClick={adicionar}
			>
				{produto.esgotado ? "Esgotado" : "Adicionar"}
				<span className="sr-only"> — {produto.nome}</span>
			</button>
		</article>
	);
}
