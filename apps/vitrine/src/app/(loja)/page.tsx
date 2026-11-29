import Link from "next/link";
import type { Metadata } from "next";
import { MARCA } from "@imprimimos/tokens";
import { linkAssunto, produtos, secoes } from "@/dados/loja";
import { ArteHeroi, Bico, Seta, Whats } from "@/componentes/loja/arte";
import {
	Categorias,
	ChamadaRevendedores,
	ComoChega,
	Duvidas,
	Passos,
} from "@/componentes/loja/blocos";
import { CartaoTrilho } from "@/componentes/loja/cartao";
import { SecaoProdutos } from "@/componentes/loja/secao";

export const metadata: Metadata = {
	title: "Imprimimos 3D — carinho impresso em 3D",
	description:
		"Chaveiros, lembrancinhas, letreiros, luminárias e brinquedos impressos em 3D. Pronta entrega ou feito do seu jeito, com o nome e a cor que você escolher.",
};

const PROMESSAS = [
	"Feito à mão por nós dois",
	"Você escolhe a cor",
	"Preço fechado no site",
	"Enviamos para todo o Brasil",
];

export default function Home() {
	const destaques = produtos.filter(p => p.destaque);

	return (
		<>
			{/* ---------------------------------------------------------- herói --- */}
			<section className="lj-faixa pb-2 pt-8 sm:pt-14">
				<div className="lg:grid lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-12">
					<div>
						{/* A sobrancelha é o lugar da voz da marca — e o lema é ela. */}
						<p className="lj-olho">{MARCA.lema}</p>
						{/* A manchete é a tese da identidade, dita em voz alta. */}
						<h1 className="lj-h1 mt-3">
							Tudo aqui sai
							<br />
							de uma linha só.
						</h1>
						<p className="lj-corpo mt-5">
							Um fio de plástico entra na máquina e sai chaveiro, lembrancinha, letreiro
							ou presente. Você escolhe o modelo e a cor; a gente imprime, confere peça
							por peça e manda para todo o Brasil.
						</p>
						<div className="mt-7 flex flex-wrap gap-3">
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
					<div className="relative mt-9 overflow-hidden rounded-[var(--lj-r-grande)] bg-[var(--lj-papel)] shadow-[var(--lj-relevo),var(--lj-contorno)] lg:mt-0">
						<div className="lj-palco camadas aspect-[4/3]">
							<ArteHeroi />
						</div>
						<p className="lj-olho absolute right-4 top-4 text-[var(--lj-azul)]">
							imprimindo
						</p>
					</div>
				</div>

				{/* As quatro promessas: o que a loja garante, antes de pedirem. */}
				<ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2">
					{PROMESSAS.map(p => (
						<li key={p} className="lj-olho flex items-center gap-2">
							<Bico tamanho={15} />
							{p}
						</li>
					))}
				</ul>
			</section>

			{/* ------------------------------------------------------ categorias --- */}
			<Categorias />

			{/* --------------------------------------------------------- seções --- */}
			{secoes.map((s, i) => (
				<SecaoProdutos key={s.id} secao={s} elo={i > 0} />
			))}

			{/* ------------------------------------------------ como chega / passos --- */}
			<section className="lj-secao">
				<div className="lj-faixa">
					<p className="lj-olho">Quando chega</p>
					<h2 className="lj-h2 mt-2">Três respostas, e todas aparecem no produto</h2>
					<p className="lj-corpo mt-3">
						Numa oficina sob demanda nada &ldquo;acaba&rdquo;: o que não está pronto volta a ser
						feito. Por isso cada peça diz, no próprio cartão, em que estado ela está.
					</p>
					<div className="mt-6">
						<ComoChega />
					</div>
				</div>
			</section>

			<section className="lj-secao pt-0">
				<div className="lj-faixa">
					<p className="lj-olho">Como funciona</p>
					<h2 className="lj-h2 mb-6 mt-2">Do carrinho até a sua casa</h2>
					<Passos compacto />
					<Link href="/como-funciona" className="lj-link mt-6">
						Ver com calma
						<Seta />
					</Link>
				</div>
			</section>

			{/* ---------------------------------------------------- revendedores --- */}
			<ChamadaRevendedores />

			{/* --------------------------------------------------------- dúvidas --- */}
			<section className="lj-secao pt-0">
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
			</section>

			{/* Um último empurrão para o catálogo, com o que mais sai. */}
			<section className="lj-secao pt-0">
				<div className="lj-faixa">
					<h2 className="lj-h3">Os favoritos da oficina</h2>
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
