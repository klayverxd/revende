"use client";

import { useState } from "react";
import { preco, type Produto } from "@/dados/catalogo";
import { ArteProduto } from "./ArteProduto";
import { corClara, nomeDaCor } from "./paleta";

/**
 * Trecho da página de produto, com o seletor de cor em amostras de filamento.
 *
 * A amostra é uma bobina em miniatura: o gradiente repetido imita o fio
 * enrolado, e a arte da peça troca de cor junto, com transição curta.
 */
export function FichaProduto({
	produto,
	onAdicionar,
}: {
	produto: Produto;
	onAdicionar: (produto: Produto, cor: string, qtd: number) => void;
}) {
	const [cor, setCor] = useState(produto.cores[0] ?? "#1e56d6");
	const [qtd, setQtd] = useState(1);

	return (
		<div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:items-start md:gap-10">
			<div
				className="rp-arco rp-grao relative overflow-hidden"
				style={{ backgroundColor: "var(--rp-tom-3)" }}
			>
				<div className="camadas absolute inset-0" aria-hidden="true" />
				<ArteProduto
					produtoId={produto.id}
					cor={cor}
					fundo="var(--rp-tom-3)"
					className="relative mx-auto block w-full max-w-[320px]"
				/>
			</div>

			<div>
				<p className="rp-etiqueta" style={{ color: "var(--rp-laranja-tinta)" }}>
					{produto.categoria}
				</p>
				<h3 className="rp-display rp-titulo-secao mt-1.5 text-balance">{produto.nome}</h3>

				<p className="mt-3 text-base" style={{ color: "var(--rp-tinta-suave)" }}>
					{produto.descricao}
				</p>

				<p className="rp-display mt-4 text-[2rem]">{preco(produto.preco)}</p>
				<p className="text-sm" style={{ color: "var(--rp-tinta-suave)" }}>
					em até 3x sem juros · {produto.medidas} · pronto em {produto.prazo}
				</p>

				<fieldset className="mt-6">
					<legend className="rp-etiqueta">
						Cor do filamento:{" "}
						<span style={{ color: "var(--rp-laranja-tinta)" }}>{nomeDaCor(cor)}</span>
					</legend>
					<div className="mt-2.5 flex flex-wrap gap-1">
						{produto.cores.map(c => {
							const escolhida = c.toLowerCase() === cor.toLowerCase();
							return (
								<label
									key={c}
									className="grid size-12 cursor-pointer place-items-center rounded-full"
									style={
										escolhida
											? { boxShadow: "inset 0 0 0 3px var(--rp-acao)" }
											: undefined
									}
								>
									<input
										type="radio"
										name={`cor-${produto.id}`}
										value={c}
										checked={escolhida}
										onChange={() => setCor(c)}
										className="sr-only"
									/>
									<span
										className="block size-8 rounded-full"
										style={{
											background: `repeating-linear-gradient(135deg, ${c} 0 3px, ${
												corClara(c) ? "rgb(36 26 18 / 0.14)" : "rgb(255 255 255 / 0.22)"
											} 3px 4px)`,
											boxShadow: "inset 0 0 0 1px rgb(36 26 18 / 0.35)",
										}}
									/>
									<span className="sr-only">{nomeDaCor(c)}</span>
								</label>
							);
						})}
					</div>
				</fieldset>

				<div className="mt-6 flex flex-wrap items-center gap-3">
					<div
						className="rp-pilula flex items-center"
						style={{ border: "2px solid var(--rp-contorno-forte)" }}
					>
						<button
							type="button"
							onClick={() => setQtd(q => Math.max(1, q - 1))}
							className="rp-botao rp-botao-quadrado"
							aria-label="Tirar um"
							disabled={qtd === 1}
						>
							−
						</button>
						<span className="rp-display w-8 text-center text-lg" aria-live="polite">
							{qtd}
						</span>
						<button
							type="button"
							onClick={() => setQtd(q => Math.min(20, q + 1))}
							className="rp-botao rp-botao-quadrado"
							aria-label="Pôr mais um"
						>
							+
						</button>
					</div>

					<button
						type="button"
						onClick={() => onAdicionar(produto, cor, qtd)}
						className="rp-botao rp-botao-acao min-w-[12rem] flex-1"
					>
						Adicionar ao carrinho
					</button>
				</div>
			</div>
		</div>
	);
}
