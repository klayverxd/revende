"use client";

import { linkWhatsApp, preco, type Produto } from "@/dados/catalogo";

/**
 * Carrinho na zona do polegar.
 *
 * A barra é fixa no rodapé porque é de lá que o pedido sai: quem chega do
 * Instagram no celular precisa alcançar "ver o carrinho" e "pedir" sem subir
 * a página. Os dois alvos têm 48px de altura e borda própria.
 *
 * Microinteração de adicionar, em três sinais e nenhum deles só visual-sutil:
 * o botão comprime (`.barro-comprimindo`), o contador pula
 * (`.barro-contador`, com `key` nova a cada item) e o aviso "Adicionado"
 * sobe em `role="status"`, que o leitor de tela anuncia.
 */

function IconeSacola() {
	return (
		<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
			<path
				d="M8 8V7a4 4 0 0 1 8 0v1"
				fill="none"
				stroke="currentColor"
				strokeWidth="2.2"
				strokeLinecap="round"
			/>
			<rect
				x="4"
				y="8"
				width="16"
				height="13"
				rx="4"
				fill="none"
				stroke="currentColor"
				strokeWidth="2.2"
			/>
			<path d="M7 12h10M7 15.5h10" stroke="currentColor" strokeWidth="1.4" opacity="0.6" />
		</svg>
	);
}

function IconeBalao() {
	return (
		<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
			<path
				d="M21 11.5A8 8 0 1 1 7.6 5.6 8 8 0 0 1 21 11.5Z"
				fill="none"
				stroke="currentColor"
				strokeWidth="2.2"
			/>
			<path
				d="M4.6 16.4 3 21l4.6-1.6"
				fill="none"
				stroke="currentColor"
				strokeWidth="2.2"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</svg>
	);
}

function agrupar(itens: Produto[]): Array<{ produto: Produto; quantidade: number }> {
	const mapa = new Map<string, { produto: Produto; quantidade: number }>();
	for (const item of itens) {
		const atual = mapa.get(item.id);
		if (atual) atual.quantidade += 1;
		else mapa.set(item.id, { produto: item, quantidade: 1 });
	}
	return [...mapa.values()];
}

interface CarrinhoProps {
	itens: Produto[];
	aberto: boolean;
	onAlternar: () => void;
	onRemover: (id: string) => void;
	/** Muda a cada item adicionado: é o que faz o contador pular de novo. */
	pulo: number;
	aviso: string | null;
}

export function Carrinho({
	itens,
	aberto,
	onAlternar,
	onRemover,
	pulo,
	aviso,
}: CarrinhoProps) {
	const linhas = agrupar(itens);
	const total = itens.reduce((soma, item) => soma + item.preco, 0);
	const vazio = itens.length === 0;

	return (
		<>
			{/* O aviso fica acima da barra, sempre no campo de visão do polegar. */}
			<div
				role="status"
				aria-live="polite"
				className="barro-sobre-barra pointer-events-none fixed inset-x-0 z-50 flex justify-center px-4"
			>
				{aviso && (
					<p
						key={pulo}
						className="barro-aviso barro flex items-center gap-2 px-4 py-3 text-[15px] font-semibold"
						style={{ borderWidth: "2px", borderStyle: "solid", borderColor: "var(--barro-borda)" }}
					>
						<span
							aria-hidden="true"
							className="inline-flex h-6 w-6 items-center justify-center rounded-full"
							style={{ backgroundColor: "var(--tema-destaque)", color: "#ffffff" }}
						>
							<svg viewBox="0 0 24 24" width="15" height="15" focusable="false">
								<path
									d="m5 12.5 4.5 4.5L19 7.5"
									fill="none"
									stroke="currentColor"
									strokeWidth="3"
									strokeLinecap="round"
									strokeLinejoin="round"
								/>
							</svg>
						</span>
						{aviso}
					</p>
				)}
			</div>

			{aberto && (
				<section
					aria-label="Seu carrinho"
					className="barro-gaveta barro-sobre-barra fixed inset-x-2 z-40 max-h-[62vh] overflow-y-auto"
				>
					<div
						className="barro p-4"
						style={{
							borderWidth: "2px",
							borderStyle: "solid",
							borderColor: "var(--barro-borda)",
						}}
					>
						<h2 className="t-1 text-[20px]">Seu carrinho</h2>
						{vazio ? (
							<p className="t-2 mt-2 text-[16px]">
								Ainda não tem nada aqui. Toque em “Adicionar” em qualquer peça.
							</p>
						) : (
							<ul className="mt-3 flex flex-col gap-2">
								{linhas.map(({ produto, quantidade }) => (
									<li
										key={produto.id}
										className="flex items-center justify-between gap-3 border-b pb-2 last:border-b-0"
										style={{ borderColor: "var(--barro-borda-leve)" }}
									>
										<span className="t-1 text-[15px]">
											{quantidade > 1 && (
												<strong className="t-destaque">{quantidade}× </strong>
											)}
											{produto.nome}
										</span>
										<span className="flex shrink-0 items-center gap-2">
											<span className="t-1 text-[15px] font-semibold">
												{preco(produto.preco * quantidade)}
											</span>
											<button
												type="button"
												className="barro-botao barro-botao-pequeno"
												style={{ minWidth: "44px", padding: "10px" }}
												onClick={() => onRemover(produto.id)}
											>
												<span aria-hidden="true">−</span>
												<span className="sr-only">Tirar um {produto.nome}</span>
											</button>
										</span>
									</li>
								))}
							</ul>
						)}

						{!vazio && (
							<p className="mt-3 flex items-baseline justify-between">
								<span className="t-2 text-[15px]">Total</span>
								<strong className="t-1 text-[22px] font-bold">{preco(total)}</strong>
							</p>
						)}
					</div>
				</section>
			)}

			<div className="barro-barra">
				{/*
				 * Em 360px os dois rótulos por extenso não cabem lado a lado e o
				 * botão de pedir quebraria em duas linhas. Então o carrinho fica
				 * só com o ícone e o contador (com nome acessível por extenso) e
				 * o botão de pedir, que é a ação que importa, leva o texto e o
				 * total sem quebrar.
				 */}
				<div className="mx-auto flex max-w-3xl items-center gap-2">
					<button
						type="button"
						className="barro-botao shrink-0"
						aria-expanded={aberto}
						aria-label={
							vazio
								? "Ver o carrinho, vazio"
								: `Ver o carrinho, com ${itens.length} ${
										itens.length === 1 ? "peça" : "peças"
									}`
						}
						onClick={onAlternar}
					>
						<IconeSacola />
						{!vazio && (
							<span key={pulo} className="barro-contador" aria-hidden="true">
								{itens.length}
							</span>
						)}
					</button>

					{vazio ? (
						<button type="button" className="barro-botao flex-1 whitespace-nowrap" disabled>
							<IconeBalao />
							Pedir pelo WhatsApp
						</button>
					) : (
						<a
							className="barro-botao barro-botao-marca flex-1 whitespace-nowrap"
							href={linkWhatsApp(itens)}
							target="_blank"
							rel="noreferrer"
						>
							<IconeBalao />
							Pedir · {preco(total)}
						</a>
					)}
				</div>
			</div>
		</>
	);
}
