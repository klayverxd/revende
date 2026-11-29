"use client";

/**
 * Card de produto — o objeto que mais se repete na página.
 *
 * A peça fica num palco com sombra no chão: é o card que dá a profundidade,
 * não uma moldura. Ao pressionar, o card afunda 2 px e a peça sobe 4 px e gira
 * um pouco — a sensação é de pegar o objeto, e funciona igual no toque e no
 * mouse, porque é `:active` e não `:hover`.
 *
 * Esgotado não usa filtro de cor (filtro em elemento grande é caro no
 * celular): a peça é impressa em cinza, que na oficina quer dizer exatamente
 * isso — acabou o filamento daquela cor.
 */
import { memo, useCallback, useState } from "react";
import { preco, type Produto } from "@/dados/catalogo";
import { Botao } from "./botao";
import { usePulo } from "./ganchos";
import { Peca } from "./pecas";

/** Cinza de "sem filamento", usado no estado esgotado. */
const CINZA_ESGOTADO = "#b6bccb";

interface PropsCartao {
	produto: Produto;
	aoAdicionar: (produto: Produto) => void;
	/** Força o estado pressionado — só a vitrine de estados usa. */
	pressionado?: boolean;
}

export const Cartao = memo(function Cartao({ produto, aoAdicionar, pressionado }: PropsCartao) {
	const [cliques, setCliques] = useState(0);
	const reagindo = usePulo(cliques);

	const adicionar = useCallback(() => {
		setCliques(c => c + 1);
		aoAdicionar(produto);
	}, [aoAdicionar, produto]);

	const desconto =
		produto.precoDe && produto.precoDe > produto.preco
			? Math.round((1 - produto.preco / produto.precoDe) * 100)
			: 0;

	return (
		<article className={`p3-cartao-caixa${pressionado ? " p3-forcado" : ""}`}>
			<span className="p3-cartao-sombra" aria-hidden="true" />
			<div className="p3-cartao">
				<div className={`p3-palco${reagindo ? " p3-palco-pulou" : ""}`}>
					<Peca
						produto={produto.id}
						cor={produto.esgotado ? CINZA_ESGOTADO : produto.cores[0]}
						className="p3-palco-peca"
					/>
					{desconto > 0 && !produto.esgotado && <span className="p3-selo p3-selo-promo">−{desconto}%</span>}
					{produto.esgotado && <span className="p3-selo p3-selo-fora">Esgotado</span>}
				</div>

				<div className="p3-cartao-texto">
					<p className="p3-cartao-cat">{produto.categoria}</p>
					<h3 className="p3-cartao-nome">{produto.nome}</h3>
					<p className="p3-cartao-preco">
						{desconto > 0 && produto.precoDe !== null && (
							<span className="p3-preco-de">{preco(produto.precoDe)}</span>
						)}
						<strong>{preco(produto.preco)}</strong>
					</p>
					<p className="p3-cartao-prazo">Fica pronto em {produto.prazo}</p>
				</div>

				<Botao
					largo
					tom="acao"
					onClick={adicionar}
					desabilitado={produto.esgotado}
					estufando={reagindo}
					rotulo={produto.esgotado ? undefined : `Adicionar ${produto.nome} ao carrinho`}
				>
					{produto.esgotado ? "Esgotado" : "Adicionar"}
				</Botao>
			</div>
		</article>
	);
});
