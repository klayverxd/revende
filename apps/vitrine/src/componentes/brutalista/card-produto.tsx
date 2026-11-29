"use client";

import { preco, type Produto } from "@/dados/catalogo";
import { ArteProduto, IconeCarrinho } from "./arte";
import { usePressionado } from "./ganchos";

/**
 * Card de produto da direção brutalista.
 *
 * Os quatro estados pedidos moram todos aqui: normal, pressionado (que é o
 * equivalente do hover no celular), promoção e esgotado. `fixarPressionado`
 * existe só para a vitrine de estados da amostra conseguir mostrar o estado
 * parado, sem depender de alguém segurar o dedo na tela.
 */
export function CardProduto({
	produto,
	aoAdicionar,
	noTrilho = false,
	fixarPressionado = false,
}: {
	produto: Produto;
	aoAdicionar: (produto: Produto) => void;
	noTrilho?: boolean;
	fixarPressionado?: boolean;
}) {
	const card = usePressionado();
	const botao = usePressionado();

	const emPromocao = produto.precoDe !== null && produto.precoDe > produto.preco;
	const desconto = emPromocao && produto.precoDe
		? Math.round((1 - produto.preco / produto.precoDe) * 100)
		: 0;

	return (
		<article
			className={[
				"br-card",
				"br-elev",
				noTrilho ? "br-card--trilho" : "",
				produto.esgotado ? "br-card--esgotado" : "",
			]
				.filter(Boolean)
				.join(" ")}
			data-pressionado={fixarPressionado || card.pressionado ? "true" : undefined}
		>
			<a
				href="#produto"
				className="br-card__alvo"
				aria-label={`Ver ${produto.nome}`}
				{...card.manipuladores}
			>
				<div className="br-card__arte camadas">
					<div className="br-card__marcas">
						{emPromocao && <span className="br-selo br-selo--promo">-{desconto}%</span>}
						{produto.esgotado && <span className="br-selo br-selo--esgotado">Esgotado</span>}
					</div>
					{produto.esgotado && (
						<div className="br-card__veu">
							<span className="br-selo br-selo--neg">Volta em breve</span>
						</div>
					)}
					<ArteProduto id={produto.id} cor={produto.cores[0]} />
				</div>
			</a>

			<div className="br-card__corpo">
				<h3 className="br-card__nome">{produto.nome}</h3>
				<p className="br-card__meta">
					{produto.ocasiao} · {produto.prazo}
				</p>

				<div className="br-card__precos">
					<span className="br-card__preco">{preco(produto.preco)}</span>
					{emPromocao && produto.precoDe && (
						<span className="br-card__de">{preco(produto.precoDe)}</span>
					)}
				</div>

				<div className="br-card__cores" aria-hidden="true">
					{produto.cores.slice(0, 5).map(c => (
						<span key={c} className="br-card__cor" style={{ backgroundColor: c }} />
					))}
				</div>

				<button
					type="button"
					className="br-botao br-botao--marca br-card__acao br-elev"
					data-pressionado={botao.pressionado ? "true" : undefined}
					disabled={produto.esgotado}
					onClick={() => aoAdicionar(produto)}
					{...botao.manipuladores}
				>
					{produto.esgotado ? (
						"Esgotado"
					) : (
						<>
							<IconeCarrinho />
							Adicionar
						</>
					)}
				</button>
			</div>
		</article>
	);
}
