import Link from "next/link";
import type { Metadata } from "next";
import { MARCA } from "@imprimimos/tokens";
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
import { Revelar } from "@/componentes/loja/movimento";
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
			<section className="lj-faixa pb-9 pt-8 sm:pt-14 sm:pb-12">
				{/*
				 * A entrada é escalonada na ordem em que a tese se conta: lema,
				 * manchete, explicação, botões — e a peça por último, porque é
				 * nela que o olho fica.
				 */}
				<div className="lg:grid lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-12">
					<div>
						{/* A sobrancelha é o lugar da voz da marca — e o lema é ela. */}
						<p className="lj-olho lj-entra" style={passo(0)}>
							{MARCA.lema}
						</p>
						{/* A manchete é a tese da identidade, dita em voz alta. */}
						<h1 className="lj-h1 lj-entra mt-3" style={passo(1)}>
							Tudo aqui sai
							<br />
							de uma linha só.
						</h1>
						<p className="lj-abertura lj-entra mt-5" style={passo(2)}>
							Um fio de plástico entra na máquina e sai chaveiro, lembrancinha ou
							presente. Você escolhe o modelo e a cor. A gente imprime e manda.
						</p>
						<div className="lj-entra mt-7 flex flex-wrap gap-3" style={passo(3)}>
							<Link href="/produtos" className="lj-btn">
								Ver os produtos
								<Seta />
							</Link>
							<a
								className="lj-btn lj-btn-claro"
								href={linkAssunto("Oi! Queria uma peça personalizada.")}
								target="_blank"
								rel="noopener noreferrer"
							>
								<Whats tamanho={18} />
								Quero uma peça minha
							</a>
						</div>
					</div>

					{/* A peça se imprime uma vez, ao abrir — o único gesto do herói. */}
					<div className="lj-moldura lj-entra mt-9 lg:mt-0" style={passo(4)}>
						<div className="lj-palco camadas aspect-[4/3] lg:aspect-[5/4]">
							<ArteHeroi />
						</div>
						<p className="lj-olho absolute right-4 top-4 text-[var(--lj-azul)]">
							imprimindo
						</p>
					</div>
				</div>
			</section>

			{/* O que a loja garante, correndo numa faixa só. */}
			<FaixaPromessas />

			{/* ------------------------------------------------------ categorias --- */}
			<Categorias />

			{/* --------------------------------------------------------- seções --- */}
			{secoes.map((s, i) => (
				<SecaoProdutos key={s.id} secao={s} elo={i > 0} />
			))}

			{/* ------------------------------------------------ como chega / passos --- */}
			<Revelar como="section" className="lj-secao">
				<div className="lj-faixa">
					<p className="lj-olho">Quando chega</p>
					<h2 className="lj-h2 mt-2">Três respostas, e cada peça traz a sua</h2>
					<p className="lj-corpo mt-3">
						Aqui nada esgota: o que não está pronto volta a ser impresso. Só muda o prazo.
					</p>
					<div className="mt-6">
						<ComoChega />
					</div>
				</div>
			</Revelar>

			<Revelar como="section" className="lj-secao pt-0">
				<div className="lj-faixa">
					<p className="lj-olho">Como funciona</p>
					<h2 className="lj-h2 mb-6 mt-2">Do carrinho até a sua casa</h2>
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
			<Revelar como="section" className="lj-secao pt-0">
				<div className="lj-faixa">
					<p className="lj-olho">Dúvidas</p>
					<h2 className="lj-h2 mb-5 mt-2">O que mais perguntam</h2>
					<Duvidas />
					<p className="lj-mini mt-6">
						Ficou com outra dúvida?{" "}
						<a
							className="font-semibold text-[var(--lj-azul)] underline"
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
			<section className="lj-secao pt-0">
				<div className="lj-faixa">
					<h2 className="lj-h3">Os que mais saem</h2>
				</div>
				<div className="lj-trilho trilho mt-4">
					{destaques.map(p => (
						<CartaoTrilho key={p.id} produto={p} />
					))}
				</div>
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
