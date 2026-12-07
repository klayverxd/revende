import Link from "next/link";
import type { Metadata } from "next";
import { ArteHeroi, Bico, Seta } from "@/componentes/loja/arte";
import { Formas } from "@/componentes/loja/formas";
import { ChamadaWhatsApp, ComoChega, Duvidas, Passos } from "@/componentes/loja/blocos";

export const metadata: Metadata = {
	title: "Como funciona — Imprimimos 3D",
	description:
		"Do carrinho até a sua casa: como escolher, como o pedido fecha pelo WhatsApp, o que significa pronta entrega, em produção e sob encomenda, e como a peça é feita.",
};

/*
 * Os três passos, SEM VOCABULÁRIO DE OFICINA.
 *
 * A versão anterior começava em "um rolo de filamento de 1,75 mm" e seguia
 * para "camadas de 0,2 mm". São números verdadeiros e são a coisa errada a
 * dizer para quem está comprando um presente: ninguém decide uma compra por
 * espessura de camada, e nomear a matéria-prima pelo termo técnico empurra a
 * leitura justamente para a desconfiança que a impressão 3D já carrega de
 * fábrica ("isso é de plástico, deve quebrar"). Quem vende peça pronta fala
 * da peça pronta.
 *
 * O que ficou é o que o cliente ganha em cada etapa: a peça é desenhada sob
 * medida, sai inteira, e passa pela mão de alguém antes de ser embalada.
 */
const ETAPAS_DA_PECA = [
	{
		titulo: "O desenho",
		texto:
			"Cada peça é desenhada em 3D antes de existir, medida por medida. É aí que entram o nome, o tamanho e os detalhes que você pediu.",
	},
	{
		titulo: "A impressão",
		texto:
			"A peça é construída inteira, sem emenda e sem cola. Uma peça pequena leva horas; uma grande pode passar de um dia na máquina.",
	},
	{
		titulo: "A mão",
		texto:
			"Depois começa a nossa parte: limpar, lixar, pintar quando precisa, montar e conferir uma por uma. É a etapa que leva mais tempo e é a que ninguém vê.",
	},
];

export default function ComoFunciona() {
	return (
		<>
			<section className="lj-com-formas pb-2 pt-8 sm:pt-14">
				<Formas arranjo="leitura" />
				<div className="lj-faixa">
					<div className="lg:grid lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-12">
						<div>
							<h1 className="lj-h1">Do carrinho até a sua casa</h1>
							<p className="lj-corpo mt-5">
								Não tem cadastro, não tem checkout e não tem boleto. O carrinho vira uma
								mensagem pronta no WhatsApp, e dali em diante é conversa com a gente —
								as mesmas duas pessoas que vão imprimir a sua peça.
							</p>
						</div>
						<div className="lj-moldura mt-8 lg:mt-0">
							<div className="lj-palco camadas aspect-[4/3] lg:aspect-[5/4]">
								<ArteHeroi />
							</div>
						</div>
					</div>
				</div>
			</section>

			<section className="lj-secao">
				<div className="lj-faixa">
					<Passos />
				</div>
			</section>

			<section className="lj-secao pt-0">
				<div className="lj-faixa">
					<h2 className="lj-h2 mb-3">Pronta entrega, em produção, sob encomenda</h2>
					<p className="lj-corpo mb-6">
						Aqui nada esgota — o que não está pronto volta a ser
						feito. O que muda é o prazo, e é isso que o selo de cada produto diz.
					</p>
					<ComoChega />
					<p className="lj-mini mt-4">
						Dá para misturar os três no mesmo pedido. Nesse caso combinamos: mandar tudo
						junto quando o último ficar pronto, ou mandar em duas remessas.
					</p>
				</div>
			</section>

			<section className="lj-secao pt-0">
				<div className="lj-faixa">
					<h2 className="lj-h2 mb-6">Como a peça é feita</h2>
					<div className="grid gap-4 sm:grid-cols-3">
						{ETAPAS_DA_PECA.map(e => (
							<div key={e.titulo} className="lj-bloco">
								<span className="text-[var(--lj-navy)]">
									<Bico tamanho={22} />
								</span>
								<h3 className="lj-h3 mt-3">{e.titulo}</h3>
								<p className="lj-corpo mt-2 text-[0.9375rem]">{e.texto}</p>
							</div>
						))}
					</div>
				</div>
			</section>

			<section className="lj-secao pt-0">
				<div className="lj-faixa">
					<h2 className="lj-h2 mb-5">O que mais perguntam</h2>
					<Duvidas />
					<Link href="/produtos" className="lj-link mt-7">
						Ver os produtos
						<Seta />
					</Link>
				</div>
			</section>

			<ChamadaWhatsApp
				titulo="Tem uma ideia que não está aqui?"
				texto="Manda uma foto, um desenho ou só a descrição. A gente responde com preço e prazo, sem compromisso."
				assunto="Oi! Tenho uma ideia de peça e queria saber se dá para fazer."
			/>
		</>
	);
}
