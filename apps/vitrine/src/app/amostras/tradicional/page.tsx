"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MARCA } from "@imprimimos/tokens";
import {
	linkWhatsApp,
	preco,
	produtoPorId,
	produtos,
	produtosDaSecao,
	secoes,
	type Produto,
	type TemaId,
} from "@/dados/catalogo";
import {
	ArteTopo,
	Bico,
	IconeCaixa,
	IconeMao,
	IconePrazo,
	ReguaCamadas,
} from "@/componentes/tradicional/arte";
import { useAoEntrar } from "@/componentes/tradicional/ao-entrar";
import { CapaSecao } from "@/componentes/tradicional/capa";
import {
	BarraInferior,
	GavetaCarrinho,
	Toast,
	type LinhaCarrinho,
} from "@/componentes/tradicional/carrinho";
import { CartaoEsqueleto, CartaoProduto } from "@/componentes/tradicional/cartao";
import { TrechoProduto } from "@/componentes/tradicional/produto";
import { SeletorTema } from "@/componentes/tradicional/tema";

/**
 * Amostra D — Tradicional (loja de confiança).
 *
 * A aposta: a direção tradicional só funciona se o artesanal aparecer. Uma
 * loja séria que não diz quem imprime vira prateleira — e prateleira é
 * exatamente o que este negócio não é. Então o "feito à mão" não está num
 * selo decorativo: está no prazo real impresso em cada cartão, no número de
 * impressoras dito em voz alta, na nota em itálico do ateliê e nas linhas de
 * camada que fazem o lugar do ornamento clássico.
 *
 * A confiança aqui não vem de parecer grande. Vem de parecer honesto: o prazo
 * é por peça, o total está sempre à vista, o esgotado continua com preço, e a
 * oferta diz quanto você economiza.
 */

/** As capas sazonais. No site real isto é uma linha da tabela de seções. */
const CAPAS: Record<
	TemaId,
	{ sobrancelha: string; titulo: string; subtitulo: string; chamada: string }
> = {
	neutro: {
		sobrancelha: "Coleção da casa",
		titulo: "O nome de alguém, numa peça só",
		subtitulo:
			"Serve para o ano inteiro: aniversário, chá de bebê, amigo secreto. Você escolhe a cor do filamento e a gente imprime.",
		chamada: "Ver a coleção",
	},
	natal: {
		sobrancelha: "Dezembro · pedidos até dia 10",
		titulo: "Natal impresso em casa",
		subtitulo:
			"Enfeite de árvore, lembrancinha de ceia e plaquinha de lugar à mesa. A fila de dezembro fecha cedo — a gente avisa quando enche.",
		chamada: "Ver o Natal",
	},
	professores: {
		sobrancelha: "15 de outubro",
		titulo: "Dia dos Professores",
		subtitulo:
			"Lembrancinha que a turma inteira dá, com o nome da professora em relevo. A partir de dez peças, o preço cai.",
		chamada: "Ver a coleção",
	},
	religioso: {
		sobrancelha: "Batizado, primeira comunhão e crisma",
		titulo: "Para o dia da bênção",
		subtitulo:
			"Lembrancinha sóbria, com o nome de quem recebe e a data. Em branco, em azul ou na cor da festa.",
		chamada: "Ver a coleção",
	},
};

/** Os selos: prazo e garantia, que é o que esta direção precisa mostrar. */
const SELOS = [
	{
		icone: IconePrazo,
		titulo: "Prazo por peça, não por loja",
		texto:
			"Cada produto mostra o prazo dele. Chaveiro em 2 dias, miniatura em 15 — porque é pintada à mão.",
	},
	{
		icone: IconeMao,
		titulo: "Conferida uma a uma",
		texto: "A gente lixa, monta e confere cada peça antes de embalar. Se não passar, imprime de novo.",
	},
	{
		icone: IconeCaixa,
		titulo: "Chegou quebrada, a gente refaz",
		texto: "Sem discussão e sem cobrar o segundo envio. Em três anos aconteceu quatro vezes.",
	},
];

