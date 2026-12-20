"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MARCA } from "@imprimimos/tokens";
import {
	linkWhatsApp,
	produtoPorId,
	produtos,
	produtosDaSecao,
	secoes,
	temas,
	type Produto,
	type TemaId,
} from "@/dados/catalogo";
import { CapaSecao } from "./capa";
import { CartaoProduto } from "./cartao";
import {
	BarraInferior,
	GavetaCarrinho,
	Toast,
	type LinhaCarrinho,
} from "./carrinho";
import { ArteHeroi, FioElo, Seta } from "./fio";
import { TrechoProduto } from "./produto";
import { SeletorTema } from "./tema";

/**
 * Amostra E — Minimalista divertido.
 *
 * A aposta: minimalismo de verdade (muito branco, pouca coisa na tela,
 * hierarquia só por tamanho e peso) com **um** gesto por tela, sempre o mesmo
 * personagem — o fio.
 *
 * - no herói, o fio sai do bico e imprime a peça, camada por camada;
 * - entre as seções, ele continua descendo pela página num nó;
 * - na capa, ele se dobra no desenho da época;
 * - no cartão e na página de produto, ele é o desenho da peça, e acende em
 *   azul (ou na cor do filamento) no ponto exato em que o dedo encosta.
 *
 * É o que separa esta direção da Tradicional: lá o branco é sobriedade, aqui
 * o branco é o papel onde uma linha só desenha a loja inteira.
 */

const secaoNeutra = secoes.find(s => s.tema === "neutro") ?? secoes[0];
const secaoSazonal = secoes.find(s => s.tema !== "neutro") ?? secoes[0];

/**
 * As capas da seção sazonal.
 *
 * No site de verdade isto é uma linha da tabela de seções, com data de início
 * e fim; a amostra traz as quatro de uma vez para o dono trocar a época no
 * botão e ver a página inteira se vestir. A de Dia dos Professores é a que
 * veio do catálogo — as outras três estão aqui só para a prova.
 */
const CAPAS: Record<TemaId, { etiqueta: string; titulo: string; subtitulo: string }> = {
	neutro: {
		etiqueta: "Coleção do ano inteiro",
		titulo: "Presente que não tem data",
		subtitulo: "O nome de alguém numa peça só. Serve para qualquer mês do ano.",
	},
	natal: {
		etiqueta: "Dezembro",
		titulo: "Natal feito em casa",
		subtitulo: "Enfeite de árvore e lembrancinha de ceia, impressos um a um.",
	},
	professores: {
		etiqueta: "15 de outubro",
		titulo: secaoSazonal.titulo,
		subtitulo: secaoSazonal.subtitulo,
	},
	religioso: {
		etiqueta: "Batizado, comunhão e crisma",
		titulo: "Lembrança da celebração",
		subtitulo: "Peças discretas, com o nome e a data, para entregar na saída.",
	},
};

const ZAP_CONVERSA = `https://wa.me/?text=${encodeURIComponent(
	"Oi! Vi o site e queria falar sobre uma peça personalizada.",
)}`;

/** Os quatro estados do cartão, lado a lado, para o dono comparar. */
const ESTADOS: { rotulo: string; id: string; pressionado?: boolean }[] = [
	{ rotulo: "Normal", id: "chaveiro-nome" },
	{ rotulo: "Pressionado", id: "cortador-estrela", pressionado: true },
	{ rotulo: "Promoção", id: "carimbo-logo" },
	{ rotulo: "Esgotado", id: "letreiro-mesa" },
];

