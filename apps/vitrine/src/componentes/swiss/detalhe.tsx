"use client";

import { useState, type CSSProperties } from "react";
import { preco, type Produto } from "@/dados/catalogo";
import { Peca } from "./arte";
import { desconto, nomeDaCor, usePressionado } from "./ganchos";

/**
 * Trecho da página de produto.
 *
 * O seletor de cor é o lugar onde a cor volta a ser informação: cada disco é
 * um carretel de filamento, com as voltas desenhadas, e o nome da cor escolhida
 * aparece escrito ao lado — cor nunca é o único sinal. A peça troca de cor com
 * transição curta.
 *
 * A ficha técnica é uma tabela de verdade, alinhada à esquerda, com números
 * tabulares: prazo, medidas e altura de camada são o que o cliente pergunta
 * no WhatsApp antes de fechar.
 */
export function TrechoProduto({
	produto,
	aoAdicionar,
}: {
	produto: Produto;
	aoAdicionar: (produto: Produto) => void;
}) {
	const [cor, setCor] = useState(produto.cores[0]);
	const { pressionado, manipuladores } = usePressionado();
	const promo = produto.precoDe !== null && produto.precoDe > produto.preco;

	return (
		<section className="sw-faixa sw-regua">
			<div className="sw-grade sw-bloco">
				<div className="sw-cel sw-tudo sw-ficha__cabeca">
					<span className="sw-rotulo sw-rotulo--tinta sw-indice">Produto 01</span>
					<span className="sw-rotulo">Trecho da página</span>
				</div>

				<div className="sw-cel sw-ficha__coluna-arte">
					<div className="sw-ficha__arte">
						<Peca produtoId={produto.id} cor={cor} className="sw-ficha__peca" />
					</div>
				</div>

				<div className="sw-cel sw-ficha__coluna-texto">
					<h2 className="sw-ficha__nome">{produto.nome}</h2>

					<p className="sw-ficha__precos sw-num">
						<span className="sw-ficha__preco">{preco(produto.preco)}</span>
						{promo && produto.precoDe ? (
							<>
								<span className="sw-preco--de">{preco(produto.precoDe)}</span>
								<span className="sw-selo sw-selo--promo sw-num">
									−{desconto(produto.preco, produto.precoDe)}%
								</span>
							</>
						) : null}
					</p>

					<p className="sw-corpo sw-ficha__descricao">{produto.descricao}</p>

					<div className="sw-ficha__cores">
						<div className="sw-ficha__cores-cabeca">
							<span className="sw-rotulo sw-rotulo--tinta">Cor do filamento</span>
							<span className="sw-ficha__cor-nome">{nomeDaCor(cor)}</span>
						</div>

						<div className="sw-cores" role="group" aria-label="Cor do filamento">
							{produto.cores.map(c => (
								<AmostraCor
									key={c}
									cor={c}
									ativa={c === cor}
									aoEscolher={() => setCor(c)}
								/>
							))}
						</div>
					</div>

					<table className="sw-tabela">
						<tbody>
							<tr>
								<th scope="row">Categoria</th>
								<td>{produto.categoria}</td>
							</tr>
							<tr>
								<th scope="row">Medidas</th>
								<td className="sw-num">{produto.medidas}</td>
							</tr>
							<tr>
								<th scope="row">Prazo</th>
								<td className="sw-num">{produto.prazo}</td>
							</tr>
							<tr>
								<th scope="row">Altura de camada</th>
								<td className="sw-num">0,16 mm</td>
							</tr>
						</tbody>
					</table>

					<div className="sw-ficha__acao">
						<button
							type="button"
							className="sw-botao sw-botao--largo"
							data-pressionado={pressionado}
							onClick={() => aoAdicionar(produto)}
							{...manipuladores}
						>
							Adicionar — {preco(produto.preco)}
						</button>
					</div>
				</div>
			</div>
		</section>
	);
}

function AmostraCor({
	cor,
	ativa,
	aoEscolher,
}: {
	cor: string;
	ativa: boolean;
	aoEscolher: () => void;
}) {
	const { pressionado, manipuladores } = usePressionado();

	return (
		<button
			type="button"
			className="sw-cor"
			aria-pressed={ativa}
			data-pressionado={pressionado}
			onClick={aoEscolher}
			style={{ "--sw-cor-valor": cor } as CSSProperties}
			{...manipuladores}
		>
			<span className="sw-cor__disco" />
			<span className="sw-so-leitor">{nomeDaCor(cor)}</span>
		</button>
	);
}
