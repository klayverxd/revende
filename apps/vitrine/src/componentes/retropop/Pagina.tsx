"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MARCA } from "@imprimimos/tokens";
import {
	produtoPorId,
	produtos,
	produtosDaSecao,
	secoes,
	type Produto,
	type TemaId,
} from "@/dados/catalogo";
import { BarraInferior } from "./BarraInferior";
import { CapaSecao } from "./CapaSecao";
import { CardProduto } from "./CardProduto";
import { CenaImpressao, FaixaArcos, IconeBico, IconeCerto } from "./Motivos";
import { FichaProduto } from "./FichaProduto";
import { SeletorTemaChips, SeletorTemaCompacto } from "./SeletorTema";
import { campanhaDoTema } from "./campanhas";
import { useCarrinho } from "./carrinho";
import { useVisivelUmaVez } from "./useVisivelUmaVez";

const SAZONAL = secoes.find(s => s.tema !== "neutro") ?? secoes[0];
const NEUTRA = secoes.find(s => s.tema === "neutro") ?? secoes[0];
const DESTAQUE = produtoPorId("chaveiro-nome") ?? produtos[0];

/** Os quatro estados que a amostra precisa mostrar lado a lado. */
const ESTADOS: { rotulo: string; produto: Produto | undefined; pressionado?: boolean }[] = [
	{ rotulo: "Normal", produto: produtoPorId("chaveiro-nome") },
	{ rotulo: "Pressionado", produto: produtoPorId("cortador-estrela"), pressionado: true },
	{ rotulo: "Promoção", produto: produtoPorId("carimbo-logo") },
	{ rotulo: "Esgotado", produto: produtoPorId("letreiro-mesa") },
];

