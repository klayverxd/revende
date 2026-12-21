"use client";

import Link from "next/link";
import {
	percentualOff,
	preco,
	ROTULO_DISPONIBILIDADE,
	type Disponibilidade,
	type Produto,
} from "@/dados/loja";
import { BotaoMais } from "./botao-mais";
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
 *
 * O cartão mostra SÓ A EXCEÇÃO (usuário, 2026-12-20). Quase tudo é feito
 * sob encomenda e quase nada tem preço no site, e "Sob encomenda" + "Sob
 * consulta" em todo cartão ocupavam mais espaço e chamavam mais atenção que
 * o nome da peça. Selo que aparece em todos não ajuda a escolher nenhum.
 * Então o selo de entrega só aparece quando a peça foge da regra (pronta ou
 * na impressora), e a linha do preço só existe quando há preço. "Tudo feito
 * sob encomenda" é dito uma vez, na fita do topo.
 */
export function Cartao({ produto }: { produto: Produto }) {
	const off = percentualOff(produto);

	return (
		<article className="lj-cartao">
			<div className="relative">
				{off !== null && <span className="lj-selo">-{off}%</span>}
				<div className="lj-palco camadas">
					{/*
					 * Duas colunas no celular, até quatro no desktop, e 170px no
					 * trilho — o maior desses é o que a foto precisa cobrir.
					 *
					 * No celular a coluna NÃO é meia tela: o recuo da página e o
					 * vão entre as colunas comem 32px de cada cartão (170px numa
					 * tela de 412). Com "50vw", um celular de densidade 2 pedia a
					 * foto de 640px para mostrar 340 pixels de verdade.
					 */}
					<FotoPeca
						produto={produto}
						sizes="(max-width: 639px) calc(50vw - 32px), (max-width: 1023px) 33vw, 300px"
					/>
				</div>
				<BotaoMais produto={produto} />
			</div>

			<div className="lj-cartao-texto">
				{produto.disponibilidade !== "SOB_ENCOMENDA" && (
					<SeloEntrega estado={produto.disponibilidade} className="self-start" />
				)}
				<h3 className="lj-cartao-nome">
					<Link href={`/produto/${produto.id}`} className="lj-estica">
						{produto.nome}
					</Link>
				</h3>
				{produto.preco !== null && (
					<div className="lj-precos">
						<span className="lj-preco">{preco(produto.preco)}</span>
						{produto.precoDe !== null && (
							<span className="lj-preco-de">{preco(produto.precoDe)}</span>
						)}
					</div>
				)}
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
