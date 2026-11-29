"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { linkWhatsApp, preco, type Produto } from "@/dados/catalogo";
import type { ItemCarrinho } from "./carrinho";
import { ArteProduto } from "./ArteProduto";
import { IconeCarretel } from "./Motivos";
import { nomeDaCor } from "./paleta";

/**
 * A barra fixa de baixo: é daqui que o pedido sai.
 *
 * Fica na zona do polegar, com dois alvos grandes — ver o carrinho e pedir
 * pelo WhatsApp. Os dois são azuis ou de contorno; nenhum quente, porque na
 * Retropop o quente não age.
 */
export function BarraInferior({
	itens,
	quantidade,
	total,
	paraMensagem,
	pulso,
	mudarQtd,
	remover,
}: {
	itens: ItemCarrinho[];
	quantidade: number;
	total: number;
	paraMensagem: Produto[];
	pulso: number;
	mudarQtd: (id: string, cor: string, delta: number) => void;
	remover: (id: string, cor: string) => void;
}) {
	const [aberto, setAberto] = useState(false);
	const semMovimento = useReducedMotion();
	const duracao = semMovimento ? 0 : 0.26;

	useEffect(() => {
		if (!aberto) return;
		const aoTeclar = (e: KeyboardEvent) => {
			if (e.key === "Escape") setAberto(false);
		};
		window.addEventListener("keydown", aoTeclar);
		return () => window.removeEventListener("keydown", aoTeclar);
	}, [aberto]);

	return (
		<>
			<div className="rp-barra">
				{/* No celular ocupa a largura toda; no computador vira uma barra
				    centrada, para o botão não virar uma faixa de 1200px. */}
				<div className="mx-auto flex max-w-xl items-center gap-2.5">
					{quantidade === 0 ? (
						<>
							<p
								className="flex-1 text-[0.9375rem]"
								style={{ color: "var(--rp-tinta-suave)" }}
							>
								Seu carrinho está vazio.
							</p>
							<a href="#mais-pedidos" className="rp-botao rp-botao-acao">
								Ver as peças
							</a>
						</>
					) : (
						<>
							<button
								type="button"
								onClick={() => setAberto(true)}
								className="rp-botao rp-botao-contorno rp-botao-compacto"
								aria-label={`Ver o carrinho, ${quantidade} ${
									quantidade === 1 ? "item" : "itens"
								}`}
							>
								<span className="relative">
									<IconeCarretel className="size-6" />
									<span
										key={pulso}
										className="rp-pula absolute -right-2.5 -top-2 grid min-w-5 place-items-center rounded-full px-1 text-[0.6875rem] font-bold text-white"
										style={{ backgroundColor: "var(--rp-acao)" }}
									>
										{quantidade}
									</span>
								</span>
								<span className="rp-display text-[0.9375rem]">{preco(total)}</span>
							</button>

							<a
								href={linkWhatsApp(paraMensagem)}
								target="_blank"
								rel="noopener noreferrer"
								className="rp-botao rp-botao-acao flex-1"
							>
								Pedir no WhatsApp
							</a>
						</>
					)}
				</div>
			</div>

			<AnimatePresence>
				{aberto && (
					<motion.div
						key="carrinho"
						className="fixed inset-0 z-40"
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						transition={{ duration: duracao }}
					>
						<button
							type="button"
							aria-label="Fechar o carrinho"
							onClick={() => setAberto(false)}
							className="absolute inset-0 bg-black/45"
						/>

						<motion.div
							role="dialog"
							aria-modal="true"
							aria-label="Carrinho"
							className="rp-grao absolute inset-x-0 bottom-0 max-h-[82vh] overflow-y-auto rounded-t-[28px] px-4 pb-[calc(16px+env(safe-area-inset-bottom))] pt-3"
							style={{ backgroundColor: "var(--rp-papel)" }}
							initial={{ y: semMovimento ? 0 : "100%" }}
							animate={{ y: 0 }}
							exit={{ y: semMovimento ? 0 : "100%" }}
							transition={{ duration: duracao, ease: [0.22, 1, 0.36, 1] }}
						>
							<div
								className="mx-auto mb-3 h-1.5 w-12 rounded-full"
								style={{ backgroundColor: "var(--rp-contorno-forte)" }}
								aria-hidden="true"
							/>

							<div className="relative mb-2 flex items-center justify-between gap-3">
								<h2 className="rp-display text-2xl">Seu carrinho</h2>
								<button
									type="button"
									onClick={() => setAberto(false)}
									className="rp-botao rp-botao-contorno rp-botao-quadrado"
									aria-label="Fechar"
								>
									✕
								</button>
							</div>

							<ul
								className="relative divide-y"
								style={{ borderColor: "var(--rp-contorno)" }}
							>
								{itens.map(item => (
									<li key={`${item.produto.id}-${item.cor}`} className="flex gap-3 py-3">
										<div
											className="rp-arco size-16 shrink-0 overflow-hidden"
											style={{ backgroundColor: "var(--rp-tom-1)" }}
										>
											<ArteProduto
												produtoId={item.produto.id}
												cor={item.cor}
												fundo="var(--rp-tom-1)"
												className="block size-full"
											/>
										</div>

										<div className="min-w-0 flex-1">
											<p className="text-[0.9375rem] font-semibold leading-snug">
												{item.produto.nome}
											</p>
											<p className="text-sm" style={{ color: "var(--rp-tinta-suave)" }}>
												{nomeDaCor(item.cor)} · {preco(item.produto.preco)}
											</p>
											<div className="mt-1.5 flex items-center gap-1">
												<button
													type="button"
													onClick={() => mudarQtd(item.produto.id, item.cor, -1)}
													className="rp-botao rp-botao-contorno rp-botao-quadrado"
													aria-label={`Tirar um ${item.produto.nome}`}
												>
													−
												</button>
												<span className="rp-display w-8 text-center">{item.qtd}</span>
												<button
													type="button"
													onClick={() => mudarQtd(item.produto.id, item.cor, 1)}
													className="rp-botao rp-botao-contorno rp-botao-quadrado"
													aria-label={`Pôr mais um ${item.produto.nome}`}
												>
													+
												</button>
												<button
													type="button"
													onClick={() => remover(item.produto.id, item.cor)}
													className="ml-2 min-h-[44px] px-2 text-sm underline underline-offset-4"
													style={{ color: "var(--rp-tinta-suave)" }}
												>
													Tirar
												</button>
											</div>
										</div>
									</li>
								))}
							</ul>

							<div className="relative mt-4 flex items-baseline justify-between">
								<span className="rp-etiqueta">Total</span>
								<span className="rp-display text-2xl">{preco(total)}</span>
							</div>

							<a
								href={linkWhatsApp(paraMensagem)}
								target="_blank"
								rel="noopener noreferrer"
								className="rp-botao rp-botao-acao relative mt-3 w-full"
							>
								Pedir no WhatsApp
							</a>
							<p
								className="relative mt-2 text-center text-sm"
								style={{ color: "var(--rp-tinta-suave)" }}
							>
								A mensagem já vai pronta, com a lista e o total.
							</p>
						</motion.div>
					</motion.div>
				)}
			</AnimatePresence>
		</>
	);
}
