import Link from "next/link";
import type { Metadata } from "next";
import { linkAssunto, produtos, secoes } from "@/dados/loja";
import { ArteHeroi, Seta, Whats } from "@/componentes/loja/arte";
import {
	Categorias,
	ChamadaRevendedores,
	ComoChega,
	Duvidas,
	Passos,
} from "@/componentes/loja/blocos";
import { CartaoTrilho } from "@/componentes/loja/cartao";
import { FaixaPromessas } from "@/componentes/loja/faixa-promessas";
import { ChamadaInstagram } from "@/componentes/loja/instagram";
import { Formas } from "@/componentes/loja/formas";
import { Revelar } from "@/componentes/loja/movimento";
import { Trilho } from "@/componentes/loja/trilho";
import { SecaoProdutos } from "@/componentes/loja/secao";

export const metadata: Metadata = {
	title: "Imprimimos 3D — carinho impresso em 3D",
	description:
		"Chaveiros, lembrancinhas, letreiros, luminárias e brinquedos impressos em 3D. Pronta entrega ou feito do seu jeito, com o nome e a cor que você escolher.",
};

/**
 * A posição de um bloco na entrada do herói. A folha transforma em atraso:
 * 80 ms por passo. Fica aqui, e não solto no JSX, porque o cast de
 * propriedade customizada é ruído repetido cinco vezes.
 */
function passo(i: number) {
	return { "--i": i } as React.CSSProperties;
}

export default function Home() {
	const destaques = produtos.filter(p => p.destaque);

	return (
		<>
			{/* ---------------------------------------------------------- herói --- */}
			<section className="lj-heroi pb-10 pt-8 sm:pb-14 sm:pt-14">
				<Formas arranjo="heroi" />
				<div className="lj-faixa">
					{/*
					 * A entrada é escalonada na ordem em que a frase se conta:
					 * olho, manchete, explicação, botões — e a peça por último,
					 * porque é nela que o olho fica.
					 */}
					<div className="lg:grid lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-14">
						<div>
							<p className="lj-olho lj-entra" style={passo(0)}>
								Impresso aqui, uma peça por vez
							</p>
							<h1 className="lj-h1 lj-entra mt-3 max-w-[14ch]" style={passo(1)}>
								O presente com o nome de quem vai receber.
							</h1>
							<p className="lj-abertura lj-entra mt-5" style={passo(2)}>
								Explore nossos produtos em impressão 3D para presentear, decorar e
								personalizar. Temos chaveiros, lembrancinhas, letreiros, luminárias,
								brinquedos e muito mais, tudo feito com carinho em cada detalhe.
							</p>
							<div className="lj-entra mt-7 flex flex-wrap gap-3" style={passo(3)}>
								<Link href="/produtos" className="lj-btn">
									Ver os produtos
									<Seta />
								</Link>
								<a
									className="lj-btn lj-btn-claro"
									href={linkAssunto("Oi! Tenho uma ideia de peça e queria saber se dá para fazer.")}
									target="_blank"
									rel="noopener noreferrer"
								>
									<Whats tamanho={18} />
									Tenho uma ideia
								</a>
							</div>
						</div>

						{/*
						 * A peça no palco em arco, com as notas em volta. O
						 * invólucro tem a largura do palco, e não a da coluna:
						 * as notas são posicionadas contra ele, e contra a
						 * coluna elas flutuariam longe da peça no desktop.
						 */}
						<div
							className="lj-entra relative mx-auto mt-10 w-full max-w-[300px] sm:max-w-[340px] lg:mt-0 lg:max-w-[380px]"
							style={passo(4)}
						>
							<div className="lj-arco-palco camadas">
								<ArteHeroi />
							</div>
							<span className="lj-nota" style={{ top: "18%", left: "-12px" }}>
								O nome que você quiser
							</span>
							<span className="lj-nota" style={{ bottom: "26%", right: "-12px" }}>
								Na cor que escolher
							</span>
							<span
								className="lj-nota"
								data-longe="1"
								style={{ bottom: "3%", left: "6%" }}
							>
								Feito depois do pedido
							</span>
						</div>
					</div>
				</div>
			</section>

			{/* O que a loja garante, correndo numa faixa escura. */}
			<FaixaPromessas />

			{/* ------------------------------------------------------ categorias --- */}
			<Categorias />

			{/* --------------------------------------------------------- seções --- */}
			{secoes.map((s, i) => (
				<SecaoProdutos key={s.id} secao={s} elo={i > 0} ordem={i} />
			))}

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
					<h2 className="lj-h2">Cada peça diz quando chega</h2>
					<p className="lj-corpo mt-3 max-w-prose">
						Aqui nada esgota: o que não está pronto volta a ser impresso. Só muda o
						prazo.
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
			<Revelar como="section" className="lj-secao lj-com-formas pt-0">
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

			{/* ------------------------------------------------------ instagram --- */}
			<ChamadaInstagram />

			{/* Um último empurrão para o catálogo, com o que mais sai. */}
			<section className="lj-secao lj-com-formas pt-0">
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
						<Seta />
					</Link>
				</div>
			</section>
		</>
	);
}
