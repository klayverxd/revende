import Link from "next/link";
import type { Metadata } from "next";
import { linkAssunto } from "@/dados/loja";
import { carregarCatalogo } from "@/dados/catalogo-servidor";
import { REVENDA_ABERTA } from "@/dados/revenda";
import { Certo, IconeCategoria, Seta, Whats } from "@/componentes/loja/arte";
import { Formas } from "@/componentes/loja/formas";
import { CartaoTrilho } from "@/componentes/loja/cartao";
import { Trilho } from "@/componentes/loja/trilho";

/*
 * Fechada, a página sai do índice: o buscador guardaria a frase "em breve"
 * como resumo da loja para quem procura revenda, e ela continuaria lá muito
 * depois de a revenda abrir. Ver `@/dados/revenda`.
 */
export const metadata: Metadata = REVENDA_ABERTA
	? {
			title: "Seja um revendedor | Imprimimos 3D",
			description:
				"Preço de atacado e consignação para lojas, bazares e quem vende em feira. Você expõe, a gente imprime e repõe.",
			alternates: { canonical: "/revendedores" },
		}
	: {
			title: "Revenda em breve | Imprimimos 3D",
			description: "As condições para lojas e revendedores estão sendo preparadas.",
			robots: { index: false },
		};

const MODELOS = [
	{
		forma: "caixa",
		nome: "Atacado",
		resumo: "Você compra, revende e fica com a diferença.",
		itens: [
			"Preço de atacado a partir do primeiro pedido fechado",
			"Você escolhe o mix: só o que vende na sua loja",
			"Reposição combinada, sem pedido mínimo mensal",
			"Peça exclusiva com a sua marca, se quiser",
		],
	},
	{
		forma: "medalha",
		nome: "Consignação",
		resumo: "Você expõe e só paga o que vender.",
		itens: [
			"Sem capital parado: a peça fica com você, a conta é depois",
			"Acerto combinado por visita, com relatório do que saiu",
			"O que não vender volta, sem custo nenhum",
			"Reposição das peças que mais saíram na sua loja",
		],
	},
];

const PASSOS_LOJISTA = [
	{
		titulo: "Chame no WhatsApp",
		texto: "Conte o tipo de loja, a cidade e o que o seu público procura.",
	},
	{
		titulo: "A gente monta uma proposta",
		texto: "Mix sugerido, preço de atacado e a forma que faz mais sentido: compra ou consignação.",
	},
	{
		titulo: "Primeira remessa",
		texto: "Mandamos as peças, o romaneio e as etiquetas de preço prontas para a prateleira.",
	},
];

export default function Revendedores() {
	return REVENDA_ABERTA ? <RevendaAberta /> : <EmConstrucao />;
}

/**
 * A revenda fechada: só o aviso de construção e a saída para o catálogo.
 *
 * Não há botão de WhatsApp de propósito: conversar sobre revenda agora seria
 * abrir a revenda pela porta dos fundos. Nem metáfora — o usuário recusou o
 * "ainda na impressora" em 2026-12-07; o aviso diz o que é e pronto.
 */
function EmConstrucao() {
	return (
		<section className="lj-com-formas pb-14 pt-8 sm:pb-20 sm:pt-14">
			<Formas arranjo="leitura" />
			<div className="lj-faixa">
				<span className="lj-em-breve">Em construção</span>
				<h1 className="lj-h1 mt-4">Revenda</h1>
				<p className="lj-corpo mt-5">
					As condições para lojas e revendedores estão sendo preparadas. Quando
					ficarem prontas, aparecem aqui.
				</p>
				<Link href="/produtos" className="lj-btn mt-7">
					Ver os produtos
					<span className="lj-btn-gota">
						<Seta />
					</span>
				</Link>
			</div>
		</section>
	);
}

