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
import { Bico, Costura, HeroArte, MotivoTema, Rabisco } from "@/componentes/organica/arte";
import { CapaSecao } from "@/componentes/organica/capa";
import {
	BarraInferior,
	GavetaCarrinho,
	Toast,
	type LinhaCarrinho,
} from "@/componentes/organica/carrinho";
import { CartaoProduto } from "@/componentes/organica/cartao";
import { TrechoProduto } from "@/componentes/organica/produto";
import { SeletorTema } from "@/componentes/organica/tema";
import { useAoEntrar } from "@/componentes/organica/usar-ao-entrar";

/**
 * Amostra C — Formas orgânicas.
 *
 * A aposta da direção: o blob sozinho não é personalidade nenhuma, então aqui
 * ele nunca é só uma mancha. Toda forma fluida ou é desenhada por um fio de
 * filamento contínuo, ou está coberta por linhas de camada. O azul da marca
 * é o blob grande; a época do ano entra como pele (cor de destaque, fundo de
 * capa, motivo) e some sem levar nada junto.
 */

/* As capas da seção sazonal. No site de verdade isto é uma linha da tabela de
 * seções, com data de início e fim — a amostra traz as quatro de uma vez para
 * dar para trocar a época no botão e ver a página inteira se vestir. */
const CAPAS_SAZONAIS: Record<
	TemaId,
	{ etiqueta: string; titulo: string; subtitulo: string; chamada: string }
> = {
	neutro: {
		etiqueta: "Coleção",
		titulo: "Presente que não tem data",
		subtitulo: "O nome de alguém numa peça só — serve para o ano inteiro.",
		chamada: "Ver a coleção",
	},
	natal: {
		etiqueta: "Dezembro",
		titulo: "Natal feito em casa",
		subtitulo: "Enfeite de árvore e lembrancinha de ceia, impressos um a um.",
		chamada: "Ver o Natal",
	},
	professores: {
		etiqueta: "15 de outubro",
		titulo: "Dia dos Professores",
		subtitulo: "Lembrancinha que a turma inteira dá.",
		chamada: "Ver a coleção",
	},
	religioso: {
		etiqueta: "Batizado e comunhão",
		titulo: "Para o dia da bênção",
		subtitulo: "Lembrancinha sóbria, com o nome de quem recebe e a data.",
		chamada: "Ver a coleção",
	},
};

const PROMESSAS = [
	"Feito por nós dois, em casa",
	"Na cor que você escolher",
	"Enviamos para o Brasil todo",
];

