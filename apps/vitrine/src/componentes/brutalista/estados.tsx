"use client";

import { produtoPorId, type Produto } from "@/dados/catalogo";
import { CardProduto } from "./card-produto";

const ESTADOS = [
	{ rotulo: "Normal", id: "cortador-estrela", fixar: false },
	{ rotulo: "Pressionado / hover", id: "porta-caneta-geek", fixar: true },
	{ rotulo: "Promoção", id: "carimbo-logo", fixar: false },
	{ rotulo: "Esgotado", id: "letreiro-mesa", fixar: false },
] as const;

/**
 * Os quatro estados do card lado a lado, para o dono comparar sem precisar
 * caçar cada um pela página. O estado pressionado fica travado: no celular
 * ele é o substituto do hover e precisa ser visto parado.
 */
export function Estados({ aoAdicionar }: { aoAdicionar: (produto: Produto) => void }) {
	return (
		<section className="br-secao">
			<div className="br-casca">
				<p className="br-olho br-secao__olho">Card de produto</p>
				<h2 className="br-titulo br-titulo--bloco">Os quatro estados</h2>
			</div>

			<div className="br-casca">
				<div className="trilho br-trilho-casca br-estados">
					{ESTADOS.map(e => {
						const produto = produtoPorId(e.id);
						if (!produto) return null;
						return (
							<div key={e.rotulo} className="br-estado">
								<span className="br-estado__rotulo">{e.rotulo}</span>
								<CardProduto
									produto={produto}
									aoAdicionar={aoAdicionar}
									noTrilho
									fixarPressionado={e.fixar}
								/>
							</div>
						);
					})}
				</div>
			</div>
		</section>
	);
}
