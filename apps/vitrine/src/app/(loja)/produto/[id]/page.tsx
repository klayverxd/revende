import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata, ResolvingMetadata } from "next";
import {
	nomeCategoria,
	nomeOcasiao,
	nomeTema,
	percentualOff,
	preco,
	produtoPorId,
	ROTULO_DISPONIBILIDADE,
} from "@/dados/loja";
import { carregarCatalogo, idsDosProdutos } from "@/dados/catalogo-servidor";
import { REVENDA_ABERTA } from "@/dados/revenda";
import { Seta } from "@/componentes/loja/arte";
import { Cartao, SeloEntrega } from "@/componentes/loja/cartao";
import { Trilho } from "@/componentes/loja/trilho";
import { AcoesProduto } from "@/componentes/loja/detalhe";
import { DetalhesProduto } from "@/componentes/loja/detalhes-produto";
import { GaleriaProduto } from "@/componentes/loja/galeria";

/**
 * As fichas que existem no build saem estáticas, e a página abre instantânea.
 * Produto cadastrado depois do deploy não precisa de deploy novo: a ficha é
 * gerada na primeira visita (`dynamicParams`, o padrão) e guardada. A que
 * saiu do site vira 404 na renovação seguinte.
 */
export async function generateStaticParams() {
	return (await idsDosProdutos()).map(id => ({ id }));
}

/**
 * A prévia de compartilhamento. Metade das visitas chega de um link colado no
 * WhatsApp ou no Instagram, e um link sem nome nem preço é um link que ninguém
 * abre — por isso título e descrição trazem os dois.
 *
 * A imagem vem de cima (o logo, de `app/opengraph-image.tsx`). Ela precisa ser
 * repassada à mão: o `openGraph` daqui SUBSTITUI o do layout inteiro, e sem a
 * linha das imagens o link do produto chegava no WhatsApp sem figura.
 */
export async function generateMetadata(
	{ params }: { params: Promise<{ id: string }> },
	pai: ResolvingMetadata,
): Promise<Metadata> {
	const { id } = await params;
	const produto = produtoPorId(await carregarCatalogo(), id);
	if (!produto) return { title: "Produto não encontrado" };

	const titulo = `${produto.nome} — ${preco(produto.preco)}`;
	const { openGraph, twitter } = await pai;
	return {
		title: `${titulo} | Imprimimos 3D`,
		description: produto.descricao,
		openGraph: {
			title: titulo,
			description: produto.descricao,
			type: "website",
			images: openGraph?.images,
		},
		twitter: { card: "summary_large_image", images: twitter?.images },
	};
}

export default async function PaginaProduto({ params }: { params: Promise<{ id: string }> }) {
	const { id } = await params;
	const catalogo = await carregarCatalogo();
	const produto = produtoPorId(catalogo, id);
	if (!produto) notFound();

	const off = percentualOff(produto);
	const entrega = ROTULO_DISPONIBILIDADE[produto.disponibilidade];
	// Produto sem categoria (o cadastro deixa) não tem "parentes" nem migalha.
	const categoria = produto.categoria ? nomeCategoria(catalogo, produto.categoria) : null;
	const relacionados = categoria
		? catalogo.produtos
				.filter(p => p.id !== produto.id && p.categoria === produto.categoria)
				.slice(0, 4)
		: [];

	return (
		<>
			<div className="lj-faixa pb-2 pt-5">
				<nav className="lj-mini flex flex-wrap items-center gap-1.5" aria-label="Você está em">
					<Link href="/produtos" className="underline">
						Produtos
					</Link>
					{categoria && (
						<>
							<span aria-hidden="true">/</span>
							<Link href={`/produtos?categoria=${produto.categoria}`} className="underline">
								{categoria}
							</Link>
						</>
					)}
				</nav>
			</div>

			<article className="lj-faixa pb-4">
				<div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-12">
					{/*
					  * A peça gruda e acompanha a leitura da coluna da direita, que é
					  * bem mais alta. Sem isso, rolar abria um vão crescente embaixo da
					  * imagem e o olho perdia a referência do que está comprando.
					  * `lg:items-start` no grid acima é o que permite: sem ele o item
					  * estica até a altura da linha e não há o que grudar.
					  */}
					<div className="lj-grude">
						<GaleriaProduto
							produto={produto}
							selo={off !== null && <span className="lj-selo">-{off}%</span>}
						/>
					</div>

					<div className="mt-7 lg:mt-0">
						<SeloEntrega estado={produto.disponibilidade} />
						<h1 className="lj-h2 mt-3">{produto.nome}</h1>

						<div className="lj-precos mt-4">
							<span className="lj-preco text-[1.75rem]">{preco(produto.preco)}</span>
							{produto.precoDe !== null && (
								<span className="lj-preco-de text-base">{preco(produto.precoDe)}</span>
							)}
						</div>

						{produto.descricao && <p className="lj-corpo mt-4">{produto.descricao}</p>}
						{entrega.explica && <p className="lj-mini mt-3">{entrega.explica}</p>}

						<AcoesProduto produto={produto} />

						{REVENDA_ABERTA && produto.atacado && (
							<p className="lj-mini mt-4">
								Leva em quantidade?{" "}
								<Link href="/revendedores" className="font-semibold underline">
									Temos preço de atacado
								</Link>{" "}
								para esta peça.
							</p>
						)}

						{/* Do banco, prazo, medidas e categoria podem vir vazios: some a linha. */}
						<dl className="mt-8">
							{produto.prazo && (
								<div className="lj-dado">
									<dt>Prazo de produção</dt>
									<dd>{produto.prazo}</dd>
								</div>
							)}
							{produto.medidas && (
								<div className="lj-dado">
									<dt>Medidas</dt>
									<dd>{produto.medidas}</dd>
								</div>
							)}
							{categoria && (
								<div className="lj-dado">
									<dt>Categoria</dt>
									<dd>{categoria}</dd>
								</div>
							)}
							<div className="lj-dado">
								<dt>Personalizável</dt>
								<dd>{produto.personalizavel ? "Sim, com o seu nome" : "Não"}</dd>
							</div>
						</dl>

						{(produto.ocasioes.length > 0 || produto.temas.length > 0) && (
							<div className="mt-6">
								<p className="lj-olho mb-2">Combina com</p>
								<div className="flex flex-wrap gap-2">
									{produto.ocasioes.map(o => (
										<Link key={o} href={`/produtos?ocasiao=${o}`} className="lj-chip">
											{nomeOcasiao(catalogo, o)}
										</Link>
									))}
									{produto.temas.map(t => (
										<Link key={t} href={`/produtos?tema=${t}`} className="lj-chip">
											{nomeTema(catalogo, t)}
										</Link>
									))}
								</div>
							</div>
						)}
					</div>
				</div>
			</article>

			<DetalhesProduto produto={produto} />

			{relacionados.length > 0 && (
				<section className="lj-secao">
					<div className="lj-faixa">
						<h2 className="lj-h3">Quem viu esta também olhou</h2>
					</div>
					<Trilho className="mt-4">
						{relacionados.map(p => (
							<div key={p.id} className="lj-item-trilho">
								<Cartao produto={p} />
							</div>
						))}
					</Trilho>
					<div className="lj-faixa mt-5">
						<Link
							href={`/produtos?categoria=${produto.categoria}`}
							className="lj-link"
						>
							Ver tudo em {categoria}
							<Seta />
						</Link>
					</div>
				</section>
			)}
		</>
	);
}