export default function AmostraOrganica() {
	const [tema, setTema] = useState<TemaId>("neutro");
	const [itens, setItens] = useState<{ id: string; cor: string }[]>([]);
	const [gaveta, setGaveta] = useState(false);
	const [aviso, setAviso] = useState<{ texto: string; n: number } | null>(null);
	const [filtro, setFiltro] = useState("Tudo");
	const [corEscolhida, setCorEscolhida] = useState("#1E56D6");

	const abertura = useAoEntrar<HTMLDivElement>();

	const secaoSazonal = secoes.find(s => s.tema !== "neutro") ?? secoes[0];
	const secaoNeutra = secoes.find(s => s.tema === "neutro") ?? secoes[0];
	const capa = CAPAS_SAZONAIS[tema];

	const categorias = useMemo(
		() => ["Tudo", ...Array.from(new Set(produtos.map(p => p.categoria)))],
		[],
	);
	const daGrade = produtosDaSecao(secaoNeutra);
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
	const expandido: Produto[] = linhas.flatMap(l => Array.from({ length: l.qtd }, () => l.produto));
	const linkZap = linkWhatsApp(expandido);

	useEffect(() => {
		if (!aviso) return;
		const t = window.setTimeout(() => setAviso(null), 2200);
		return () => window.clearTimeout(t);
	}, [aviso]);

	function adicionar(produto: Produto, cor?: string) {
		setItens(atual => [...atual, { id: produto.id, cor: cor ?? produto.cores[0] }]);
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

	const destaque = produtoPorId("chaveiro-nome") ?? produtos[0];
	const promocional = produtoPorId("carimbo-logo") ?? produtos[0];
	const esgotado = produtoPorId("letreiro-mesa") ?? produtos[0];

	return (
		<div data-tema={tema} className="o-conteudo">
			{/* ------------------------------------------------------------ topo */}
			<header className="o-topo">
				<div className="o-faixa flex items-center gap-3 py-2.5">
					<Link
						href="/amostras"
						className="flex shrink-0 items-center gap-1.5"
						style={{ color: "var(--o-marca)" }}
					>
						<Bico tamanho={26} />
						<span className="o-display text-[17px] leading-none" style={{ color: "var(--o-tinta)" }}>
							{MARCA.nome}
						</span>
					</Link>
					<label className="min-w-0 flex-1">
						<span className="sr-only">Buscar na loja</span>
						<input type="search" className="o-busca" placeholder="Buscar" />
					</label>
				</div>
			</header>

			<main>
				{/* ----------------------------------------------------------- hero */}
				<section className="o-faixa pb-2 pt-5">
					<div className="sm:grid sm:grid-cols-[1.05fr_1fr] sm:items-center sm:gap-10">
						<div>
							<span className="o-pilula">
								<span className="o-destaque">
									<MotivoTema tema={tema} tamanho={18} />
								</span>
								Impressão 3D feita em casa
							</span>

							<h1 className="mt-2.5 text-[clamp(2rem,8.8vw,3.4rem)]">
								Presente feito{" "}
								<span className="relative inline-block">
									camada por camada
									<span className="absolute -bottom-1 left-0 w-full">
										<Rabisco desenhando={abertura.visivel} />
									</span>
								</span>{" "}
								para uma pessoa só.
							</h1>

							<p className="mt-4 text-[18px]">
								Chaveiro, carimbo, letreiro, miniatura. Você manda o nome e escolhe a cor
								do filamento; a gente imprime, lixa e confere antes de mandar.
							</p>

							<div className="mt-4 flex flex-col items-start gap-3">
								<a className="o-botao o-botao--principal w-full sm:w-auto" href="#mais-pedidos">
									Ver os mais pedidos
								</a>
								<a className="font-semibold underline underline-offset-4" href="#produto">
									Ver como funciona a escolha de cor
								</a>
							</div>
						</div>

						<div ref={abertura.ref} className="mt-7 sm:mt-0">
							<HeroArte desenhando={abertura.visivel} />
						</div>
					</div>

					<ul className="trilho o-trilho mt-6 gap-2">
						{PROMESSAS.map(p => (
							<li key={p} className="o-pilula" style={{ flexBasis: "auto", maxWidth: "none" }}>
								<span className="o-destaque" aria-hidden="true">
									•
								</span>
								{p}
							</li>
						))}
					</ul>
				</section>

				{/* -------------------------------------------- seletor de tema */}
				<section className="o-faixa mt-7">
					<div className="o-bloco p-4">
						<SeletorTema atual={tema} aoTrocar={setTema} />
						<p className="o-suave mt-3 text-[15px]">
							Muda a cor de destaque, o fundo da capa e o enfeite. A tipografia, a grade e
							os cards ficam exatamente onde estão.
						</p>
					</div>
				</section>

				<div className="o-faixa mt-7">
					<Costura />
				</div>

				{/* --------------------------------------------- seção sazonal */}
				<section className="o-faixa mt-2">
					<CapaSecao
						tema={tema}
						etiqueta={capa.etiqueta}
						titulo={capa.titulo}
						subtitulo={capa.subtitulo}
						chamada={capa.chamada}
					/>
				</section>

				<div className="trilho o-trilho mt-4 px-4">
					{produtosDaSecao(secaoSazonal).map((p, i) => (
						<CartaoProduto key={p.id} produto={p} aoAdicionar={adicionar} variante={i} />
					))}
				</div>

				{/* ---------------------------------------------- seção neutra */}
				<section id="mais-pedidos" className="o-faixa mt-10 scroll-mt-20">
					<CapaSecao
						tema="neutro"
						etiqueta="Toda semana"
						titulo={secaoNeutra.titulo}
						subtitulo={secaoNeutra.subtitulo}
						chamada={secaoNeutra.chamada}
					/>

					<div className="trilho o-trilho mt-4 gap-2" role="group" aria-label="Filtrar por categoria">
						{categorias.map(c => (
							<button
								key={c}
								type="button"
								className="o-chip"
								style={{ flexBasis: "auto", maxWidth: "none" }}
								aria-pressed={c === filtro}
								onClick={() => setFiltro(c)}
							>
								{c}
							</button>
						))}
					</div>

					<div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
						{grade.map((p, i) => (
							<CartaoProduto
								key={`${filtro}-${p.id}`}
								produto={p}
								aoAdicionar={adicionar}
								variante={i}
							/>
						))}
					</div>
					{grade.length === 0 && (
						<p className="o-suave mt-4">Nada nesta categoria por enquanto.</p>
					)}
				</section>

				{/* -------------------------------------------- estados do card */}
				<section className="mt-12">
					<div className="o-faixa">
						<h2 className="text-[clamp(1.4rem,5.5vw,1.9rem)]">O card em todos os estados</h2>
						<p className="o-suave mt-1">
							No celular não existe hover: o que o mouse faz aqui, o dedo também faz.
						</p>
					</div>

					<div className="trilho o-trilho mt-4 px-4">
						<div>
							<p className="mb-2 font-semibold">Normal</p>
							<CartaoProduto produto={destaque} aoAdicionar={adicionar} />
						</div>
						<div>
							<p className="mb-2 font-semibold">Pressionado / hover</p>
							<CartaoProduto produto={destaque} aoAdicionar={adicionar} pressionado />
						</div>
						<div>
							<p className="mb-2 font-semibold">Promoção</p>
							<CartaoProduto produto={promocional} aoAdicionar={adicionar} />
						</div>
						<div>
							<p className="mb-2 font-semibold">Esgotado</p>
							<CartaoProduto produto={esgotado} aoAdicionar={adicionar} />
						</div>
						<div>
							<p className="mb-2 font-semibold">Carregando</p>
							<div className="o-cartao">
								<div className="o-esqueleto camadas aspect-square w-full" />
								<div className="o-esqueleto h-5 w-4/5" style={{ borderRadius: 999 }} />
								<div className="o-esqueleto h-5 w-2/5" style={{ borderRadius: 999 }} />
							</div>
						</div>
					</div>
				</section>

				{/* ------------------------------------------- trecho do produto */}
				<section id="produto" className="o-faixa mt-12 scroll-mt-20">
					<h2 className="text-[clamp(1.4rem,5.5vw,1.9rem)]">Dentro do produto</h2>
					<p className="o-suave mt-1 mb-4">
						A amostra de cor é um carretel de filamento — e a peça ao lado troca junto.
					</p>
					<TrechoProduto
						produto={destaque}
						cor={corEscolhida}
						aoTrocarCor={setCorEscolhida}
						aoAdicionar={adicionar}
					/>
				</section>

				{/* ------------------------------------------------------ rodapé */}
				<footer className="mt-14">
					<div className="camadas" style={{ backgroundColor: "var(--o-creme)" }}>
						<div className="o-faixa py-8">
							<span style={{ color: "var(--o-marca)" }}>
								<Bico tamanho={30} />
							</span>
							<p className="o-display mt-1 text-[22px]">{MARCA.nome}</p>
							<p className="o-suave mt-1 max-w-[42ch]">
								Impressão 3D feita em casa por um casal. Cada peça sai de uma máquina
								nossa, uma de cada vez.
							</p>
							<p className="o-suave mt-4 text-[15px]">
								Amostra de direção visual — dados fictícios.{" "}
								<Link href="/amostras" className="underline">
									Ver as outras duas
								</Link>
								.
							</p>
							<p className="o-suave mt-1 text-[15px]">
								Peças a partir de {preco(Math.min(...produtos.map(p => p.preco)))}.
							</p>
						</div>
					</div>
				</footer>
			</main>

			{/* -------------------------------------------- zona do polegar */}
			<BarraInferior
				qtd={itens.length}
				total={total}
				pulso={itens.length}
				aoAbrir={() => setGaveta(true)}
				linkZap={linkZap}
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
