import Link from "next/link";
import type { Metadata } from "next";
import { ArteHeroi, Bico, Seta } from "@/componentes/loja/arte";
import { ChamadaWhatsApp, ComoChega, Duvidas, Passos } from "@/componentes/loja/blocos";

export const metadata: Metadata = {
	title: "Como funciona — Imprimimos 3D",
	description:
		"Do carrinho até a sua casa: como escolher, como o pedido fecha pelo WhatsApp, o que significa pronta entrega, em produção e sob encomenda, e como a peça é feita.",
};

const ETAPAS_DA_PECA = [
	{
		titulo: "O fio",
		texto:
			"Tudo começa num rolo de filamento — um fio de plástico de 1,75 mm. É literalmente a matéria-prima de tudo que você vê no site.",
	},
	{
		titulo: "A camada",
		texto:
			"A máquina derrete o fio e desenha a peça deitada, uma camada de 0,2 mm por vez. Uma peça pequena tem umas duzentas camadas; uma grande, mais de mil.",
	},
	{
		titulo: "A mão",
		texto:
			"Saiu da impressora, começa a nossa parte: tirar suporte, lixar, pintar quando precisa, montar e conferir. É a etapa que leva mais tempo e é a que ninguém vê.",
	},
];

export default function ComoFunciona() {
	return (
		<>
			<section className="lj-faixa pb-2 pt-8 sm:pt-14">
				<div className="lg:grid lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-12">
					<div>
						<p className="lj-olho">Como funciona</p>
						<h1 className="lj-h1 mt-3">Do carrinho até a sua casa</h1>
						<p className="lj-corpo mt-5">
							Não tem cadastro, não tem checkout e não tem boleto. O carrinho vira uma
							mensagem pronta no WhatsApp, e dali em diante é conversa com a gente —
							as mesmas duas pessoas que vão imprimir a sua peça.
						</p>
					</div>
					<div className="mt-8 overflow-hidden rounded-[var(--lj-r-grande)] bg-[var(--lj-papel)] shadow-[var(--lj-relevo),var(--lj-contorno)] lg:mt-0">
						<div className="lj-palco camadas aspect-[4/3]">
							<ArteHeroi />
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
					<p className="lj-olho">Quando chega</p>
					<h2 className="lj-h2 mb-3 mt-2">Pronta entrega, em produção, sob encomenda</h2>
					<p className="lj-corpo mb-6">
						Numa oficina sob demanda nada &ldquo;acaba&rdquo; — o que não está pronto volta a ser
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
					<p className="lj-olho">Como a peça é feita</p>
					<h2 className="lj-h2 mb-6 mt-2">Fio, camada e mão</h2>
					<div className="grid gap-4 sm:grid-cols-3">
						{ETAPAS_DA_PECA.map(e => (
							<div key={e.titulo} className="lj-bloco">
								<span className="text-[var(--lj-azul)]">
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
					<p className="lj-olho">Dúvidas</p>
					<h2 className="lj-h2 mb-5 mt-2">O que mais perguntam</h2>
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
