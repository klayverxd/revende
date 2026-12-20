"use client";

import { useState } from "react";
import { preco, type Produto } from "@/dados/catalogo";
import { ArteProduto, IconeCarrinho, IconeCheque, NOME_DA_COR, tintaSobre } from "./arte";
import { usePressionado } from "./ganchos";

/**
 * Trecho da página de produto: só o bastante para julgar a direção —
 * arte grande, seletor de cor em amostras redondas de filamento, ficha curta
 * e o botão de adicionar.
 *
 * A troca de cor repinta a arte com transição; o disco escolhido cresce e
 * ganha a sombra sólida da direção. Cada alvo de toque tem 44x44px.
 */
export function TrechoProduto({
	produto,
	aoAdicionar,
}: {
	produto: Produto;
	aoAdicionar: (produto: Produto) => void;
}) {
	const [cor, setCor] = useState(produto.cores[0]);
	const botao = usePressionado();

	return (
		<section id="produto" className="br-casca br-secao">
			<p className="br-olho br-secao__olho">Página de produto</p>
			<div className="br-detalhe">
				<div className="br-detalhe__arte camadas">
					<ArteProduto id={produto.id} cor={cor} />
					<span className="br-selo br-detalhe__selo br-enfeite">Sai em {produto.prazo}</span>
				</div>

				<div className="br-detalhe__info">
					<h2 className="br-titulo br-titulo--bloco">{produto.nome}</h2>
					<p className="br-detalhe__preco">{preco(produto.preco)}</p>
					<p className="br-apoio">{produto.descricao}</p>

					<p className="br-olho br-detalhe__rotulo">
						Cor do filamento: {NOME_DA_COR[cor] ?? cor}
					</p>
					<div className="br-cores" role="radiogroup" aria-label="Cor do filamento">
						{produto.cores.map(c => (
							<button
								key={c}
								type="button"
								role="radio"
								aria-checked={c === cor}
								aria-label={NOME_DA_COR[c] ?? c}
								className="br-cor"
								onClick={() => setCor(c)}
							>
								<span className="br-cor__disco" style={{ backgroundColor: c }}>
									{c === cor && (
										<span style={{ color: tintaSobre(c), display: "grid" }}>
											<IconeCheque />
										</span>
									)}
								</span>
							</button>
						))}
					</div>

					<dl className="br-ficha">
						<div className="br-ficha__item">
							<dt className="br-ficha__chave">Prazo</dt>
							<dd className="br-ficha__valor">{produto.prazo}</dd>
						</div>
						<div className="br-ficha__item">
							<dt className="br-ficha__chave">Medidas</dt>
							<dd className="br-ficha__valor">{produto.medidas}</dd>
						</div>
						<div className="br-ficha__item">
							<dt className="br-ficha__chave">Material</dt>
							<dd className="br-ficha__valor">PLA</dd>
						</div>
						<div className="br-ficha__item">
							<dt className="br-ficha__chave">Feito</dt>
							<dd className="br-ficha__valor">Aqui em casa</dd>
						</div>
					</dl>

					<button
						type="button"
						className="br-botao br-botao--marca br-botao--largo br-elev br-detalhe__acao"
						data-pressionado={botao.pressionado ? "true" : undefined}
						onClick={() => aoAdicionar(produto)}
						{...botao.manipuladores}
					>
						<IconeCarrinho />
						Adicionar ao carrinho
					</button>
				</div>
			</div>
		</section>
	);
}
