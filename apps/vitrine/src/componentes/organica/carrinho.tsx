"use client";

import { useEffect } from "react";
import { preco, type Produto } from "@/dados/catalogo";
import { ArteProduto } from "./arte";

export interface LinhaCarrinho {
	produto: Produto;
	qtd: number;
	cor: string;
}

function IconeSacola() {
	return (
		<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
			<path
				d="M5.6 8h12.8l1.1 10.8a2.4 2.4 0 0 1-2.4 2.7H6.9a2.4 2.4 0 0 1-2.4-2.7Z"
				fill="none"
				stroke="currentColor"
				strokeWidth="2"
				strokeLinejoin="round"
			/>
			<path
				d="M9 9.5V7.2a3 3 0 0 1 6 0v2.3"
				fill="none"
				stroke="currentColor"
				strokeWidth="2"
				strokeLinecap="round"
			/>
		</svg>
	);
}

function IconeBalao() {
	return (
		<svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
			<path
				d="M4 11.4C4 7.3 7.6 4 12 4s8 3.3 8 7.4-3.6 7.4-8 7.4c-.9 0-1.8-.1-2.6-.4L5 20l1-3.2a7 7 0 0 1-2-5.4Z"
				fill="none"
				stroke="currentColor"
				strokeWidth="2"
				strokeLinejoin="round"
			/>
		</svg>
	);
}

/**
 * Barra inferior fixa: o carrinho e o pedido ficam na zona do polegar,
 * acima da área segura do aparelho, em qualquer ponto da página.
 */
export function BarraInferior({
	qtd,
	total,
	pulso,
	aoAbrir,
	linkZap,
}: {
	qtd: number;
	total: number;
	/** muda a cada item adicionado: é o que faz o contador pular */
	pulso: number;
	aoAbrir: () => void;
	linkZap: string;
}) {
	return (
		<div className="o-barra">
			<button
				type="button"
				className="o-carrinho-botao"
				onClick={aoAbrir}
				aria-label={`Abrir o carrinho, ${qtd} ${qtd === 1 ? "item" : "itens"}`}
			>
				<IconeSacola />
				<span key={pulso} className={`o-bolha${pulso > 0 ? " o-pula" : ""}`}>
					{qtd}
				</span>
				{qtd > 0 && (
					<span className="o-preco o-preco--pequeno hidden min-[380px]:inline">
						{preco(total)}
					</span>
				)}
			</button>

			{qtd === 0 ? (
				<button type="button" className="o-botao flex-1" disabled>
					Carrinho vazio
				</button>
			) : (
				<a
					className="o-botao o-botao--zap flex-1"
					href={linkZap}
					target="_blank"
					rel="noreferrer"
				>
					<IconeBalao />
					Pedir no WhatsApp
				</a>
			)}
		</div>
	);
}

/** Gaveta do carrinho: sobe de baixo, fecha no véu e no Esc. */
export function GavetaCarrinho({
	linhas,
	total,
	linkZap,
	aoFechar,
	aoMais,
	aoMenos,
}: {
	linhas: LinhaCarrinho[];
	total: number;
	linkZap: string;
	aoFechar: () => void;
	aoMais: (id: string) => void;
	aoMenos: (id: string) => void;
}) {
	useEffect(() => {
		function naTecla(e: KeyboardEvent) {
			if (e.key === "Escape") aoFechar();
		}
		window.addEventListener("keydown", naTecla);
		return () => window.removeEventListener("keydown", naTecla);
	}, [aoFechar]);

	return (
		<>
			<div className="o-veu" onClick={aoFechar} aria-hidden="true" />
			<div className="o-gaveta" role="dialog" aria-modal="true" aria-label="Seu carrinho">
				<div className="o-pega" />
				<div className="flex items-center justify-between gap-3">
					<h2 className="text-[22px]">Seu carrinho</h2>
					<button
						type="button"
						className="o-chip"
						onClick={aoFechar}
						aria-label="Fechar o carrinho"
					>
						Fechar
					</button>
				</div>

				<ul className="mt-4 flex flex-col gap-3">
					{linhas.map(linha => (
						<li key={linha.produto.id} className="flex items-center gap-3 py-1">
							<div className="o-moldura camadas h-16 w-16 shrink-0">
								<ArteProduto id={linha.produto.id} cor={linha.cor} />
							</div>
							<div className="min-w-0 flex-1 leading-tight">
								<p className="o-nome o-nome--linha">
									{linha.produto.nome}
								</p>
								<p className="o-preco o-preco--pequeno">
									{preco(linha.produto.preco * linha.qtd)}
								</p>
							</div>
							<div className="flex items-center gap-1">
								<button
									type="button"
									className="o-chip"
									style={{ paddingInline: 0, width: 44, justifyContent: "center" }}
									onClick={() => aoMenos(linha.produto.id)}
									aria-label={`Tirar um ${linha.produto.nome}`}
								>
									−
								</button>
								<span className="o-preco o-preco--pequeno w-6 text-center">{linha.qtd}</span>
								<button
									type="button"
									className="o-chip"
									style={{ paddingInline: 0, width: 44, justifyContent: "center" }}
									onClick={() => aoMais(linha.produto.id)}
									aria-label={`Mais um ${linha.produto.nome}`}
								>
									+
								</button>
							</div>
						</li>
					))}
				</ul>

				<div className="mt-5 flex items-center justify-between">
					<span className="text-[17px] font-semibold">Total</span>
					<span className="o-preco o-preco--medio">{preco(total)}</span>
				</div>
				<a
					className="o-botao o-botao--zap mt-4 w-full"
					href={linkZap}
					target="_blank"
					rel="noreferrer"
				>
					<IconeBalao />
					Fechar o pedido no WhatsApp
				</a>
				<p className="o-suave mt-3 text-center text-[15px]">
					A mensagem já vai pronta, com os itens e o total.
				</p>
			</div>
		</>
	);
}

/** Toast de confirmação: sobe acima da barra e sai sozinho. */
export function Toast({ texto }: { texto: string }) {
	return (
		<div className="o-toast" role="status">
			{/* a cor clara do tema: num fundo escuro, o destaque cheio sumiria */}
			<span style={{ color: "var(--tema-capa)" }}>
				<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
					<path
						d="M4 13.5 9.5 19 20 6.5"
						fill="none"
						stroke="currentColor"
						strokeWidth="3"
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
				</svg>
			</span>
			<span className="font-semibold">{texto}</span>
		</div>
	);
}
