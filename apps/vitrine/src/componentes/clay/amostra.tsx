"use client";

import { useEffect, useRef, useState } from "react";
import { MARCA } from "@imprimimos/tokens";
import {
	produtoPorId,
	produtosDaSecao,
	secoes,
	temas,
	type Produto,
	type TemaId,
} from "@/dados/catalogo";
import { CenaDoBico } from "./arte";
import { CapaSecao, copiaSazonal } from "./capa";
import { Carrinho } from "./carrinho";
import { CartaoProduto } from "./cartao";
import { TrechoDeProduto } from "./detalhe";
import { QuadroDeEstados } from "./estados";
import { useVisivelUmaVez } from "./usar-visivel";

/**
 * Amostra Soft 3D / Claymorphism da Vitrine.
 *
 * Construída em 390px e conferida em 360px; o desktop é a adaptação que vem
 * depois (duas colunas viram três, a barra do rodapé se centraliza).
 *
 * A direção inteira é a mesma receita de massinha repetida: canto muito
 * arredondado, sombra por dentro e por fora no mesmo elemento, pastel
 * saturado. A peça impressa tem volume de verdade, e é esse o argumento —
 * a interface é feita do mesmo material do produto.
 *
 * Onde o claymorphism costuma falhar (contraste), a regra desta amostra é
 * dura: **a sombra nunca é informação**. Todo controle tem borda escura de
 * 2px ou preenchimento saturado com texto branco, e nenhum texto sai em cor
 * pastel. Veja as razões conferidas nos comentários de `clay.css`,
 * `cartao.tsx` e `capa.tsx`.
 */

const secaoSazonal = secoes.find(s => s.tema !== "neutro") ?? secoes[0];
const secaoNeutra = secoes.find(s => s.tema === "neutro") ?? secoes[0];
const produtoEmDestaque = produtoPorId("chaveiro-nome");

