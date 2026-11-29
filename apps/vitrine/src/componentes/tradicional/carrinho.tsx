"use client";

import { useEffect } from "react";
import { preco, type Produto } from "@/dados/catalogo";
import { ArteProduto, Carretel, IconePrazo } from "./arte";

export interface LinhaCarrinho {
	produto: Produto;
	qtd: number;
	cor: string;
}

/** O maior número de dias escrito num prazo como "10 a 15 dias". */
function diasDoPrazo(prazo: string): number {
	const numeros = prazo.match(/\d+/g);
	return numeros ? Math.max(...numeros.map(Number)) : 0;
}

function IconeSacola({ tamanho = 22 }: { tamanho?: number }) {
	return (
		<svg
			width={tamanho}
			height={tamanho}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.6"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
		>
			<path d="M5 8h14l-1.2 12H6.2L5 8Z" />
			<path d="M9 8V6.2A3 3 0 0 1 15 6.2V8" />
		</svg>
	);
}

function IconeConfere({ tamanho = 20 }: { tamanho?: number }) {
	return (
		<svg
			width={tamanho}
			height={tamanho}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
		>
			<path d="M4.5 12.5 9.5 17.5 19.5 7" />
		</svg>
	);
}

/**
 * A barra do polegar.
 *
 * É a única coisa fixa da página, e fica embaixo porque é lá que o polegar
 * chega. Dois alvos grandes: o carrinho (com o total sempre à vista, para
 * ninguém ser surpreendido no fim) e o botão que manda o pedido pelo
 * WhatsApp, que é como o pedido chega de verdade nesta oficina.
 */
export function BarraInferior({
	qtd,
	total,
	linkZap,
	aoAbrir,
}: {
	qtd: number;
	total: number;
	linkZap: string;
	aoAbrir: () => void;
}) {
	return (
		<div className="t-barra">
			<button
				type="button"
				className="t-botao t-botao--contorno"
				style={{ flex: "0 0 auto", paddingInline: 12, gap: 14 }}
				onClick={aoAbrir}
				aria-label={`Abrir o carrinho, ${qtd} ${qtd === 1 ? "item" : "itens"}`}
			>
				<span className="relative inline-flex">
					<IconeSacola />
					{qtd > 0 && (
						<span
							key={qtd}
							className="t-contador t-pula absolute -right-2.5 -top-2"
						>
							{qtd}
						</span>
					)}
				</span>
				<span className="flex flex-col items-start leading-tight">
					<span className="text-[12px] font-medium" style={{ color: "var(--t-suave)" }}>
						Carrinho
					</span>
					<span className="text-[15px] font-bold" style={{ fontVariantNumeric: "tabular-nums" }}>
						{preco(total)}
					</span>
				</span>
			</button>

			{qtd > 0 ? (
				<a
					className="t-botao t-botao--principal flex-1"
					href={linkZap}
					target="_blank"
					rel="noopener noreferrer"
				>
					Pedir no WhatsApp
				</a>
			) : (
				<button type="button" className="t-botao flex-1" disabled>
					Pedir no WhatsApp
				</button>
			)}
		</div>
	);
}

/** O aviso de "adicionado", curto e sem festa. */
export function Toast({ texto }: { texto: string }) {
	return (
		<div className="t-toast" role="status">
			<span style={{ color: "#8fd0a6" }}>
				<IconeConfere />
			</span>
			{texto}
		</div>
	);
}