export function Pagina() {
	const [tema, setTema] = useState<TemaId>("neutro");
	const [linhas, setLinhas] = useState<LinhaCarrinho[]>([]);
	const [gaveta, setGaveta] = useState(false);
	const [toast, setToast] = useState<string | null>(null);
	const [pulo, setPulo] = useState(0);

	const adicionar = useCallback((p: Produto) => {
		setLinhas(atual => {
			const existe = atual.some(l => l.produto.id === p.id);
			if (existe) {
				return atual.map(l => (l.produto.id === p.id ? { ...l, qtd: l.qtd + 1 } : l));
			}
			return [...atual, { produto: p, qtd: 1 }];
		});
		setPulo(n => n + 1);
		setToast(`${p.nome} no carrinho`);
	}, []);

	const mudarQtd = useCallback((id: string, passo: number) => {
		setLinhas(atual =>
			atual
				.map(l => (l.produto.id === id ? { ...l, qtd: l.qtd + passo } : l))
				.filter(l => l.qtd > 0),
		);
	}, []);

	const fecharGaveta = useCallback(() => setGaveta(false), []);

	useEffect(() => {
		if (!toast) return;
		const relogio = window.setTimeout(() => setToast(null), 1800);
		return () => window.clearTimeout(relogio);
	}, [toast]);

	const quantidade = useMemo(() => linhas.reduce((s, l) => s + l.qtd, 0), [linhas]);
	const total = useMemo(
		() => linhas.reduce((s, l) => s + l.produto.preco * l.qtd, 0),
		[linhas],
	);
	const linkZap = useMemo(
		() => linkWhatsApp(linhas.flatMap(l => Array<Produto>(l.qtd).fill(l.produto))),
		[linhas],
	);

	const doCarrossel = produtosDaSecao(secaoNeutra);
	const capa = CAPAS[tema];
	const nomeDoTema = temas.find(t => t.id === tema)?.nome ?? "Neutro";
	const destaque = produtoPorId("chaveiro-nome") ?? produtos[0];

	return (
		<div className="mini" data-tema={tema}>
			{/* ------------------------------------------------------ cabeçalho --- */}
			<header className="mi-topo">
				<div className="mi-faixa mi-topo-interno">
					<Link href="/amostras" className="mi-volta">
						<span aria-hidden="true">←</span>
						<span className="ml-1 hidden sm:inline">Amostras</span>
						<span className="sr-only">Voltar para a lista de amostras</span>
					</Link>

					<span className="mi-marca">
						<span className="mi-fio-marca" aria-hidden="true" />
						{MARCA.nome}
					</span>

					<span className="mi-tema-agora">
						<span data-tema={tema} className="mi-ponto" aria-hidden="true" />
						{nomeDoTema}
					</span>
				</div>
			</header>

			<main>
				{/* --------------------------------------------------------- herói --- */}
				<section className="mi-faixa pt-10 pb-2 sm:pt-16">
					<div className="mi-heroi">
						<div className="mi-heroi-texto">
							<p className="mi-olho">Impressão 3D feita à mão</p>
							<h1 className="mi-h1 mt-3">
								Tudo aqui sai
								<br />
								de uma linha só.
							</h1>
							<p className="mi-corpo mt-5">
								Chaveiro, lembrancinha, carimbo, cortador, letreiro. A gente imprime,
								lixa, pinta e entrega — um de cada vez, na cor que você escolher.
							</p>
						</div>

						<div className="mi-heroi-arte camadas">
							<ArteHeroi />
							<span className="mi-heroi-nota">1 fio · 15 camadas</span>
						</div>

						<div className="mi-heroi-acoes mt-6 flex flex-wrap gap-3">
							<a className="mi-btn" href="#colecao">
								Ver a coleção
								<Seta />
							</a>
							<a
								className="mi-btn mi-btn-fantasma"
								href={ZAP_CONVERSA}
								target="_blank"
								rel="noreferrer"
							>
								Falar no WhatsApp
							</a>
						</div>
					</div>

					<div className="mt-10">
						<SeletorTema atual={tema} aoTrocar={setTema} />
					</div>
				</section>

				<FioElo />

				{/* ------------------------------------------- capa neutra + trilho --- */}
				<section className="pb-4" aria-labelledby="mi-mais-pedidos">
					<div className="mi-faixa">
						<CapaSecao
							tema="neutro"
							etiqueta="Coleção"
							titulo={secaoNeutra.titulo}
							subtitulo={secaoNeutra.subtitulo}
							chamada={secaoNeutra.chamada}
							alvo="#colecao"
						/>
						<h2 id="mi-mais-pedidos" className="sr-only">
							{secaoNeutra.titulo}
						</h2>
					</div>

					<div className="trilho mi-trilho mt-6">
						{doCarrossel.map(p => (
							<div key={p.id} className="mi-item-trilho">
								<CartaoProduto produto={p} aoAdicionar={adicionar} />
							</div>
						))}
					</div>
					<p className="mi-faixa mi-medida mt-2">Arraste para o lado para ver mais.</p>
				</section>

				<FioElo className="mi-fio-tema" />

				{/* ----------------------------------------- capa sazonal + grade --- */}
				<section id="colecao" className="mi-secao" aria-labelledby="mi-sazonal">
					<div className="mi-faixa">
						<CapaSecao
							tema={tema}
							etiqueta={capa.etiqueta}
							titulo={capa.titulo}
							subtitulo={capa.subtitulo}
							chamada={secaoSazonal.chamada}
							alvo="#colecao"
						/>
						<h2 id="mi-sazonal" className="sr-only">
							{capa.titulo}
						</h2>

						<div className="mi-grade mt-8">
							{produtos.map(p => (
								<CartaoProduto key={p.id} produto={p} aoAdicionar={adicionar} />
							))}
						</div>
					</div>
				</section>

				<FioElo />

				{/* -------------------------------------------- estados do cartão --- */}
				<section className="pb-10" aria-labelledby="mi-estados">
					<div className="mi-faixa">
						<p className="mi-olho">Para comparar</p>
						<h2 id="mi-estados" className="mi-h2 mt-2">
							O cartão nos quatro estados
						</h2>
						<p className="mi-corpo mt-3">
							Nada depende de passar o mouse: o estado pressionado é o mesmo do hover,
							e é o que o dedo vê no celular.
						</p>
					</div>

					<div className="trilho mi-trilho mt-6">
						{ESTADOS.map(estado => {
							const p = produtoPorId(estado.id);
							if (!p) return null;
							return (
								<div key={estado.rotulo} className="mi-item-trilho">
									<p className="mi-legenda">{estado.rotulo}</p>
									<CartaoProduto
										produto={p}
										aoAdicionar={adicionar}
										pressionado={estado.pressionado}
									/>
								</div>
							);
						})}
					</div>
				</section>

				<FioElo />

				{/* ---------------------------------------------- página de produto --- */}
				<section className="mi-secao">
					<div className="mi-faixa">
						<TrechoProduto produto={destaque} aoAdicionar={adicionar} />
					</div>
				</section>

				{/* ------------------------------------------------------- rodapé --- */}
				<footer className="mi-faixa pb-10">
					<hr className="mi-regra mb-6" />
					<p className="mi-marca">
						<span className="mi-fio-marca" aria-hidden="true" />
						{MARCA.nome}
					</p>
					<p className="mi-medida mt-2 max-w-[42ch]">
						Amostra de direção visual: minimalista divertido. Produtos, preços e prazos
						são fictícios, e o pedido vai para um WhatsApp sem número.
					</p>
				</footer>
			</main>

			<BarraInferior
				quantidade={quantidade}
				total={total}
				pulo={pulo}
				aoAbrir={() => setGaveta(true)}
				linkZap={linkZap}
			/>

			{gaveta && (
				<GavetaCarrinho
					linhas={linhas}
					total={total}
					linkZap={linkZap}
					aoFechar={fecharGaveta}
					aoMudarQtd={mudarQtd}
				/>
			)}

			{toast && <Toast key={pulo} texto={toast} />}
		</div>
	);
}
