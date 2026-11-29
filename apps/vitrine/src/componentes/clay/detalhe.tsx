"use client";

import { useState, type CSSProperties } from "react";
import { preco, type Produto } from "@/dados/catalogo";
import { PecaDeBarro, palcoDoProduto } from "./arte";

/**
 * Trecho da página de produto, com o seletor de cor em amostras redondas de
 * filamento. Trocar a cor repinta a peça com uma transição curta (220ms).
 *
 * Duas decisões de acessibilidade que valem para toda a direção:
 * - a amostra de cor nunca é só uma bolinha colorida: tem aro escuro de 2px
 *   (o branco não sumiria no fundo claro), `aria-pressed`, e o nome da cor
 *   escolhida aparece escrito ao lado — cor nunca é o único canal;
 * - o alvo de toque é 44x44px, mesmo com a bolinha visual em 34px.
 */

const NOMES_DE_COR: Record<string, string> = {
	"#1e56d6": "Azul Imprimimos",
	"#e7000b": "Vermelho",
	"#16a34a": "Verde",
	"#ffc23d": "Amarelo",
	"#0a0a0a": "Preto",
	"#ffffff": "Branco",
};

function nomeDaCor(hex: string): string {
	return NOMES_DE_COR[hex.toLowerCase()] ?? hex.toUpperCase();
}

/** A bolinha imita o carretel visto de cima: espiras concêntricas e brilho. */
function fundoDeFilamento(cor: string): CSSProperties {
	return {
		backgroundColor: cor,
		backgroundImage:
			"radial-gradient(circle at 34% 26%, rgb(255 255 255 / 0.5), transparent 58%), " +
			"repeating-radial-gradient(circle at 50% 50%, rgb(23 26 53 / 0.16) 0 1px, transparent 1px 4px)",
	};
}

interface DetalheProps {
	produto: Produto;
	/** O rótulo já vem pronto, com a cor escolhida, para o aviso do carrinho. */
	onAdicionar: (produto: Produto, rotulo: string) => void;
}

export function TrechoDeProduto({ produto, onAdicionar }: DetalheProps) {
	const [cor, setCor] = useState(produto.cores[0] ?? "#1e56d6");
	const [comprimindo, setComprimindo] = useState(false);

	function adicionar() {
		setComprimindo(true);
		window.setTimeout(() => setComprimindo(false), 280);
		onAdicionar(produto, `${produto.nome} em ${nomeDaCor(cor)}`);
	}

	return (
		<article className="barro overflow-hidden">
			<div
				className="barro-palco relative"
				style={{ "--massa-palco": palcoDoProduto(produto.id) } as CSSProperties}
			>
				<div className="camadas barro-camadas" />
				<PecaDeBarro
					produtoId={produto.id}
					cor={cor}
					rotulo={`${produto.nome} em ${nomeDaCor(cor)}`}
					className="relative mx-auto block w-[72%] max-w-[260px] py-4"
				/>
			</div>

			<div className="p-5">
				<p className="t-2 text-[13px] font-semibold uppercase tracking-wide">
					{produto.categoria} · {produto.ocasiao}
				</p>
				<h3 className="t-1 mt-1 text-[24px]">{produto.nome}</h3>
				<p className="t-1 mt-2 text-[16px]">{produto.descricao}</p>

				<p className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
					<strong className="t-1 text-[26px] font-bold">{preco(produto.preco)}</strong>
					<span className="t-2 text-[15px]">
						{produto.medidas} · pronto em {produto.prazo}
					</span>
				</p>

				<div className="mt-5" role="group" aria-label="Cor do filamento">
					<p className="t-1 text-[15px] font-semibold">
						Cor do filamento:{" "}
						<span className="t-2 font-normal">{nomeDaCor(cor)}</span>
					</p>
					<div className="mt-2 flex flex-wrap items-center gap-1">
						{produto.cores.map(opcao => (
							<button
								key={opcao}
								type="button"
								className="barro-filamento"
								aria-pressed={opcao === cor}
								aria-label={nomeDaCor(opcao)}
								onClick={() => setCor(opcao)}
							>
								<span style={fundoDeFilamento(opcao)} />
							</button>
						))}
					</div>
				</div>

				<button
					type="button"
					className={`barro-botao barro-botao-tema mt-5 w-full ${
						comprimindo ? "barro-comprimindo" : ""
					}`}
					onClick={adicionar}
				>
					Adicionar ao carrinho
				</button>
				<p className="t-2 mt-2 text-center text-[14px]">
					Fechamos o pedido pelo WhatsApp, com a arte aprovada antes de imprimir.
				</p>
			</div>
		</article>
	);
}
