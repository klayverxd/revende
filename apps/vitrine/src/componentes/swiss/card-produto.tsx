"use client";

import { preco, type Produto } from "@/dados/catalogo";
import { Peca } from "./arte";
import { desconto, usePressionado } from "./ganchos";

/**
 * Card de produto.
 *
 * Sem caixa, sem sombra, sem canto: o que delimita o produto é a régua de cima
 * e a coluna da grade. O card inteiro é o alvo de toque — mais fácil no polegar
 * do que um botãozinho —, e o estado pressionado vale por hover.
 *
 * Os quatro estados se distinguem sem inventar cor nova:
 *   normal       nome, preço e a ação em azul;
 *   pressionado  a peça recua um fio e o azul escurece;
 *   promoção     selo preto invertido com o desconto, preço antigo riscado;
 *   esgotado     a peça esmaece, o azul some. Sem cor porque não há ação.
 */
export function CardProduto({
	produto,
	indice,
	aoAdicionar,
	forcarPressionado = false,
	marcarCampanha = false,
}: {
	produto: Produto;
	indice: number;
	aoAdicionar: (produto: Produto) => void;
	forcarPressionado?: boolean;
	marcarCampanha?: boolean;
}) {
	const { pressionado, manipuladores } = usePressionado();
	const promo = produto.precoDe !== null && produto.precoDe > produto.preco;

	return (
		<button
			type="button"
			className={`sw-card${produto.esgotado ? " sw-card--esgotado" : ""}`}
			data-pressionado={pressionado || forcarPressionado}
			disabled={produto.esgotado}
			onClick={() => aoAdicionar(produto)}
			{...manipuladores}
		>
			<span className="sw-card__topo">
				<span className="sw-rotulo sw-indice">
					{String(indice).padStart(2, "0")}
				</span>
				{produto.esgotado ? (
					<span className="sw-selo sw-selo--esgotado">Esgotado</span>
				) : promo && produto.precoDe ? (
					<span className="sw-selo sw-selo--promo sw-num">
						−{desconto(produto.preco, produto.precoDe)}%
					</span>
				) : marcarCampanha ? (
					<span className="sw-selo sw-selo--campanha">Da data</span>
				) : (
					<span className="sw-rotulo">{produto.categoria}</span>
				)}
			</span>

			<span className="sw-card__arte">
				<Peca produtoId={produto.id} cor={produto.esgotado ? "#8a8780" : produto.cores[0]} />
			</span>

			<span className="sw-card__nome">{produto.nome}</span>
			<span className="sw-card__meta">{produto.prazo}</span>

			<span className="sw-card__precos sw-num">
				<span className="sw-preco">{preco(produto.preco)}</span>
				{promo && produto.precoDe ? (
					<span className="sw-preco--de">{preco(produto.precoDe)}</span>
				) : null}
			</span>

			<span
				className={`sw-card__acao${produto.esgotado ? " sw-card__acao--morta" : ""}`}
			>
				{produto.esgotado ? "Volta em breve" : "Adicionar"}
			</span>
		</button>
	);
}
