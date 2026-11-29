"use client";

import { preco, type Produto } from "@/dados/catalogo";
import { ArteProduto, IconeCarrinho, IconeCheque, IconeConversa } from "./arte";
import { usePressionado } from "./ganchos";

export interface LinhaCarrinho {
	produto: Produto;
	qtd: number;
}

/**
 * Barra fixa na zona do polegar: o carrinho à esquerda, a ação de pedir à
 * direita. É a única parte da página que nunca sai da tela no celular.
 *
 * O contador remonta a cada item (chave = quantidade) para a animação de pulo
 * rodar de novo. Com `prefers-reduced-motion` o global já a desliga.
 */
export function BarraInferior({
	quantidade,
	total,
	aoAbrir,
	linkPedido,
}: {
	quantidade: number;
	total: number;
	aoAbrir: () => void;
	linkPedido: string;
}) {
	const carrinho = usePressionado();
	const pedir = usePressionado();
	const vazio = quantidade === 0;

	return (
		<div className="br-barra">
			<div className="br-barra__linha">
				<button
					type="button"
					className="br-barra__carrinho br-elev"
					data-pressionado={carrinho.pressionado ? "true" : undefined}
					onClick={aoAbrir}
					aria-label={`Abrir o carrinho, ${quantidade} ${quantidade === 1 ? "item" : "itens"}`}
					{...carrinho.manipuladores}
				>
					<IconeCarrinho />
					{!vazio && (
						<span key={quantidade} className="br-contador br-pulo">
							{quantidade}
						</span>
					)}
				</button>

				{vazio ? (
					<a
						href="#mais-pedidos"
						className="br-botao br-botao--tema br-botao--largo br-elev"
						data-pressionado={pedir.pressionado ? "true" : undefined}
						{...pedir.manipuladores}
					>
						Ver os mais pedidos
					</a>
				) : (
					<a
						href={linkPedido}
						target="_blank"
						rel="noreferrer"
						className="br-botao br-botao--tema br-botao--largo br-elev"
						data-pressionado={pedir.pressionado ? "true" : undefined}
						{...pedir.manipuladores}
					>
						<IconeConversa />
						Pedir · {preco(total)}
					</a>
				)}
			</div>
		</div>
	);
}

export function GavetaCarrinho({
	aberta,
	linhas,
	total,
	linkPedido,
	aoFechar,
	aoTirar,
}: {
	aberta: boolean;
	linhas: LinhaCarrinho[];
	total: number;
	linkPedido: string;
	aoFechar: () => void;
	aoTirar: (id: string) => void;
}) {
	const pedir = usePressionado();

	return (
		<>
			{aberta && <div className="br-veu" onClick={aoFechar} aria-hidden="true" />}
			<div
				className="br-gaveta"
				data-aberta={aberta ? "true" : "false"}
				role="dialog"
				aria-label="Carrinho"
				aria-modal="false"
			>
				<div className="br-gaveta__topo">
					<h2 className="br-titulo br-titulo--bloco">Seu carrinho</h2>
					<button type="button" className="br-gaveta__fechar" onClick={aoFechar}>
						Fechar
					</button>
				</div>

				{linhas.length === 0 ? (
					<p className="br-apoio br-gaveta__vazio">
						Ainda sem nada aqui. Toque em Adicionar num produto e ele aparece nesta lista.
					</p>
				) : (
					<ul className="br-gaveta__lista">
						{linhas.map(({ produto, qtd }) => (
							<li key={produto.id} className="br-item">
								<div className="br-item__arte camadas">
									<ArteProduto id={produto.id} cor={produto.cores[0]} />
								</div>
								<div className="br-item__texto">
									<p className="br-item__nome">{produto.nome}</p>
									<p className="br-card__meta">
										{qtd} x {preco(produto.preco)}
									</p>
								</div>
								<span className="br-item__valor">{preco(produto.preco * qtd)}</span>
								<button
									type="button"
									className="br-item__tirar"
									onClick={() => aoTirar(produto.id)}
									aria-label={`Tirar um ${produto.nome} do carrinho`}
								>
									Tirar
								</button>
							</li>
						))}
					</ul>
				)}

				<div className="br-gaveta__total">
					<span className="br-olho">Total</span>
					<strong className="br-gaveta__valor">{preco(total)}</strong>
				</div>

				{/* Carrinho vazio não vira link: a mensagem sairia sem item nenhum. */}
				{linhas.length === 0 ? (
					<button
						type="button"
						className="br-botao br-botao--largo br-gaveta__acao"
						disabled
					>
						<IconeConversa />
						Fechar o pedido no WhatsApp
					</button>
				) : (
					<a
						href={linkPedido}
						target="_blank"
						rel="noreferrer"
						className="br-botao br-botao--tema br-botao--largo br-elev br-gaveta__acao"
						data-pressionado={pedir.pressionado ? "true" : undefined}
						{...pedir.manipuladores}
					>
						<IconeConversa />
						Fechar o pedido no WhatsApp
					</a>
				)}
				<p className="br-gaveta__rodape">
					A mensagem vai pronta, com os itens e o total. O acerto do frete e do pagamento
					é na conversa.
				</p>
			</div>
		</>
	);
}

/** Toast "Adicionado", com a sombra sólida na cor do tema. */
export function Toast({ visivel, texto }: { visivel: boolean; texto: string }) {
	return (
		<div className="br-toast" data-visivel={visivel ? "true" : "false"} role="status">
			<IconeCheque />
			{texto}
		</div>
	);
}
