"use client";

import { preco, type Produto } from "@/dados/catalogo";
import { ArteProduto } from "./ArteProduto";

const TONS = ["var(--rp-tom-1)", "var(--rp-tom-2)", "var(--rp-tom-3)"];

function desconto(p: Produto): number | null {
	if (!p.precoDe || p.precoDe <= p.preco) return null;
	return Math.round((1 - p.preco / p.precoDe) * 100);
}

/**
 * O card da direção: arte em arco, preço em display e o botão de adicionar
 * sempre azul — a cor de ação não muda com a estação nem com o tom do card.
 *
 * `pressionado` existe para a amostra conseguir mostrar o estado parado, lado
 * a lado com os outros. No uso real quem dispara é `:active` (toque) e, só
 * como extra, o `:hover` do desktop.
 */
export function CardProduto({
	produto,
	tom = 0,
	pressionado = false,
	onAdicionar,
}: {
	produto: Produto;
	tom?: number;
	pressionado?: boolean;
	onAdicionar: (produto: Produto, cor: string) => void;
}) {
	const off = desconto(produto);
	const corPadrao = produto.cores[0] ?? "#1e56d6";
	const fundo = TONS[tom % TONS.length];

	return (
		<article
			className="rp-cartao rp-reage flex h-full flex-col overflow-hidden"
			data-pressionado={pressionado ? "sim" : undefined}
		>
			{/*
			  Sem `rp-grao` aqui de propósito: o grão usa `mix-blend-mode`, que cria
			  uma camada de composição por elemento. Numa grade de seis cards isso
			  custa caro no celular e quase não aparece em 155px — a textura que
			  importa no card é a das linhas de camada, logo abaixo.
			*/}
			<div
				className="rp-arco relative m-2 mb-0 overflow-hidden"
				style={{ backgroundColor: fundo }}
			>
				<div className="camadas absolute inset-0" aria-hidden="true" />
				<ArteProduto
					produtoId={produto.id}
					cor={corPadrao}
					fundo={fundo}
					className={`relative block w-full ${produto.esgotado ? "opacity-45" : ""}`}
				/>

				{off !== null && !produto.esgotado && (
					<span
						className="rp-etiqueta rp-pilula absolute left-2 top-2 px-2.5 py-1 text-[0.6875rem]"
						style={{ backgroundColor: "var(--rp-mostarda)", color: "var(--rp-tinta)" }}
					>
						−{off}%
					</span>
				)}

				{produto.esgotado && (
					<span
						className="rp-etiqueta rp-pilula absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap px-3 py-1.5 text-[0.6875rem]"
						style={{ backgroundColor: "var(--rp-papel)", color: "var(--rp-tinta)" }}
					>
						Esgotado
					</span>
				)}
			</div>

			<div className="flex flex-1 flex-col px-3 pb-3 pt-2.5">
				<p
					className="rp-etiqueta text-[0.6875rem]"
					style={{ color: "var(--rp-laranja-tinta)" }}
				>
					{produto.ocasiao}
				</p>
				<h3 className="mt-1 text-[0.9375rem] font-semibold leading-snug">{produto.nome}</h3>

				<div className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-2">
					<span className="rp-display text-[1.375rem]">{preco(produto.preco)}</span>
					{produto.precoDe && (
						<span
							className="text-sm line-through"
							style={{ color: "var(--rp-tinta-suave)" }}
						>
							{preco(produto.precoDe)}
						</span>
					)}
				</div>

				<button
					type="button"
					disabled={produto.esgotado}
					onClick={() => onAdicionar(produto, corPadrao)}
					className={`rp-botao mt-2.5 w-full ${
						produto.esgotado ? "rp-botao-contorno" : "rp-botao-acao"
					}`}
					aria-label={
						produto.esgotado
							? `${produto.nome} está esgotado`
							: `Adicionar ${produto.nome} ao carrinho`
					}
				>
					{produto.esgotado ? "Esgotado" : "Adicionar"}
				</button>
			</div>
		</article>
	);
}