/**
 * A gaveta do carrinho.
 *
 * Mostra prazo por item de propósito: num carrinho com chaveiro e miniatura,
 * o cliente precisa ver que uma peça sai em três dias e a outra em quinze,
 * antes de mandar o pedido. É o contrário do e-commerce de prateleira, que
 * promete um prazo só para tudo.
 */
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

	/* O prazo do pedido é o da peça mais demorada, e "2 a 4 dias" não pode ser
	 * comparado como texto — "2" vem depois de "1" no alfabeto e a miniatura de
	 * 15 dias sumiria do aviso. */
	const prazoMaior = linhas.reduce(
		(maior, l) => (diasDoPrazo(l.produto.prazo) > diasDoPrazo(maior) ? l.produto.prazo : maior),
		"",
	);

	return (
		<div
			className="t-sombra"
			onClick={e => {
				if (e.target === e.currentTarget) aoFechar();
			}}
		>
			<div className="t-gaveta" role="dialog" aria-modal="true" aria-label="Seu carrinho">
				<div className="flex items-start justify-between gap-3">
					<div>
						<h2 className="text-[22px]">Seu carrinho</h2>
						<p className="t-suave text-[14px]">
							{linhas.length === 0
								? "Nada aqui ainda."
								: `${linhas.length} ${linhas.length === 1 ? "peça" : "peças"} na fila da oficina`}
						</p>
					</div>
					<button
						type="button"
						className="t-botao t-botao--discreto"
						style={{ minHeight: 44, padding: "8px 14px" }}
						onClick={aoFechar}
					>
						Fechar
					</button>
				</div>

				<ul className="mt-4 flex flex-col">
					{linhas.map(l => (
						<li
							key={l.produto.id}
							className="flex gap-3 border-t py-3"
							style={{ borderColor: "var(--t-linha)" }}
						>
							<div className="t-arte camadas w-[64px] shrink-0 self-start">
								<ArteProduto produtoId={l.produto.id} cor={l.cor} />
							</div>

							<div className="min-w-0 flex-1">
								<p className="t-nome">{l.produto.nome}</p>
								<p className="t-prazo mt-1">
									<IconePrazo tamanho={14} />
									<span>
										Pronto em <strong>{l.produto.prazo}</strong>
									</span>
								</p>
								<div className="mt-1 flex items-center gap-2">
									<Carretel cor={l.cor} tamanho={16} />
									<span className="text-[13px]" style={{ color: "var(--t-suave)" }}>
										cor escolhida
									</span>
								</div>
							</div>

							<div className="flex shrink-0 flex-col items-end justify-between">
								<p className="t-preco text-[16px]">{preco(l.produto.preco * l.qtd)}</p>
								<div className="mt-2 flex items-center gap-1">
									<button
										type="button"
										className="t-botao t-botao--discreto"
										style={{ minHeight: 44, minWidth: 44, padding: 0 }}
										onClick={() => aoMenos(l.produto.id)}
										aria-label={`Tirar um ${l.produto.nome}`}
									>
										−
									</button>
									<span
										className="w-8 text-center text-[16px] font-semibold"
										style={{ fontVariantNumeric: "tabular-nums" }}
									>
										{l.qtd}
									</span>
									<button
										type="button"
										className="t-botao t-botao--discreto"
										style={{ minHeight: 44, minWidth: 44, padding: 0 }}
										onClick={() => aoMais(l.produto.id)}
										aria-label={`Mais um ${l.produto.nome}`}
									>
										+
									</button>
								</div>
							</div>
						</li>
					))}
				</ul>

				<div className="mt-3 border-t pt-3" style={{ borderColor: "var(--t-linha-forte)" }}>
					<div className="flex items-baseline justify-between">
						<span className="t-serif text-[18px]">Total</span>
						<span className="t-preco text-[22px]">{preco(total)}</span>
					</div>
					<p className="t-suave mt-1 text-[14px]">
						Frete combinado no WhatsApp, antes de você pagar.
						{prazoMaior && ` A fila fecha no prazo mais longo do pedido: ${prazoMaior}.`}
					</p>

					{linhas.length > 0 ? (
						<a
							className="t-botao t-botao--principal mt-3 w-full"
							href={linkZap}
							target="_blank"
							rel="noopener noreferrer"
						>
							Mandar o pedido no WhatsApp
						</a>
					) : (
						<button type="button" className="t-botao mt-3 w-full" disabled>
							Mandar o pedido no WhatsApp
						</button>
					)}

					<button
						type="button"
						className="t-botao t-botao--discreto mt-2 w-full"
						onClick={aoFechar}
					>
						Continuar vendo
					</button>
				</div>
			</div>
		</div>
	);
}
