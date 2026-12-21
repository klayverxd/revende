import Link from "next/link";
import type { Metadata } from "next";
import { MARCA } from "@imprimimos/tokens";
import { linkAssunto, produtosDoHeroi, produtosPorIds } from "@/dados/loja";
import { carregarCatalogo } from "@/dados/catalogo-servidor";
import { nichosComCapa } from "@/dados/nichos";
import { Seta, Whats } from "@/componentes/loja/arte";
import {
	Categorias,
	ChamadaRevendedores,
	ComoChega,
	Duvidas,
	Passos,
} from "@/componentes/loja/blocos";
import { AvisoRolagem } from "@/componentes/loja/aviso-rolagem";
import { CartaoTrilho } from "@/componentes/loja/cartao";
import { CaminhoDaPeca } from "@/componentes/loja/caminho-da-peca";
import { Formas } from "@/componentes/loja/formas";
import { HeroiLiquido } from "@/componentes/loja/heroi";
import { LequeDeCores } from "@/componentes/loja/leque-cores";
import { carregarCores } from "@/dados/cores-servidor";
import { Revelar } from "@/componentes/loja/movimento";
import { Trilho } from "@/componentes/loja/trilho";
import { SecaoProdutos } from "@/componentes/loja/secao";
import { DadosEstruturados } from "@/componentes/loja/dados-estruturados";
import { dadosDaLoja } from "@/dados/seo";
import { SITE_URL } from "@/dados/site";
import { INSTAGRAM } from "@/dados/instagram";

/*
 * Na aba, só o nome (pedido do usuário em 2026-12-07): o lema já é a manchete
 * da página, e repetido na aba ele empurrava o nome para fora quando havia
 * muitas abas abertas. O lema continua no cartão de compartilhamento, que
 * vem do layout.
 */
const DESCRICAO =
	"Chaveiros, lembrancinhas, letreiros, luminárias e brinquedos impressos em 3D. Pronta entrega ou feito do seu jeito, com o nome e a cor que você escolher.";

export const metadata: Metadata = {
	title: MARCA.nome,
	description: DESCRICAO,
	alternates: { canonical: "/" },
};

/**
 * A loja para o Google: nome, logo e o Instagram como a mesma empresa. Fica
 * só aqui, na página inicial, que é onde o Google procura esses dados.
 */
const LOJA = dadosDaLoja({
	site: SITE_URL,
	nome: MARCA.nome,
	apelidos: ["Imprimimos", "Imprimimos3D"],
	descricao: DESCRICAO,
	logo: "/marca/logo.png",
	perfis: [INSTAGRAM.url],
});

/**
 * A posição de um bloco na entrada do herói. A folha transforma em atraso:
 * 80 ms por passo. Fica aqui, e não solto no JSX, porque o cast de
 * propriedade customizada é ruído repetido cinco vezes.
 */
function passo(i: number) {
	return { "--i": i } as React.CSSProperties;
}