export function Pagina() {
	const [tema, setTema] = useState<TemaId>("neutro");
	const [pulso, setPulso] = useState(0);
	const [aviso, setAviso] = useState<string | null>(null);
	const relogio = useRef<ReturnType<typeof setTimeout> | null>(null);
	const carrinho = useCarrinho();
	const heroi = useVisivelUmaVez<HTMLDivElement>();

	const { adicionar } = carrinho;

	const aoAdicionar = useCallback(
		(produto: Produto, cor: string, qtd = 1) => {
			adicionar(produto, cor, qtd);
			setPulso(p => p + 1);
			setAviso(`${produto.nome} no carrinho`);
			if (relogio.current) clearTimeout(relogio.current);
			relogio.current = setTimeout(() => setAviso(null), 2200);
		},
		[adicionar],
	);

	useEffect(() => () => {
		if (relogio.current) clearTimeout(relogio.current);
	}, []);

	const campanha = campanhaDoTema(tema, SAZONAL);
	const produtosSazonais = produtosDaSecao(SAZONAL);
	const produtosNeutros = produtosDaSecao(NEUTRA);

	return (
		<div className="rp rp-respiro-barra min-h-screen" data-tema={tema}>
			{/* ─── Cabeçalho ─────────────────────────────────────────────────── */}
			<header
				className="sticky top-0 z-30 border-b"
				style={{
					background: "color-mix(in oklab, var(--rp-creme) 88%, transparent)",
					borderColor: "var(--rp-contorno)",
					backdropFilter: "blur(10px)",
				}}
			>
				<div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-2">
					<a
						href="#topo"
						className="rp-pilula flex min-h-[44px] items-center gap-1.5 px-3 text-white"
						style={{ backgroundColor: "var(--rp-acao)" }}
					>
						<IconeBico className="size-[18px]" />
						<span className="rp-display text-[0.9375rem]">{MARCA.nome}</span>
					</a>
					<SeletorTemaCompacto valor={tema} aoMudar={setTema} />
				</div>
			</header>

			<main id="topo">
				{/* ─── Herói ───────────────────────────────────────────────────── */}
				<section className="rp-grao relative overflow-hidden">
					<div
						className="rp-listras pointer-events-none absolute inset-x-0 top-0 h-full"
						style={{ color: "var(--rp-mostarda)" }}
						aria-hidden="true"
					/>

					<div className="relative mx-auto max-w-5xl px-4 pb-8 pt-7 md:grid md:grid-cols-2 md:items-center md:gap-10 md:pb-12 md:pt-12">
						<div>
							<p className="rp-etiqueta" style={{ color: "var(--rp-laranja-tinta)" }}>
								Impressão 3D feita em casa
							</p>
							<h1 className="rp-display rp-titulo mt-2 text-balance">
								A gente imprime o presente que você imaginou
							</h1>
							<p
								className="mt-3 max-w-prose text-[1.0625rem]"
								style={{ color: "var(--rp-tinta-suave)" }}
							>
								Chaveiros, lembrancinhas, carimbos, cortadores e miniaturas. Feitos à mão,
								um de cada vez, por um casal — com o seu nome, a sua data e a sua cor.
							</p>

							<div className="mt-5 flex flex-wrap gap-2.5">
								<a href="#mais-pedidos" className="rp-botao rp-botao-acao rp-halo">
									Ver os mais pedidos
								</a>
								<a href="#peca" className="rp-botao rp-botao-contorno">
									Ver uma peça de perto
								</a>
							</div>
						</div>

						<div ref={heroi.ref} className="mt-6 md:mt-0">
							<CenaImpressao
								imprimindo={heroi.visivel}
								className="mx-auto block w-full max-w-[420px]"
							/>
						</div>
					</div>

					{/* Assinatura: as linhas de camada atravessando a página */}
					<div
						className="camadas relative mx-4 rounded-2xl px-4 py-3"
						style={{ backgroundColor: "var(--rp-creme-quente)" }}
					>
						<ul className="mx-auto flex max-w-5xl flex-wrap justify-center gap-x-5 gap-y-1 text-center text-sm">
							<li>Feito à mão, peça por peça</li>
							<li aria-hidden="true" style={{ color: "var(--rp-contorno-forte)" }}>
								·
							</li>
							<li>Pronto em 2 a 7 dias</li>
							<li aria-hidden="true" style={{ color: "var(--rp-contorno-forte)" }}>
								·
							</li>
							<li>O pedido fecha no WhatsApp</li>
						</ul>
					</div>

					<div className="mt-6">
						<SeletorTemaChips valor={tema} aoMudar={setTema} />
					</div>
				</section>

				{/* ─── Seção sazonal: capa + carrossel ─────────────────────────── */}
				<section className="mt-8 px-4">
					<CapaSecao
						etiqueta={campanha.etiqueta}
						titulo={campanha.titulo}
						subtitulo={campanha.subtitulo}
						chamada={campanha.chamada}
						tema={tema}
						destino="#mais-pedidos"
					/>
				</section>

				<div className="trilho rp-trilho rp-trilho-cards mt-4 pb-2">
					{produtosSazonais.map((p, i) => (
						<CardProduto
							key={p.id}
							produto={p}
							tom={i}
							onAdicionar={(produto, cor) => aoAdicionar(produto, cor)}
						/>
					))}
					<a
						href="#mais-pedidos"
						className="rp-reage grid place-items-center rounded-[22px] px-4 text-center"
						style={{
							border: "2px dashed var(--rp-contorno-forte)",
							color: "var(--rp-laranja-tinta)",
						}}
					>
						<span className="rp-display text-lg">
							Ver a coleção
							<br />
							inteira →
						</span>
					</a>
				</div>

				{/* ─── Seção neutra: capa + grade de 6 ─────────────────────────── */}
				<section id="mais-pedidos" className="mt-10 scroll-mt-20 px-4">
					<CapaSecao
						etiqueta="Direto da impressora"
						titulo={NEUTRA.titulo}
						subtitulo={NEUTRA.subtitulo}
						chamada={NEUTRA.chamada}
						tema="neutro"
						destino="#peca"
					/>

					<div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
						{produtosNeutros.map((p, i) => (
							<CardProduto
								key={p.id}
								produto={p}
								tom={i}
								onAdicionar={(produto, cor) => aoAdicionar(produto, cor)}
							/>
						))}
					</div>
				</section>

				{/* ─── Trecho da página de produto ─────────────────────────────── */}
				<section id="peca" className="mt-12 scroll-mt-20 px-4">
					<FaixaArcos cor="var(--rp-mostarda)" className="mb-5 opacity-60" altura={12} />
					<p className="rp-etiqueta" style={{ color: "var(--rp-laranja-tinta)" }}>
						Um pedaço da página de produto
					</p>
					<div className="mx-auto mt-4 max-w-5xl">
						<FichaProduto produto={DESTAQUE} onAdicionar={aoAdicionar} />
					</div>
				</section>

				{/* ─── Os estados do card ──────────────────────────────────────── */}
				<section className="mt-14 px-4">
					<div className="mx-auto max-w-5xl">
						<h2 className="rp-display rp-titulo-secao text-balance">
							O mesmo card, em quatro situações
						</h2>
						<p className="mt-2 max-w-prose" style={{ color: "var(--rp-tinta-suave)" }}>
							No celular não existe hover: o que o dedo faz é pressionar. O estado
							pressionado é o mesmo efeito do hover do computador — a peça afunda e a
							sombra encolhe.
						</p>

						<div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
							{ESTADOS.map(e =>
								e.produto ? (
									<div key={e.rotulo}>
										<p
											className="rp-etiqueta mb-1.5 text-[0.6875rem]"
											style={{ color: "var(--rp-laranja-tinta)" }}
										>
											{e.rotulo}
										</p>
										<CardProduto
											produto={e.produto}
											tom={1}
											pressionado={e.pressionado}
											onAdicionar={(produto, cor) => aoAdicionar(produto, cor)}
										/>
									</div>
								) : null,
							)}
						</div>

						{/* Skeleton com o padrão das linhas de camada */}
						<p
							className="rp-etiqueta mt-8 text-[0.6875rem]"
							style={{ color: "var(--rp-laranja-tinta)" }}
						>
							Carregando
						</p>
						<div className="mt-1.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
							{[0, 1].map(i => (
								<div key={i} className="rp-cartao overflow-hidden p-2">
									<div className="rp-esqueleto rp-arco aspect-square w-full" />
									<div className="rp-esqueleto mt-2.5 h-3.5 w-3/4 rounded-full" />
									<div className="rp-esqueleto mt-2 h-3.5 w-1/2 rounded-full" />
									<div className="rp-esqueleto mt-3 h-11 w-full rounded-full" />
								</div>
							))}
						</div>
					</div>
				</section>

				{/* ─── Rodapé ──────────────────────────────────────────────────── */}
				<footer className="mt-14">
					<FaixaArcos cor="var(--rp-creme-quente)" altura={16} />
					<div
						className="rp-grao relative px-4 py-8"
						style={{ backgroundColor: "var(--rp-creme-quente)" }}
					>
						<div className="relative mx-auto max-w-5xl">
							<span
								className="rp-pilula inline-flex min-h-[44px] items-center gap-1.5 px-3 text-white"
								style={{ backgroundColor: "var(--rp-acao)" }}
							>
								<IconeBico className="size-[18px]" />
								<span className="rp-display text-[0.9375rem]">{MARCA.nome}</span>
							</span>
							<p className="mt-3 max-w-prose" style={{ color: "var(--rp-tinta-suave)" }}>
								Amostra de direção visual — <strong>Retropop</strong>. Produtos, preços e
								fotos são fictícios, só para comparar as direções.
							</p>
						</div>
					</div>
				</footer>
			</main>

			{/* ─── Toast ───────────────────────────────────────────────────────── */}
			<div
				aria-live="polite"
				className="pointer-events-none fixed inset-x-0 bottom-[calc(92px+env(safe-area-inset-bottom))] z-40 flex justify-center px-4"
			>
				{aviso && (
					<p
						className="rp-toast rp-pilula flex items-center gap-2 px-4 py-2.5 text-[0.9375rem] font-semibold shadow-lg"
						style={{
							background: "var(--rp-tinta)",
							color: "var(--rp-creme)",
						}}
					>
						<IconeCerto className="size-5" />
						{aviso}
					</p>
				)}
			</div>

			<BarraInferior
				itens={carrinho.itens}
				quantidade={carrinho.quantidade}
				total={carrinho.total}
				paraMensagem={carrinho.paraMensagem}
				pulso={pulso}
				mudarQtd={carrinho.mudarQtd}
				remover={carrinho.remover}
			/>
		</div>
	);
}