/** A página completa, guardada para quando a revenda abrir. */
async function RevendaAberta() {
	const { produtos } = await carregarCatalogo();
	const paraAtacado = produtos.filter(p => p.atacado).slice(0, 8);

	return (
		<>
			<section className="lj-com-formas pb-2 pt-8 sm:pt-14">
				<Formas arranjo="leitura" />
				<div className="lj-faixa">
					<h1 className="lj-h1">
						Você expõe.
						<br />A gente imprime.
					</h1>
					<p className="lj-corpo mt-5">
						Trabalhamos com lojas de presente, papelarias, bazares, floriculturas e com quem
						vende em feira ou pela internet. Duas formas de começar, e nenhuma delas exige
						comprar um estoque grande de uma vez.
					</p>
					<div className="mt-7 flex flex-wrap gap-3">
						<a
							className="lj-btn"
							href={linkAssunto(
								"Oi! Quero revender as peças de vocês. Minha loja é em ___ e vende ___.",
							)}
							target="_blank"
							rel="noopener noreferrer"
						>
							<Whats tamanho={18} />
							Quero as condições
						</a>
						<a className="lj-btn lj-btn-claro" href="#como-comecar">
							Como começar
							<span className="lj-btn-gota">
								<Seta />
							</span>
						</a>
					</div>
				</div>
			</section>

			<section className="lj-secao">
				<div className="lj-faixa">
					<div className="grid gap-4 sm:grid-cols-2">
						{MODELOS.map(m => (
							<div key={m.nome} className="lj-bloco">
								<span className="lj-categoria-palco">
									<IconeCategoria forma={m.forma} />
								</span>
								<h2 className="lj-h3 mt-4">{m.nome}</h2>
								<p className="lj-corpo mt-1 text-[0.9375rem]">{m.resumo}</p>
								<ul className="mt-4 flex flex-col gap-2.5">
									{m.itens.map(i => (
										<li key={i} className="flex gap-2.5 text-[0.9375rem] leading-snug">
											<span className="mt-0.5 flex-none text-[var(--lj-navy)]">
												<Certo tamanho={18} />
											</span>
											{i}
										</li>
									))}
								</ul>
							</div>
						))}
					</div>
					<p className="lj-mini mt-4">
						Na consignação você recebe um link exclusivo para acompanhar, a qualquer
						hora, o que está na sua loja, o que já saiu e o que está em aberto, sem
						precisar de login nem de e-mail.
					</p>
				</div>
			</section>

			<section className="lj-secao" id="como-comecar">
				<div className="lj-faixa">
					<h2 className="lj-h2 mb-6">Três conversas, e a primeira remessa sai</h2>
					<ol className="grid gap-4 sm:grid-cols-3">
						{PASSOS_LOJISTA.map((p, i) => (
							<li key={p.titulo} className="lj-bloco">
								<span className="lj-passo-num" aria-hidden="true">
									{i + 1}
								</span>
								<h3 className="lj-h3 mt-3">{p.titulo}</h3>
								<p className="lj-corpo mt-1 text-[0.9375rem]">{p.texto}</p>
							</li>
						))}
					</ol>
				</div>
			</section>

			<section className="lj-secao">
				<div className="lj-faixa">
					<h2 className="lj-h2">As peças com preço de atacado</h2>
					<p className="lj-corpo mt-3">
						São as que vendem sozinhas: preço baixo, decisão rápida e giro alto. O preço
						que aparece aqui é o de varejo. O seu é outro.
					</p>
				</div>
				<Trilho className="mt-5">
					{paraAtacado.map(p => (
						<CartaoTrilho key={p.id} produto={p} />
					))}
				</Trilho>
			</section>

			<section className="lj-secao">
				<div className="lj-faixa text-center">
					<h2 className="lj-h2">Vamos conversar?</h2>
					<p className="lj-corpo mx-auto mt-3">
						Responder leva dois minutos e não compromete nada. Diga a cidade e o tipo de
						loja; a gente volta com a proposta.
					</p>
					<a
						className="lj-btn mt-6"
						href={linkAssunto(
							"Oi! Quero revender as peças de vocês. Minha loja é em ___ e vende ___.",
						)}
						target="_blank"
						rel="noopener noreferrer"
					>
						<Whats tamanho={18} />
						Falar sobre revenda
					</a>
				</div>
			</section>
		</>
	);
}