export default async function Home() {
	// Do cadastro de filamentos do sistema, ao vivo. Vazio quando algo falta
	// (variável, migration 036, loja publicada) — e aí a seção não aparece.
	const [catalogo, cores] = await Promise.all([carregarCatalogo(), carregarCores()]);
	const { produtos, secoes } = catalogo;
	const destaques = produtos.filter(p => p.destaque);

	return (
		<>
			<DadosEstruturados dados={LOJA} />
			{/* ---------------------------------------------------------- herói --- */}
			<section className="lj-heroi pb-8 pt-5 sm:pb-14 sm:pt-14">
				<Formas arranjo="heroi" />
				<div className="lj-faixa">
					{/*
					 * A entrada é escalonada na ordem em que a frase se conta:
					 * manchete, explicação, botões — e a peça por último, porque é
					 * nela que o olho fica.
					 *
					 * No celular tudo foi apertado para o herói inteiro caber na
					 * primeira dobra (o usuário via as fotos cortadas): sem o
					 * olho "Impresso aqui", explicação de uma frase e os dois
					 * botões numa linha só.
					 */}
					<div className="lg:grid lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-14">
						<div>
							<h1 className="lj-h1 lj-entra max-w-[14ch]" style={passo(0)}>
								<span className="lj-carinho">Carinho</span> impresso em 3D.
							</h1>
							<p className="lj-abertura lj-entra mt-3 max-sm:text-base sm:mt-5" style={passo(1)}>
								<span className="sm:hidden">
									Para presentear, decorar e personalizar: chaveiros, letreiros,
									personalizados e muito mais.
								</span>
								<span className="hidden sm:inline">
									Explore nossos produtos em impressão 3D para presentear, decorar e
									personalizar. Temos chaveiros, lembrancinhas, letreiros, luminárias,
									brinquedos e muito mais, tudo feito com carinho em cada detalhe.
								</span>
							</p>
							<div
								className="lj-heroi-acoes lj-entra mt-5 grid grid-cols-2 gap-2 sm:mt-7 sm:flex sm:flex-wrap sm:gap-3"
								style={passo(2)}
							>
								<Link href="/produtos" className="lj-btn">
									<span className="lj-btn-texto">Ver os produtos</span>
									<span className="lj-btn-gota">
										<Seta />
									</span>
								</Link>
								<a
									className="lj-btn lj-btn-claro"
									href={linkAssunto("Oi! Tenho uma ideia de peça e queria saber se dá para fazer.")}
									target="_blank"
									rel="noopener noreferrer"
								>
									{/*
									 * A gota na ponta de DENTRO, de frente para a seta do
									 * vizinho: no celular as duas se olham no meio do par.
									 */}
									<span className="lj-btn-gota lj-btn-gota-antes">
										<Whats tamanho={18} />
									</span>
									<span className="lj-btn-texto">Tenho uma ideia</span>
								</a>
							</div>
						</div>

						{/*
						 * A foto em destaque com as outras em gotas em volta. O
						 * invólucro ocupa a coluna inteira de propósito: é o
						 * contêiner contra o qual o herói mede a própria largura
						 * (`.lj-liq-caixa`), para o cacho de gotas caber nela.
						 */}
						<div className="lj-entra lj-liq-caixa mt-6 sm:mt-10 lg:mt-0" style={passo(3)}>
							<HeroiLiquido itens={produtosDoHeroi(catalogo)} />
						</div>
					</div>
				</div>
			</section>

			{/*
			 * O aviso de rolagem é fixo na tela, então o lugar dele no HTML só
			 * vale para o teclado — e para a folha: entre o caminho e as
			 * categorias ele quebrava o `.lj-caminho + .lj-secao`.
			 */}
			<AvisoRolagem />

			{/* O caminho da peça: o fio pendurado entre três gotas. */}
			<CaminhoDaPeca />

			{/* ------------------------------------------------------ categorias --- */}
			<Categorias nichos={nichosComCapa(catalogo)} />

			{/* --------------------------------------------------------- seções --- */}
			{secoes.map((s, i) => (
				<SecaoProdutos
					key={s.id}
					secao={s}
					lista={produtosPorIds(catalogo, s.produtos)}
					elo={i > 0}
					ordem={i}
				/>
			))}

			{/* ---------------------------------------------------------- cores --- */}
			{/*
			 * `relative` não é enfeite: a peça de baixo da seção anterior desce
			 * até aqui de propósito e precisa passar POR BAIXO deste título. Sem
			 * posição, esta seção pinta antes das posicionadas, e a cápsula
			 * cobria o "Nossas cores".
			 */}
			{cores.length > 0 && (
				<Revelar como="section" className="lj-secao relative">
					<div className="lj-faixa">
						<h2 className="lj-h2">Nossas cores</h2>
						<div className="mt-4">
							<LequeDeCores cores={cores} />
						</div>
					</div>
				</Revelar>
			)}

			{/* ------------------------------------------------ como chega / passos --- */}
			{/*
			 * A SEGUNDA FAIXA ESCURA da página, e ela cai aqui por um motivo:
			 * "quando chega?" é a pergunta que trava a compra de peça impressa,
			 * e a resposta precisa de uma superfície só dela para não passar
			 * batida entre duas fileiras de produto.
			 */}
			<Revelar como="section" className="lj-navy lj-secao">
				<Formas arranjo="navy" />
				<div className="lj-pontos absolute inset-0 -z-10" aria-hidden="true" />
				<div className="lj-faixa">
					<h2 className="lj-h2">Quando chega?</h2>
					<p className="lj-corpo mt-3 max-w-prose">
						Quase tudo é feito depois do seu pedido, do jeito que você escolher. Quando
						a peça já está pronta ou na impressora, ela avisa.
					</p>
					<div className="mt-6">
						<ComoChega />
					</div>
				</div>
			</Revelar>

			<Revelar como="section" className="lj-secao lj-com-formas">
				<Formas arranjo="calma" />
				<div className="lj-faixa">
					<h2 className="lj-h2 mb-6">Do carrinho até a sua casa</h2>
					<Passos compacto />
					<Link href="/como-funciona" className="lj-link mt-6">
						Ver com calma
						<Seta />
					</Link>
				</div>
			</Revelar>

			{/* ---------------------------------------------------- revendedores --- */}
			<ChamadaRevendedores />

			{/* --------------------------------------------------------- dúvidas --- */}
			<Revelar como="section" className="lj-secao lj-com-formas">
				<Formas arranjo="secaoB" />
				<div className="lj-faixa">
					<h2 className="lj-h2 mb-5">O que mais perguntam</h2>
					<Duvidas />
					<p className="lj-mini mt-6">
						Ficou com outra dúvida?{" "}
						<a
							className="font-semibold underline decoration-[var(--lj-acao)] decoration-2 underline-offset-4"
							href={linkAssunto("Oi! Tenho uma dúvida sobre um produto.")}
							target="_blank"
							rel="noopener noreferrer"
						>
							Pergunta no WhatsApp
						</a>
						.
					</p>
				</div>
			</Revelar>

			{/* Um último empurrão para o catálogo, com o que mais sai. */}
			<section className="lj-secao lj-com-formas">
				<Formas arranjo="secaoA" />
				<div className="lj-faixa">
					<h2 className="lj-h3">Os que mais saem</h2>
				</div>
				<Trilho className="mt-4">
					{destaques.map(p => (
						<CartaoTrilho key={p.id} produto={p} />
					))}
				</Trilho>
				<div className="lj-faixa mt-5">
					<Link href="/produtos" className="lj-btn lj-btn-claro">
						Ver todos os {produtos.length} produtos
						<span className="lj-btn-gota">
							<Seta />
						</span>
					</Link>
				</div>
			</section>
		</>
	);
}