export default function AmostraTradicional() {
	const [tema, setTema] = useState<TemaId>("neutro");
	const [itens, setItens] = useState<{ id: string; cor: string }[]>([]);
	const [gaveta, setGaveta] = useState(false);
	const [aviso, setAviso] = useState<{ texto: string; n: number } | null>(null);
	const [filtro, setFiltro] = useState("Tudo");
	const [cor, setCor] = useState("#1E56D6");

	const topo = useAoEntrar<HTMLDivElement>();

	const capa = CAPAS[tema];
	const secaoSazonal = secoes.find(s => s.tema !== "neutro") ?? secoes[0];
	const secaoNeutra = secoes.find(s => s.tema === "neutro") ?? secoes[0];

	const daGrade = produtosDaSecao(secaoNeutra);
	const categorias = useMemo(
		() => ["Tudo", ...Array.from(new Set(daGrade.map(p => p.categoria)))],
		[daGrade],
	);
	const grade = filtro === "Tudo" ? daGrade : daGrade.filter(p => p.categoria === filtro);

	const linhas: LinhaCarrinho[] = useMemo(() => {
		const mapa = new Map<string, LinhaCarrinho>();
		for (const item of itens) {
			const produto = produtoPorId(item.id);
			if (!produto) continue;
			const atual = mapa.get(item.id);
			if (atual) atual.qtd += 1;
			else mapa.set(item.id, { produto, qtd: 1, cor: item.cor });
		}
		return [...mapa.values()];
	}, [itens]);

	const total = linhas.reduce((s, l) => s + l.produto.preco * l.qtd, 0);
	const expandido: Produto[] = linhas.flatMap(l =>
		Array.from({ length: l.qtd }, () => l.produto),
	);
	const linkZap = linkWhatsApp(expandido);

	useEffect(() => {
		if (!aviso) return;
		const t = window.setTimeout(() => setAviso(null), 2200);
		return () => window.clearTimeout(t);
	}, [aviso]);

	function adicionar(produto: Produto, escolhida?: string) {
		setItens(atual => [...atual, { id: produto.id, cor: escolhida ?? produto.cores[0] }]);
		setAviso({ texto: `${produto.nome} no carrinho`, n: Date.now() });
	}

	function tirar(id: string) {
		setItens(atual => {
			const i = atual.findIndex(x => x.id === id);
			if (i < 0) return atual;
			const copia = [...atual];
			copia.splice(i, 1);
			return copia;
		});
	}

	function avisar(produto: Produto) {
		setAviso({ texto: `A gente avisa quando "${produto.nome}" voltar`, n: Date.now() });
	}

	const destaque = produtoPorId("chaveiro-nome") ?? produtos[0];
	const promocional = produtoPorId("carimbo-logo") ?? produtos[0];
	const esgotado = produtoPorId("letreiro-mesa") ?? produtos[0];

	return (
		<div data-tema={tema}>
			{/* ---------------------------------------------------- faixa de topo */}
			<div
				className="border-b text-center"
				style={{ backgroundColor: "var(--t-creme)", borderColor: "var(--t-linha)" }}
			>
				<p className="t-faixa py-2 text-[13px]" style={{ color: "var(--t-suave)" }}>
					Enviamos para o Brasil todo · O pedido fecha pelo WhatsApp
				</p>
			</div>

			{/* ----------------------------------------------------------- letreiro */}
			<header className="border-b" style={{ borderColor: "var(--t-linha)" }}>
				<div className="t-faixa py-4">
					<Link
						href="/amostras"
						className="flex items-center justify-center gap-2"
						style={{ color: "var(--t-tinta)" }}
					>
						<span style={{ color: "var(--t-marca)" }}>
							<Bico tamanho={26} />
						</span>
						<span className="t-serif text-[22px] tracking-[0.02em]">{MARCA.nome}</span>
					</Link>
					<p
						className="mt-1 text-center text-[12px] tracking-[0.18em] uppercase"
						style={{ color: "var(--t-suave)" }}
					>
						Impressão 3D feita em casa
					</p>

					<div className="mt-3">
						<label>
							<span className="sr-only">Buscar na loja</span>
							<input
								type="search"
								className="t-busca"
								placeholder="Buscar chaveiro, carimbo, letreiro…"
							/>
						</label>
					</div>
				</div>
			</header>

			<main style={{ paddingBottom: "calc(96px + env(safe-area-inset-bottom))" }}>
				{/* -------------------------------------------------------- abertura */}
				<section className="t-faixa pt-7 pb-2 t-centro">
					<p className="t-sobrancelha">Feito por nós dois</p>
					<h1 className="mt-2 text-[clamp(2rem,9vw,3.4rem)]">
						Um presente impresso
						<br />
						uma peça de cada vez
					</h1>
					<p className="mx-auto mt-3 max-w-[46ch] text-[17px]">
						Chaveiro, carimbo, letreiro, cortador e miniatura. Você manda o nome e escolhe a
						cor do filamento; a máquina é nossa e fica aqui em casa.
					</p>

					<div ref={topo.ref} className="mx-auto mt-5 max-w-[420px]">
						<div className="t-moldura camadas p-3">
							<ArteTopo cor={cor} imprimindo={topo.visivel} />
						</div>
					</div>

					<div className="mx-auto mt-4 flex max-w-[420px] flex-col gap-2 sm:flex-row">
						<a href="#grade" className="t-botao t-botao--principal flex-1">
							Ver os mais pedidos
						</a>
						<a href="#produto" className="t-botao t-botao--contorno flex-1">
							Como a gente trabalha
						</a>
					</div>
				</section>

				{/* ------------------------------------------------------------ selos */}
				<section className="t-faixa mt-7">
					<ReguaCamadas />
					<ul className="mt-4 grid gap-3 md:grid-cols-3">
						{SELOS.map(selo => {
							const Icone = selo.icone;
							return (
								<li key={selo.titulo} className="t-selo">
									<span className="shrink-0" style={{ color: "var(--tema-destaque, #1e56d6)" }}>
										<Icone tamanho={26} />
									</span>
									<span>
										<span className="t-selo-titulo block">{selo.titulo}</span>
										<span className="t-suave mt-0.5 block text-[14px]">{selo.texto}</span>
									</span>
								</li>
							);
						})}
					</ul>
				</section>

				{/* ---------------------------------------------- seletor de tema */}
				<section className="t-faixa mt-7">
					<SeletorTema atual={tema} aoTrocar={setTema} />
				</section>

				{/* ------------------------------------------------- seção sazonal */}
				<section className="t-faixa mt-8">
					<CapaSecao
						tema={tema}
						sobrancelha={capa.sobrancelha}
						titulo={capa.titulo}
						subtitulo={capa.subtitulo}
						chamada={capa.chamada}
					/>
				</section>

				<div className="trilho mt-4 px-4 pb-1">
					{produtosDaSecao(secaoSazonal).map(p => (
						<CartaoProduto
							key={p.id}
							produto={p}
							aoAdicionar={adicionar}
							aoAvisar={avisar}
							noTrilho
						/>
					))}
				</div>
				<p className="t-faixa mt-2 text-[13px]" style={{ color: "var(--t-suave)" }}>
					Arraste para o lado para ver o resto da coleção.
				</p>

				{/* -------------------------------------------------- seção neutra */}
				<section id="grade" className="t-faixa mt-9 scroll-mt-4">
					<CapaSecao
						tema="neutro"
						sobrancelha="Toda semana na bancada"
						titulo={secaoNeutra.titulo}
						subtitulo={secaoNeutra.subtitulo}
						chamada={secaoNeutra.chamada}
						href="#grade"
					/>

					<div
						className="trilho mt-4 gap-2"
						role="group"
						aria-label="Filtrar por categoria"
					>
						{categorias.map(c => (
							<button
								key={c}
								type="button"
								className="t-chip"
								aria-pressed={c === filtro}
								onClick={() => setFiltro(c)}
							>
								{c}
							</button>
						))}
					</div>

					<div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
						{grade.map(p => (
							<div key={`${filtro}-${p.id}`} className="t-entra flex">
								<CartaoProduto produto={p} aoAdicionar={adicionar} aoAvisar={avisar} />
							</div>
						))}
					</div>
					{grade.length === 0 && (
						<p className="t-suave mt-4">Nada nesta categoria por enquanto.</p>
					)}
				</section>

				{/* -------------------------------------------- estados do cartão */}
				<section className="mt-10">
					<div className="t-faixa t-centro">
						<ReguaCamadas />
						<h2 className="mt-4 text-[clamp(1.4rem,6vw,2rem)]">O cartão em todos os estados</h2>
						<p className="t-suave mx-auto mt-1 max-w-[46ch]">
							No celular não existe hover. O que o mouse faz aqui — moldura azul e um
							milímetro de elevação — o dedo também faz, no toque.
						</p>
					</div>

					<div className="trilho mt-4 px-4 pb-1">
						{[
							{ rotulo: "Normal", no: <CartaoProduto produto={destaque} aoAdicionar={adicionar} noTrilho /> },
							{
								rotulo: "Pressionado / hover",
								no: <CartaoProduto produto={destaque} aoAdicionar={adicionar} pressionado noTrilho />,
							},
							{
								rotulo: "Promoção",
								no: <CartaoProduto produto={promocional} aoAdicionar={adicionar} noTrilho />,
							},
							{
								rotulo: "Esgotado",
								no: (
									<CartaoProduto
										produto={esgotado}
										aoAdicionar={adicionar}
										aoAvisar={avisar}
										noTrilho
									/>
								),
							},
							{ rotulo: "Carregando", no: <CartaoEsqueleto /> },
						].map(estado => (
							<div key={estado.rotulo}>
								<p className="mb-2 text-[14px] font-semibold">{estado.rotulo}</p>
								{estado.no}
							</div>
						))}
					</div>
				</section>

				{/* ------------------------------------------- trecho do produto */}
				<section id="produto" className="t-faixa mt-10 scroll-mt-4">
					<div className="t-centro">
						<ReguaCamadas />
						<h2 className="mt-4 text-[clamp(1.4rem,6vw,2rem)]">Dentro de um produto</h2>
						<p className="t-suave mx-auto mt-1 mb-4 max-w-[46ch]">
							A amostra de cor é um carretel de filamento, e a peça troca junto.
						</p>
					</div>
					<TrechoProduto
						produto={destaque}
						cor={cor}
						aoTrocarCor={setCor}
						aoAdicionar={adicionar}
					/>
				</section>

				{/* ------------------------------------------- como trabalhamos */}
				<section className="t-faixa mt-10">
					<div className="t-moldura camadas p-5 t-centro">
						<p className="t-sobrancelha">Como trabalhamos, sem arredondar</p>
						<ul className="mt-3 grid grid-cols-3 gap-2">
							{[
								{ n: "2", o: "pessoas" },
								{ n: "3", o: "impressoras" },
								{ n: "41", o: "peças na semana passada" },
							].map(d => (
								<li key={d.o}>
									<p className="t-serif text-[30px]" style={{ color: "var(--t-marca)" }}>
										{d.n}
									</p>
									<p className="t-suave text-[14px] leading-tight">{d.o}</p>
								</li>
							))}
						</ul>
						<p className="t-nota mx-auto mt-4 max-w-[52ch]">
							Não somos uma fábrica, e isso muda o que dá para prometer. Se a fila estiver
							cheia, a gente diz antes de você pagar — e não antes de você desistir.
						</p>
					</div>
				</section>

				{/* ----------------------------------------------------------- rodapé */}
				<footer className="mt-10 border-t" style={{ borderColor: "var(--t-linha)" }}>
					<div style={{ backgroundColor: "var(--t-creme)" }}>
						<div className="t-faixa py-8 t-centro">
							<span style={{ color: "var(--t-marca)" }} className="inline-flex">
								<Bico tamanho={30} />
							</span>
							<p className="t-serif mt-1 text-[22px]">{MARCA.nome}</p>
							<p className="t-suave mx-auto mt-1 max-w-[46ch] text-[15px]">
								Impressão 3D feita em casa por um casal. Cada peça sai de uma máquina
								nossa, uma de cada vez.
							</p>

							<div className="mx-auto mt-5 max-w-[320px]">
								<ReguaCamadas />
							</div>

							<p className="t-suave mt-4 text-[14px]">
								Amostra de direção visual — produtos e números fictícios.{" "}
								<Link href="/amostras" className="underline">
									Ver as outras direções
								</Link>
								.
							</p>
							<p className="t-suave mt-1 text-[14px]">
								A peça mais barata desta amostra sai por{" "}
								{preco(Math.min(...produtos.map(p => p.preco)))}.
							</p>
						</div>
					</div>
				</footer>
			</main>

			{/* -------------------------------------------------- zona do polegar */}
			<BarraInferior
				qtd={itens.length}
				total={total}
				linkZap={linkZap}
				aoAbrir={() => setGaveta(true)}
			/>

			{aviso && <Toast key={aviso.n} texto={aviso.texto} />}

			{gaveta && (
				<GavetaCarrinho
					linhas={linhas}
					total={total}
					linkZap={linkZap}
					aoFechar={() => setGaveta(false)}
					aoMais={id => {
						const p = produtoPorId(id);
						if (p) adicionar(p, linhas.find(l => l.produto.id === id)?.cor);
					}}
					aoMenos={tirar}
				/>
			)}
		</div>
	);
}
