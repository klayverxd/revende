"use client";

import Link from "next/link";
import {
	percentualOff,
	preco,
	precoOuConsulta,
	ROTULO_DISPONIBILIDADE,
	type Disponibilidade,
	type Produto,
} from "@/dados/loja";
import { Mais } from "./arte";
import { useCarrinho } from "./carrinho";
import { FotoPeca } from "./foto";

/** O selo de "quando chega". Cor e texto juntos — a cor sozinha não informa. */
export function SeloEntrega({
	estado,
	className = "",
}: {
	estado: Disponibilidade;
	className?: string;
}) {
	return (
		<span className={`lj-entrega ${className}`} data-estado={estado}>
			{ROTULO_DISPONIBILIDADE[estado].curto}
		</span>
	);
}

/**
 * O cartão de produto.
 *
 * Um cartão tem duas ações: abrir a ficha e jogar no carrinho. Botão dentro
 * de link é HTML inválido e no celular o toque vira loteria — então o link
 * é só o nome do produto, esticado por cima do cartão inteiro com
 * `.lj-estica`, e o `+` fica acima dele pelo `z-index`. Quem usa leitor de
 * tela ouve "Chaveiro com nome, link" e "Adicionar ao carrinho, botão", que
 * é exatamente o que são.
 */
export function Cartao({ produto }: { produto: Produto }) {
	const { adicionar } = useCarrinho();
	const off = percentualOff(produto);

	return (
		<article className="lj-cartao">
			<div className="relative">
				{off !== null && <span className="lj-selo">-{off}%</span>}
				<div className="lj-palco camadas">
					{/*
					 * Duas colunas no celular, até quatro no desktop, e 170px no
					 * trilho — o maior desses é o que a foto precisa cobrir.
					 */}
					<FotoPeca
						produto={produto}
						sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 300px"
					/>
				</div>
				<button
					type="button"
					className="lj-mais"
					onClick={() => adicionar(produto)}
					aria-label={`Adicionar ${produto.nome} ao carrinho`}
				>
					<Mais tamanho={20} />
				</button>
			</div>

			<div className="lj-cartao-texto">
				<SeloEntrega estado={produto.disponibilidade} className="self-start" />
				<h3 className="lj-cartao-nome">
					<Link href={`/produto/${produto.id}`} className="lj-estica">
						{produto.nome}
					</Link>
				</h3>
				<div className="lj-precos">
					<span className={produto.preco === null ? "lj-preco lj-preco-consulta" : "lj-preco"}>
						{precoOuConsulta(produto.preco)}
					</span>
					{produto.precoDe !== null && (
						<span className="lj-preco-de">{preco(produto.precoDe)}</span>
					)}
				</div>
			</div>
		</article>
	);
}

/** A versão de trilho: o mesmo cartão, com largura fixa para o scroll-snap. */
export function CartaoTrilho({ produto }: { produto: Produto }) {
	return (
		<div className="lj-item-trilho">
			<Cartao produto={produto} />
		</div>
	);
}
