"use client";

import { useState } from "react";
import { preco, type Produto } from "@/dados/catalogo";
import { ArteProduto, Carretel, IconeCaixa, IconeMao, IconePrazo } from "./arte";

/**
 * Nomes das cores de filamento que a oficina tem em casa.
 *
 * O cliente não escolhe "#16a34a": escolhe verde. E ver "PLA" escrito é parte
 * da honestidade da direção — a loja diz de que material é a peça.
 */
const NOMES: Record<string, string> = {
	"#1e56d6": "Azul Imprimimos",
	"#e7000b": "Vermelho",
	"#16a34a": "Verde",
	"#ffc23d": "Amarelo",
	"#0a0a0a": "Preto",
	"#ffffff": "Branco",
};

function nomeDaCor(hex: string): string {
	return NOMES[hex.toLowerCase()] ?? "Cor da casa";
}

/**
 * Trecho da página de produto.
 *
 * O seletor de cor é um carretel de filamento de verdade — redondo, com furo
 * no meio — e a peça ao lado troca de cor com transição curta. A galeria
 * desliza no celular: a peça pronta, a camada de perto e a peça na mesa.
 *
 * Abaixo do preço vem a parte que a prateleira não tem: o prazo daquela peça,
 * a medida em centímetros e a nota do ateliê, em itálico. É o lugar onde o
 * "feito por nós dois" precisa aparecer escrito, não sugerido.
 */
export function TrechoProduto({
	produto,
	cor,
	aoTrocarCor,
	aoAdicionar,
}: {
	produto: Produto;
	cor: string;
	aoTrocarCor: (c: string) => void;
	aoAdicionar: (p: Produto, cor: string) => void;
}) {
	const [comprimindo, setComprimindo] = useState(false);

	function adicionar() {
		setComprimindo(true);
		window.setTimeout(() => setComprimindo(false), 160);
		aoAdicionar(produto, cor);
	}

	return (
		<div className="t-moldura overflow-hidden">
			<div className="md:grid md:grid-cols-2">
				{/* galeria — desliza no celular */}
				<div className="p-3 md:border-r" style={{ borderColor: "var(--t-linha)" }}>
					<div className="trilho gap-3">
						<figure className="w-[82vw] max-w-[420px] md:w-full">
							<div className="t-arte camadas">
								<ArteProduto produtoId={produto.id} cor={cor} />
							</div>
							<figcaption className="t-suave mt-1.5 text-center text-[13px]">
								A peça pronta
							</figcaption>
						</figure>

						<figure className="w-[82vw] max-w-[420px] md:w-full">
							<div className="t-arte camadas" style={{ overflow: "hidden" }}>
								<div style={{ transform: "scale(2.1)", transformOrigin: "50% 45%" }}>
									<ArteProduto produtoId={produto.id} cor={cor} />
								</div>
							</div>
							<figcaption className="t-suave mt-1.5 text-center text-[13px]">
								As camadas de perto — 0,2 mm cada
							</figcaption>
						</figure>
					</div>
				</div>

				{/* ficha */}
				<div className="p-4">
					<p className="t-sobrancelha" style={{ color: "var(--t-suave)" }}>
						{produto.categoria} · {produto.ocasiao}
					</p>
					<h3 className="mt-1 text-[clamp(1.4rem,6vw,1.9rem)]">{produto.nome}</h3>

					<div className="mt-2 flex items-baseline gap-2">
						{produto.precoDe !== null && <span className="t-preco-de">{preco(produto.precoDe)}</span>}
						<span
							className={`t-preco text-[26px]${produto.precoDe !== null ? " t-preco--oferta" : ""}`}
						>
							{preco(produto.preco)}
						</span>
					</div>

					<p className="t-prazo mt-1.5">
						<IconePrazo tamanho={16} />
						<span>
							Pronto em <strong>{produto.prazo}</strong> · {produto.medidas}
						</span>
					</p>

					<p className="mt-3 text-[16px]">{produto.descricao}</p>

					{/* seletor de cor */}
					<div className="mt-4">
						<p className="text-[15px] font-semibold">
							Cor do filamento:{" "}
							<span style={{ fontWeight: 400, color: "var(--t-suave)" }}>{nomeDaCor(cor)}</span>
						</p>
						<div
							className="mt-2 flex flex-wrap gap-2"
							role="group"
							aria-label="Cor do filamento"
						>
							{produto.cores.map(c => (
								<button
									key={c}
									type="button"
									className="t-amostra"
									aria-pressed={c === cor}
									aria-label={nomeDaCor(c)}
									onClick={() => aoTrocarCor(c)}
								>
									<Carretel cor={c} tamanho={30} />
								</button>
							))}
						</div>
						<p className="t-suave mt-2 text-[14px]">
							Filamento PLA. Se a cor que você quer não está aqui, a gente compra o rolo —
							só avisa que o prazo cresce uns dias.
						</p>
					</div>

					<button
						type="button"
						className="t-botao t-botao--principal mt-4 w-full"
						data-pressionado={comprimindo ? "true" : "false"}
						onClick={adicionar}
					>
						Adicionar ao carrinho
					</button>

					{/* o que sustenta a confiança, aqui embaixo e não no rodapé */}
					<ul className="mt-4 flex flex-col gap-2">
						<li className="t-prazo items-start">
							<span className="shrink-0" style={{ color: "var(--tema-destaque, #1e56d6)" }}>
								<IconeMao tamanho={18} />
							</span>
							<span>Conferida e lixada à mão antes de embalar.</span>
						</li>
						<li className="t-prazo items-start">
							<span className="shrink-0" style={{ color: "var(--tema-destaque, #1e56d6)" }}>
								<IconeCaixa tamanho={18} />
							</span>
							<span>Chegou quebrada? A gente imprime de novo e manda sem cobrar.</span>
						</li>
					</ul>

					<p className="t-nota mt-4 border-t pt-3" style={{ borderColor: "var(--t-linha)" }}>
						Somos nós dois e três impressoras. Imprimimos uma peça de cada vez, na ordem em
						que os pedidos chegam — por isso o prazo é esse e não um dia.
					</p>
				</div>
			</div>
		</div>
	);
}
