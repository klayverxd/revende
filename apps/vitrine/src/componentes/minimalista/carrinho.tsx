"use client";

import { useEffect } from "react";
import { preco, type Produto } from "@/dados/catalogo";
import { ArteProduto } from "./arte";
import { Certo, Fechar, IconeCarretel, Mais, Menos } from "./fio";

export interface LinhaCarrinho {
	produto: Produto;
	qtd: number;
}

/**
 * A barra inferior fixa.
 *
 * É a peça mais importante do celular: fica na zona do polegar, tem 48px de
 * alvo dos dois lados e nunca sai da tela. Com o carrinho vazio ela não finge
 * ter o que não tem — vira o convite para ver a coleção. Com itens, vira o
 * botão de pedir, que é como o pedido chega de verdade aqui: WhatsApp.
 */
export function BarraInferior({
	quantidade,
	total,
	pulo,
	aoAbrir,
	linkZap,
}: {
	quantidade: number;
	total: number;
	pulo: number;
	aoAbrir: () => void;
	linkZap: string;
}) {
	const temItens = quantidade > 0;

	return (
		<div className="mi-barra">
			<div className="mi-barra-interno">
				<button
					type="button"
					className="mi-barra-resumo"
					onClick={aoAbrir}
					aria-label={`Ver o carrinho, ${quantidade} ${quantidade === 1 ? "item" : "itens"}`}
				>
					<span className="relative inline-flex shrink-0">
						<IconeCarretel tamanho={24} />
						{temItens && (
							<span key={pulo} className="mi-contador mi-pula">
								{quantidade}
							</span>
						)}
					</span>
					<span className="min-w-0">
						<span className="block truncate text-[0.8125rem] leading-tight mi-suave">
							{temItens ? "Carrinho" : "Carrinho vazio"}
						</span>
						<span className="block truncate text-[0.9375rem] font-bold leading-tight">
							{temItens ? preco(total) : "Monte o seu"}
						</span>
					</span>
				</button>

				{temItens ? (
					<a className="mi-btn shrink-0" href={linkZap} target="_blank" rel="noreferrer">
						Pedir no WhatsApp
					</a>
				) : (
					<a className="mi-btn shrink-0" href="#colecao">
						Ver a coleção
					</a>
				)}
			</div>
		</div>
	);
}

/**
 * A gaveta do carrinho. No celular sobe de baixo, na mão de quem toca; a
 * partir de 768px vira um painel no canto, porque aí o polegar não manda.
 */
export function GavetaCarrinho({
	linhas,
	total,
	linkZap,
	aoFechar,
	aoMudarQtd,
}: {
	linhas: LinhaCarrinho[];
	total: number;
	linkZap: string;
	aoFechar: () => void;
	aoMudarQtd: (id: string, passo: number) => void;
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
			<button
				type="button"
				className="mi-fundo"
				aria-label="Fechar o carrinho"
				onClick={aoFechar}
			/>
			<div className="mi-gaveta" role="dialog" aria-modal="true" aria-label="Carrinho">
				<div className="mi-puxador" aria-hidden="true" />

				<div className="flex items-center justify-between gap-3">
					<h2 className="mi-h3">Seu carrinho</h2>
					<button
						type="button"
						className="mi-qtd"
						onClick={aoFechar}
						aria-label="Fechar o carrinho"
					>
						<span className="inline-flex items-center justify-center">
							<Fechar tamanho={18} />
						</span>
					</button>
				</div>

				{linhas.length === 0 ? (
					<p className="mi-suave mt-4">
						Ainda não tem nada aqui. Toque no + de uma peça para começar.
					</p>
				) : (
					<ul className="mt-2">
						{linhas.map(linha => (
							<li key={linha.produto.id} className="mi-linha-item">
								<span className="mi-mini-tile camadas">
									<ArteProduto id={linha.produto.id} />
								</span>
								<span className="min-w-0 flex-1">
									<span className="block truncate font-semibold">
										{linha.produto.nome}
									</span>
									<span className="mi-medida block">
										{preco(linha.produto.preco)} cada
									</span>
								</span>
								<span className="flex shrink-0 items-center gap-2">
									<button
										type="button"
										className="mi-qtd"
										onClick={() => aoMudarQtd(linha.produto.id, -1)}
										aria-label={`Tirar um ${linha.produto.nome}`}
									>
										<span className="inline-flex items-center justify-center">
											<Menos tamanho={16} />
										</span>
									</button>
									<span
										className="w-5 text-center font-bold"
										aria-label={`${linha.qtd} no carrinho`}
									>
										{linha.qtd}
									</span>
									<button
										type="button"
										className="mi-qtd"
										onClick={() => aoMudarQtd(linha.produto.id, 1)}
										aria-label={`Somar um ${linha.produto.nome}`}
									>
										<span className="inline-flex items-center justify-center">
											<Mais tamanho={16} />
										</span>
									</button>
								</span>
							</li>
						))}
					</ul>
				)}

				<div className="mt-4 flex items-baseline justify-between">
					<span className="mi-olho">Total</span>
					<span className="text-xl font-bold tracking-tight">{preco(total)}</span>
				</div>

				<a
					className="mi-btn mt-3 w-full"
					href={linkZap}
					target="_blank"
					rel="noreferrer"
					aria-disabled={linhas.length === 0 ? "true" : undefined}
				>
					Pedir no WhatsApp
				</a>
				<p className="mi-medida mt-2 text-center">
					A mensagem já vai pronta, com os itens e o total.
				</p>
			</div>
		</>
	);
}

/** O aviso de adicionado: aparece, fica 1,8s e sai. */
export function Toast({ texto }: { texto: string }) {
	return (
		<output className="mi-toast" aria-live="polite">
			<Certo />
			{texto}
		</output>
	);
}
