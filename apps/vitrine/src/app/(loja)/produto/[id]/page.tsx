import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata, ResolvingMetadata } from "next";
import { MARCA } from "@imprimimos/tokens";
import {
	nomeCategoria,
	nomeOcasiao,
	nomeTema,
	percentualOff,
	preco,
	produtoPorId,
	ROTULO_DISPONIBILIDADE,
	type Produto,
} from "@/dados/loja";
import { parentes } from "@/dados/parentes";
import { carregarCatalogo, idsDosProdutos } from "@/dados/catalogo-servidor";
import { carregarCores } from "@/dados/cores-servidor";
import { REVENDA_ABERTA } from "@/dados/revenda";
import { Seta } from "@/componentes/loja/arte";
import { Cartao, SeloEntrega } from "@/componentes/loja/cartao";
import { Trilho } from "@/componentes/loja/trilho";
import { AcoesProduto } from "@/componentes/loja/detalhe";
import { DetalhesProduto } from "@/componentes/loja/detalhes-produto";
import { GaleriaProduto } from "@/componentes/loja/galeria";
import { DadosEstruturados } from "@/componentes/loja/dados-estruturados";
import { dadosDoProduto } from "@/dados/seo";
import { SITE_URL } from "@/dados/site";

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
	if (!produto) return { title: "Página não encontrada | Imprimimos 3D", robots: { index: false } };

	const titulo = produto.preco === null ? produto.nome : `${produto.nome} por ${preco(produto.preco)}`;
	const { openGraph, twitter } = await pai;
	return {
		title: `${titulo} | Imprimimos 3D`,
		description: produto.descricao,
		alternates: { canonical: `/produto/${produto.id}` },
		openGraph: {
			title: titulo,
			description: produto.descricao,
			type: "website",
			url: `/produto/${produto.id}`,
			images: openGraph?.images,
		},
		twitter: { card: "summary_large_image", images: twitter?.images },
	};
}

export default async function PaginaProduto({ params }: { params: Promise<{ id: string }> }) {
	const { id } = await params;
	// As cores falham em silêncio (lista vazia, e a paleta some): nunca
	// derrubam a ficha.
	const [catalogo, cores] = await Promise.all([carregarCatalogo(), carregarCores()]);
	const produto = produtoPorId(catalogo, id);
	if (!produto) notFound();

	const off = percentualOff(produto);
	const entrega = ROTULO_DISPONIBILIDADE[produto.disponibilidade];
	// Produto sem categoria (o cadastro deixa) não tem migalha nem "ver tudo".
	const categoria = produto.categoria ? nomeCategoria(catalogo, produto.categoria) : null;
	const { modelos, combinam } = parentes(catalogo.produtos, produto);
	const dados = dadosDoProduto(
		SITE_URL,
		MARCA.nome,
		produto,
		produto.categoria && categoria ? { id: produto.categoria, nome: categoria } : null,
	);

	return (
		<>
			<DadosEstruturados dados={dados} />
			{/*
			  * Os links da migalha têm 44px de altura, como todo alvo de toque do
			  * site: com a altura da letra (20px) eram os menores da página, e é
			  * justamente por eles que se volta para a categoria no celular. O
			  * respiro de cima encolheu na mesma medida, e o texto não saiu do lugar.
			  */}
			<div className="lj-faixa pt-2">
				<nav className="lj-mini flex flex-wrap items-center gap-1.5" aria-label="Você está em">
					<Link href="/produtos" className="inline-flex min-h-11 items-center underline">
						Produtos
					</Link>
					{categoria && (
						<>
							<span aria-hidden="true">/</span>
							<Link
								href={`/produtos?categoria=${produto.categoria}`}
								className="inline-flex min-h-11 items-center underline"
							>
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
						{/*
						  * Só a exceção ganha selo e preço em destaque (usuário, 2026-12-20):
						  * "sob encomenda" é a regra e vai para a ficha técnica, embaixo; sem
						  * preço, a frase discreta abaixo do botão diz como o valor se resolve.
						  */}
						{produto.disponibilidade !== "SOB_ENCOMENDA" && (
							<SeloEntrega estado={produto.disponibilidade} className="mb-3" />
						)}
						<h1 className="lj-h2">{produto.nome}</h1>

						{produto.preco !== null && (
							<div className="lj-precos mt-4">
								<span className="lj-preco text-[1.75rem]">{preco(produto.preco)}</span>
								{produto.precoDe !== null && (
									<span className="lj-preco-de text-base">{preco(produto.precoDe)}</span>
								)}
							</div>
						)}

						{produto.descricao && <p className="lj-corpo mt-4">{produto.descricao}</p>}
						{entrega.explica && <p className="lj-mini mt-3">{entrega.explica}</p>}

						<AcoesProduto produto={produto} />
						{/*
						 * Produção depois do pagamento (usuário, 2026-12-21): uma linha
						 * discreta, só na peça sob encomenda — a de pronta entrega já
						 * está feita, e ali a frase seria mentira.
						 */}
						{(produto.preco === null || produto.disponibilidade === "SOB_ENCOMENDA") && (
							<p className="lj-mini mt-3">
								{produto.preco === null && "O valor a gente combina no WhatsApp. "}
								{produto.disponibilidade === "SOB_ENCOMENDA" &&
									"A produção começa depois do pagamento."}
							</p>
						)}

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
							{produto.disponibilidade === "SOB_ENCOMENDA" && (
								<div className="lj-dado">
									<dt>Entrega</dt>
									<dd>Sob encomenda</dd>
								</div>
							)}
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
							{/* Só quando é: "Personalizável: Não" soava como porta fechada, e
							    quase toda peça aceita outra cor ou outro tamanho (usuário,
							    2026-12-20). O bloco "Personalização", mais abaixo, diz isso. */}
							{produto.personalizavel && (
								<div className="lj-dado">
									<dt>Personalizável</dt>
									<dd>Sim, do seu jeito</dd>
								</div>
							)}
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

			<DetalhesProduto produto={produto} cores={cores} />

			<Parentes titulo="Outros modelos" lista={modelos} />

			<Parentes titulo="Veja também" lista={combinam}>
				{categoria && (
					<div className="lj-faixa mt-5">
						<Link
							href={`/produtos?categoria=${produto.categoria}`}
							className="lj-link"
						>
							Ver tudo em {categoria}
							<Seta />
						</Link>
					</div>
				)}
			</Parentes>
		</>
	);
}

/**
 * Um trilho de cartões no fim da ficha. Os modelos vêm à parte, e primeiro:
 * quem abre um presépio está escolhendo presépio, e o resto é sugestão.
 */
function Parentes({
	titulo,
	lista,
	children,
}: {
	titulo: string;
	lista: Produto[];
	children?: React.ReactNode;
}) {
	if (lista.length === 0) return null;
	return (
		<section className="lj-secao">
			<div className="lj-faixa">
				<h2 className="lj-h3">{titulo}</h2>
			</div>
			<Trilho className="mt-4">
				{lista.map(p => (
					<div key={p.id} className="lj-item-trilho">
						<Cartao produto={p} />
					</div>
				))}
			</Trilho>
			{children}
		</section>
	);
}