export function AmostraClay() {
	const [tema, setTema] = useState<TemaId>("neutro");
	const [itens, setItens] = useState<Produto[]>([]);
	const [carrinhoAberto, setCarrinhoAberto] = useState(false);
	const [pulo, setPulo] = useState(0);
	const [aviso, setAviso] = useState<string | null>(null);
	const relogio = useRef<number | null>(null);

	const heroi = useVisivelUmaVez<HTMLDivElement>();

	useEffect(() => {
		return () => {
			if (relogio.current !== null) window.clearTimeout(relogio.current);
		};
	}, []);

	function adicionar(produto: Produto, rotulo?: string) {
		setItens(atual => [...atual, produto]);
		setPulo(n => n + 1);
		setAviso(`${rotulo ?? produto.nome} no carrinho`);
		if (relogio.current !== null) window.clearTimeout(relogio.current);
		relogio.current = window.setTimeout(() => setAviso(null), 2600);
	}

	function remover(id: string) {
		setItens(atual => {
			const posicao = atual.findIndex(item => item.id === id);
			if (posicao < 0) return atual;
			return [...atual.slice(0, posicao), ...atual.slice(posicao + 1)];
		});
	}

	const sazonal = copiaSazonal(tema, secaoSazonal);
	const temaAtual = temas.find(t => t.id === tema);

	return (
		<div className="clay" data-tema={tema}>
			{/* ---------- Seletor de tema: visível o tempo todo, no topo ---------- */}
			<header
				className="sticky top-0 z-30"
				style={{
					backgroundColor: "#f6f3fb",
					borderBottom: "1.5px solid var(--barro-borda-leve)",
				}}
			>
				<div
					className="trilho mx-auto max-w-5xl items-center px-3 py-2"
					role="group"
					aria-label="Tema sazonal da loja"
				>
					<span className="t-2 shrink-0 pr-1 text-[13px] font-bold uppercase tracking-[0.08em]">
						Tema
					</span>
					{temas.map(opcao => (
						<button
							key={opcao.id}
							type="button"
							className="barro-chip"
							aria-pressed={opcao.id === tema}
							onClick={() => setTema(opcao.id)}
						>
							{opcao.nome}
						</button>
					))}
				</div>
			</header>

			<main className="barro-fim-da-pagina mx-auto max-w-5xl px-4" aria-label="Amostra em massinha">
				{/* ---------- Topo: a assinatura da impressão 3D ---------- */}
				<section className="pt-6 sm:pt-10">
					<p className="t-destaque text-[14px] font-bold uppercase tracking-[0.14em]">
						{MARCA.nome}
					</p>
					<h1 className="t-1 mt-2 text-[32px] sm:text-[48px]">
						Peças impressas em 3D, feitas à mão por um casal
					</h1>
					<p className="t-1 mt-3 max-w-prose text-[17px]">
						Chaveiro, lembrancinha, carimbo, cortador e miniatura — com o nome de quem vai
						ganhar. A gente imprime, lixa e pinta uma por uma.
					</p>

					<div
						ref={heroi.ref}
						className="barro-leito mt-5"
					>
						<div
							className={`barro-placa relative overflow-hidden px-4 pb-3 pt-5 ${
								heroi.visivel ? "imprimindo" : ""
							}`}
							style={{ backgroundColor: "var(--tema-capa)" }}
						>
							<div className="camadas barro-camadas" />
							<CenaDoBico className="relative mx-auto block w-full max-w-[460px]" />
						</div>
					</div>

					<ul className="mt-4 flex flex-wrap gap-2">
						{["Feito sob encomenda", "Enviamos para todo o Brasil", "Arte aprovada antes"].map(
							selo => (
								<li
									key={selo}
									className="barro-cova t-1 px-3 py-2 text-[14px] font-semibold"
								>
									{selo}
								</li>
							),
						)}
					</ul>
				</section>

				{/* ---------- Capa sazonal: segue o tema escolhido lá em cima ---------- */}
				<section className="mt-9">
					<CapaSecao
						chave="sazonal"
						rotulo={`Coleção · ${temaAtual?.nome ?? "Neutro"}`}
						copia={sazonal}
					/>
					<ul className="trilho mt-4 pb-2">
						{produtosDaSecao(secaoSazonal).map(produto => (
							<li key={produto.id} className="flex w-[64vw] max-w-[220px]">
								<CartaoProduto
									produto={produto}
									onAdicionar={adicionar}
									className="w-full"
								/>
							</li>
						))}
					</ul>
					<p className="t-2 mt-1 text-[14px]">Deslize para o lado para ver o resto.</p>
				</section>

				{/* ---------- Capa neutra: pele fixa, para comparar ---------- */}
				<section className="mt-9" id="grade">
					<CapaSecao
						chave="neutra"
						rotulo="Sempre na loja"
						copia={{
							titulo: secaoNeutra.titulo,
							subtitulo: secaoNeutra.subtitulo,
							chamada: secaoNeutra.chamada,
						}}
						temaFixo="neutro"
					/>
					<ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
						{produtosDaSecao(secaoNeutra).map(produto => (
							<li key={produto.id} className="flex">
								<CartaoProduto
									produto={produto}
									onAdicionar={adicionar}
									className="w-full"
								/>
							</li>
						))}
					</ul>
				</section>

				{/* ---------- Os quatro estados do cartão ---------- */}
				<section className="mt-10">
					<h2 className="t-1 text-[22px]">O cartão nos quatro estados</h2>
					<p className="t-2 mt-1 max-w-prose text-[15px]">
						O risco desta direção é a sombra macia virar o único sinal de que algo é
						clicável. Aqui ela não é: o contorno, a borda do botão e o texto sustentam o
						contraste sozinhos, com a sombra apagada.
					</p>
					<div className="mt-4">
						<QuadroDeEstados onAdicionar={adicionar} />
					</div>
				</section>

				{/* ---------- Trecho da página de produto ---------- */}
				{produtoEmDestaque && (
					<section className="mt-10">
						<h2 className="t-1 text-[22px]">Na página da peça</h2>
						<p className="t-2 mt-1 max-w-prose text-[15px]">
							A cor do filamento vem em amostras redondas, com aro escuro e o nome escrito
							ao lado — cor nunca é o único sinal.
						</p>
						<div className="mt-4 max-w-md">
							<TrechoDeProduto produto={produtoEmDestaque} onAdicionar={adicionar} />
						</div>
					</section>
				)}

				<p className="t-2 mt-10 text-[14px]">
					Amostra de direção visual. Produtos, preços e fotos são fictícios.
				</p>
			</main>

			<Carrinho
				itens={itens}
				aberto={carrinhoAberto}
				onAlternar={() => setCarrinhoAberto(a => !a)}
				onRemover={remover}
				pulo={pulo}
				aviso={aviso}
			/>
		</div>
	);
}
