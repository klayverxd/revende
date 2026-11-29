"use client";

import { useEffect, useRef } from "react";
import { preco, type Produto } from "@/dados/catalogo";
import { usePressionado } from "./ganchos";

export interface LinhaCarrinho {
	produto: Produto;
	qtd: number;
}

/**
 * Barra inferior fixa — a zona do polegar.
 *
 * Dois alvos grandes e nada mais: o resumo do carrinho (abre a gaveta) e o
 * botão de pedir. Os dois passam de 44px de altura, e o botão de pedir é o
 * único azul chapado da tela, porque é a ação principal do site inteiro.
 * O contador pula quando entra item — 240ms, uma vez.
 */
export function BarraInferior({
	itens,
	total,
	pulo,
	aoAbrir,
	link,
}: {
	itens: LinhaCarrinho[];
	total: number;
	/** Conta as adições. Muda de valor = o contador remonta e pula de novo. */
	pulo: number;
	aoAbrir: () => void;
	link: string;
}) {
	const { pressionado, manipuladores } = usePressionado();
	const qtd = itens.reduce((s, i) => s + i.qtd, 0);
	const vazio = qtd === 0;

	return (
		<div className="sw-barra-inferior">
			<div className="sw-barra-inferior__interno">
				<button
					type="button"
					className="sw-barra__carrinho"
					onClick={aoAbrir}
					aria-label={`Abrir o carrinho, ${qtd} ${qtd === 1 ? "item" : "itens"}`}
				>
					<span
						key={pulo}
						className="sw-contador"
						data-vazio={vazio}
						data-pulou={pulo > 0}
					>
						{qtd}
					</span>
					<span className="sw-barra__resumo">
						<span className="sw-rotulo">Carrinho</span>
						<span className="sw-barra__total">
							{vazio ? "Vazio" : preco(total)}
						</span>
					</span>
				</button>

				{vazio ? (
					<button type="button" className="sw-botao sw-barra__pedir" disabled>
						<span className="sw-so-pequeno">Pedir</span>
						<span className="sw-so-grande">Pedir no WhatsApp</span>
					</button>
				) : (
					<a
						className="sw-botao sw-barra__pedir"
						href={link}
						target="_blank"
						rel="noreferrer"
						data-pressionado={pressionado}
						{...manipuladores}
					>
						<span className="sw-so-pequeno">Pedir</span>
						<span className="sw-so-grande">Pedir no WhatsApp</span>
					</a>
				)}
			</div>
		</div>
	);
}

/**
 * Gaveta do carrinho.
 *
 * Sobe de baixo no celular (perto do polegar) e entra pela direita no desktop.
 * Quantidades com alvos de 44px, preços em coluna com números tabulares e o
 * total separado por uma régua de 2px — a hierarquia é só peso e tamanho.
 */
export function GavetaCarrinho({
	itens,
	total,
	link,
	aoFechar,
	aoMudarQtd,
	aoEsvaziar,
}: {
	itens: LinhaCarrinho[];
	total: number;
	link: string;
	aoFechar: () => void;
	aoMudarQtd: (id: string, delta: number) => void;
	aoEsvaziar: () => void;
}) {
	const fechar = useRef<HTMLButtonElement | null>(null);
	const { pressionado, manipuladores } = usePressionado();

	useEffect(() => {
		fechar.current?.focus();
		const aoTeclar = (e: KeyboardEvent) => {
			if (e.key === "Escape") aoFechar();
		};
		document.addEventListener("keydown", aoTeclar);
		return () => document.removeEventListener("keydown", aoTeclar);
	}, [aoFechar]);

	return (
		<>
			{/* Véu: fechar por toque fora. O teclado fecha com Esc, acima. */}
			<div className="sw-fundo" aria-hidden="true" onClick={aoFechar} />
			<div
				className="sw-gaveta"
				role="dialog"
				aria-modal="true"
				aria-label="Carrinho"
			>
				<div className="sw-gaveta__topo">
					<h2 className="sw-h3">Carrinho</h2>
					<button
						type="button"
						ref={fechar}
						className="sw-qtd"
						onClick={aoFechar}
						aria-label="Fechar o carrinho"
					>
						✕
					</button>
				</div>

				{itens.length === 0 ? (
					<p className="sw-corpo sw-gaveta__vazio">
						Nenhuma peça ainda. Toque em “Adicionar” em qualquer produto.
					</p>
				) : (
					<>
						<ul className="sw-gaveta__lista">
							{itens.map(i => (
								<li key={i.produto.id} className="sw-item">
									<span className="sw-item__nome">{i.produto.nome}</span>
									<span className="sw-item__preco sw-num">
										{preco(i.produto.preco * i.qtd)}
									</span>
									<span className="sw-item__acoes">
										<BotaoQtd
											rotulo={`Tirar um ${i.produto.nome}`}
											aoTocar={() => aoMudarQtd(i.produto.id, -1)}
										>
											−
										</BotaoQtd>
										<span className="sw-num sw-item__qtd">{i.qtd}</span>
										<BotaoQtd
											rotulo={`Mais um ${i.produto.nome}`}
											aoTocar={() => aoMudarQtd(i.produto.id, 1)}
										>
											+
										</BotaoQtd>
										<span className="sw-rotulo sw-item__unit sw-num">
											{preco(i.produto.preco)} a unidade
										</span>
									</span>
								</li>
							))}
						</ul>

						<div className="sw-total">
							<span className="sw-rotulo sw-rotulo--tinta">Total</span>
							<span className="sw-total__valor">{preco(total)}</span>
						</div>

						<a
							className="sw-botao sw-botao--largo sw-gaveta__pedir"
							href={link}
							target="_blank"
							rel="noreferrer"
							data-pressionado={pressionado}
							{...manipuladores}
						>
							Pedir no WhatsApp
						</a>

						<p className="sw-gaveta__nota sw-rotulo">
							A mensagem já vai pronta, com as peças e o total.
						</p>

						<button
							type="button"
							className="sw-botao sw-botao--vazado sw-botao--largo sw-gaveta__esvaziar"
							onClick={aoEsvaziar}
						>
							Esvaziar
						</button>
					</>
				)}
			</div>
		</>
	);
}

function BotaoQtd({
	children,
	rotulo,
	aoTocar,
}: {
	children: string;
	rotulo: string;
	aoTocar: () => void;
}) {
	const { pressionado, manipuladores } = usePressionado();

	return (
		<button
			type="button"
			className="sw-qtd"
			aria-label={rotulo}
			data-pressionado={pressionado}
			onClick={aoTocar}
			{...manipuladores}
		>
			{children}
		</button>
	);
}

/** Toast "Adicionado": barra preta, sem canto, com as camadas como ícone. */
export function Toast({ mensagem }: { mensagem: string }) {
	return (
		<div className="sw-toast" role="status" aria-live="polite">
			<span className="sw-toast__marca" aria-hidden="true" />
			<span>{mensagem}</span>
		</div>
	);
}
