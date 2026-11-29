"use client";

import type { Produto } from "@/dados/catalogo";
import { CardProduto } from "./card-produto";

/**
 * Os quatro estados do card, lado a lado, com legenda numerada.
 *
 * É uma prancha de catálogo: serve ao dono comparar e, de quebra, mostra que
 * os estados se distinguem sem cor nova. O pressionado está congelado aqui de
 * propósito — no celular não dá para "ver o hover" de outro jeito.
 */
export function Estados({
	normal,
	promocao,
	esgotado,
	aoAdicionar,
}: {
	normal: Produto;
	promocao: Produto;
	esgotado: Produto;
	aoAdicionar: (produto: Produto) => void;
}) {
	const estados = [
		{ rotulo: "Normal", produto: normal, pressionado: false },
		{ rotulo: "Pressionado", produto: normal, pressionado: true },
		{ rotulo: "Promoção", produto: promocao, pressionado: false },
		{ rotulo: "Esgotado", produto: esgotado, pressionado: false },
	];

	return (
		<section className="sw-faixa sw-regua">
			<div className="sw-grade sw-bloco">
				<div className="sw-cel sw-tudo sw-secao__cabeca">
					<h2 className="sw-h3">Estados do card</h2>
					<p className="sw-corpo sw-corpo--2">
						Promoção e esgotado não ganham cor nova: o selo invertido marca o
						desconto e, no esgotado, é a ausência do azul que diz que não há ação.
					</p>
				</div>

				{estados.map((e, i) => (
					<div key={e.rotulo} className="sw-cel sw-estado">
						<div className="sw-estado__rotulo">
							<span className="sw-rotulo sw-rotulo--tinta">{e.rotulo}</span>
						</div>
						<CardProduto
							produto={e.produto}
							indice={i + 1}
							aoAdicionar={aoAdicionar}
							forcarPressionado={e.pressionado}
						/>
					</div>
				))}
			</div>
		</section>
	);
}
