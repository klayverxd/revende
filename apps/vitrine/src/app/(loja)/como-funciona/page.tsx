import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { Seta } from "@/componentes/loja/arte";
import { Formas } from "@/componentes/loja/formas";
import { ChamadaWhatsApp, ComoChega, Duvidas, Passos } from "@/componentes/loja/blocos";

export const metadata: Metadata = {
	title: "Como funciona — Imprimimos 3D",
	description:
		"Do carrinho até a sua casa: como escolher, como o pedido fecha pelo WhatsApp, o que significa pronta entrega, em produção e sob encomenda.",
};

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
								mensagem pronta no WhatsApp, e dali em diante é conversa com a gente até
								a peça chegar na sua casa.
							</p>
						</div>
						{/*
						 * Uma peça de verdade, aberta como quem acabou de receber (o
						 * usuário trocou o desenho do bico imprimindo em 2026-12-07).
						 * Quadrada nas duas larguras: a foto é 3:4 e a caixa ocupa
						 * quase toda a altura dela — em 4:3 a tampa ficava cortada.
						 */}
						<div className="lj-moldura mt-8 lg:mt-0">
							<div className="lj-palco relative aspect-square">
								<Image
									src="/produtos/caixa-figurinhas.webp"
									alt="Caixa de figurinhas impressa em 3D, aberta, com as figurinhas dentro"
									fill
									priority
									sizes="(max-width: 1024px) 100vw, 520px"
									className="lj-foto object-[50%_72%]"
								/>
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

			<section className="lj-secao">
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

			<section className="lj-secao">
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
