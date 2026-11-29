"use client";

import { preco, type Produto } from "@/dados/catalogo";
import { ArteProduto } from "./arte";
import { Mais } from "./fio";

/**
 * O cartão de produto.
 *
 * Minimalista de verdade: peça, nome, preço. Sem selo de frete, sem estrelas,
 * sem badge de categoria. O único elemento colorido é o botão de adicionar, e
 * ele só ganha cor quando o dedo encosta — é a cor no ponto exato.
 *
 * `pressionado` existe para a vitrine de estados mostrar o toque numa página
 * parada; no uso normal quem manda é `:active` e `:hover`.
 */
export function CartaoProduto({
	produto,
	aoAdicionar,
	pressionado = false,
}: {
	produto: Produto;
	aoAdicionar: (p: Produto) => void;
	pressionado?: boolean;
}) {
	const promocao = produto.precoDe !== null && produto.precoDe > produto.preco;
	const desconto = promocao
		? Math.round((1 - produto.preco / (produto.precoDe as number)) * 100)
		: 0;

	return (
		<article
			className="mi-cartao"
			data-press={pressionado ? "1" : undefined}
			data-esgotado={produto.esgotado ? "1" : undefined}
		>
			<div className="mi-tile camadas">
				<ArteProduto id={produto.id} />

				{promocao && !produto.esgotado && (
					<span className="mi-selo">−{desconto}%</span>
				)}

				{produto.esgotado ? (
					<span className="mi-veu">Esgotado</span>
				) : (
					<button
						type="button"
						className="mi-mais"
						onClick={() => aoAdicionar(produto)}
						aria-label={`Adicionar ${produto.nome} ao carrinho`}
					>
						<Mais />
					</button>
				)}
			</div>

			<div>
				<h3 className="mi-h3">{produto.nome}</h3>
				<p className="mi-precos mt-1">
					{promocao && <s className="mi-de">{preco(produto.precoDe as number)}</s>}
					<span className="mi-preco">{preco(produto.preco)}</span>
				</p>
				<p className="mi-medida mt-0.5">
					{produto.esgotado ? "Volta em breve" : produto.prazo}
				</p>
			</div>
		</article>
	);
}
