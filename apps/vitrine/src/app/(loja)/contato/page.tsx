import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { linkAssunto } from "@/dados/loja";
import { INSTAGRAM } from "@/dados/instagram";
import { REVENDA_ABERTA } from "@/dados/revenda";
import { Bico, Insta, Seta, Whats } from "@/componentes/loja/arte";
import { Formas } from "@/componentes/loja/formas";
import { Duvidas } from "@/componentes/loja/blocos";

export const metadata: Metadata = {
	title: "Contato | Imprimimos 3D",
	description: REVENDA_ABERTA
		? "Fale com a gente no WhatsApp: pedido, orçamento de peça personalizada, revenda ou dúvida sobre um produto."
		: "Fale com a gente no WhatsApp: pedido, orçamento de peça personalizada ou dúvida sobre um produto.",
	alternates: { canonical: "/contato" },
};

/**
 * O contato.
 *
 * Sem formulário, e por um motivo: um formulário precisaria de servidor, de
 * e-mail e de alguém olhando uma caixa de entrada — e a resposta sairia
 * horas depois. O WhatsApp é onde o atendimento já acontece. O que esta
 * página faz é abrir a conversa com o assunto certo já escrito, para quem
 * chega não precisar explicar do zero.
 */
const TODOS_OS_ASSUNTOS = [
	{
		titulo: "Quero fazer um pedido",
		texto: "Já sabe o que quer? Manda a lista que a gente confirma cor, prazo e frete.",
		assunto: "Oi! Quero fazer um pedido.",
	},
	{
		titulo: "Quero uma peça personalizada",
		texto:
			"Com nome, numa cor específica, num tamanho diferente, ou algo que não existe no site.",
		assunto: "Oi! Queria uma peça personalizada. A ideia é ___.",
	},
	{
		titulo: "Quero revender",
		texto: "Preço de atacado e consignação para lojas e para quem vende em feira.",
		assunto: "Oi! Quero revender as peças de vocês. Minha loja é em ___ e vende ___.",
		revenda: true,
	},
	{
		titulo: "Tenho uma dúvida",
		texto: "Sobre um produto, sobre o prazo, sobre o envio ou sobre um pedido em andamento.",
		assunto: "Oi! Tenho uma dúvida.",
	},
];

/*
 * Com a revenda fechada (`@/dados/revenda`) o cartão "Quero revender" sai:
 * ele abriria a conversa sobre revenda direto no WhatsApp. Ficam três, e o
 * último ocupa a linha inteira no desktop em vez de deixar um buraco ao lado.
 */
const ASSUNTOS = TODOS_OS_ASSUNTOS.filter(a => REVENDA_ABERTA || !("revenda" in a));

/*
 * Quem somos. Fica no contato, logo depois dos assuntos, porque é a
 * resposta para "com quem eu vou falar?": quem abre o WhatsApp conversa com
 * estas duas pessoas, não com uma central.
 *
 * As fotos são as do perfil do Instagram de cada um (150px, o que o perfil
 * público mostra), por isso aparecem pequenas: em 64px a foto continua
 * nítida numa tela de densidade 2.
 *
 * A formação (os dois em engenharia de computação) vai no texto, não no
 * cartão: a mesma linha repetida embaixo de cada nome era ruído.
 *
 * Cada cartão leva ao Instagram da pessoa, no mesmo desenho dos cartões de
 * assunto logo acima: o cartão inteiro é o link e o ícone fica à direita.
 */
const PESSOAS = [
	{ nome: "Jannielly Garcia", foto: "/equipe/jannielly.jpg", instagram: "janniellygarcia" },
	{ nome: "Klayver Ximenes", foto: "/equipe/klayver.jpg", instagram: "klayverxd" },
];

export default function Contato() {
	return (
		<>
			<section className="lj-com-formas pb-2 pt-8 sm:pt-14">
				<Formas arranjo="leitura" />
				<div className="lj-faixa">
					<h1 className="lj-h1">Fala com a gente</h1>
					<p className="lj-corpo mt-5">
						Ficou com alguma dúvida sobre uma peça, um prazo ou uma ideia sua? É só
						chamar. A gente responde e ajuda a resolver.
					</p>
				</div>
			</section>

			<section className="lj-secao">
				<div className="lj-faixa">
					<div className="grid gap-3 sm:grid-cols-2">
						{ASSUNTOS.map(a => (
							<a
								key={a.titulo}
								className="lj-bloco block sm:odd:last:col-span-2"
								href={linkAssunto(a.assunto)}
								target="_blank"
								rel="noopener noreferrer"
							>
								<span className="flex items-start justify-between gap-4">
									<span>
										<span className="lj-h3 block">{a.titulo}</span>
										<span className="lj-corpo mt-1 block text-[0.9375rem]">{a.texto}</span>
									</span>
									<span className="mt-1 flex-none text-[var(--lj-navy)]">
										<Whats tamanho={22} />
									</span>
								</span>
							</a>
						))}
					</div>
				</div>
			</section>

			<section id="quem-somos" className="lj-secao scroll-mt-6">
				<div className="lj-faixa">
					<h2 className="lj-h2">Quem somos</h2>
					<p className="lj-corpo mt-4">
						Somos Jannielly e Klayver, um casal formado em engenharia de computação. Cada
						peça da Imprimimos 3D é impressa por nós, em casa, e quem responde o seu
						WhatsApp também somos nós.
					</p>
					<ul className="mt-6 grid gap-3 sm:grid-cols-2">
						{PESSOAS.map(p => (
							<li key={p.nome}>
								<a
									className="lj-bloco flex items-center gap-4"
									href={`https://www.instagram.com/${p.instagram}/`}
									target="_blank"
									rel="noopener noreferrer"
								>
									{/* alt vazio: o nome está do lado, e o leitor de tela leria duas vezes */}
									<Image
										className="lj-rosto"
										src={p.foto}
										alt=""
										width={64}
										height={64}
										sizes="64px"
									/>
									<span className="min-w-0 flex-1">
										<span className="lj-h3 block">{p.nome}</span>
										<span className="lj-corpo mt-1 block text-[0.9375rem]">@{p.instagram}</span>
									</span>
									<span className="flex-none text-[var(--lj-navy)]">
										<Insta tamanho={22} />
									</span>
								</a>
							</li>
						))}
					</ul>
				</div>
			</section>

			<section className="lj-secao">
				<div className="lj-faixa">
					<div className="lj-bloco sm:flex sm:items-center sm:justify-between sm:gap-8">
						<div>
							<h2 className="lj-h3">Veja o que acabou de sair da impressora</h2>
							<p className="lj-corpo mt-1 text-[0.9375rem]">
								As peças novas aparecem lá primeiro, recém-saídas e ainda sem embalar.
							</p>
						</div>
						<a
							className="lj-btn lj-btn-claro mt-4 flex-none sm:mt-0"
							href={INSTAGRAM.url}
							target="_blank"
							rel="noopener noreferrer"
						>
							<Insta tamanho={18} />
							No Instagram
						</a>
					</div>
				</div>
			</section>

			<section className="lj-secao">
				<div className="lj-faixa">
					<h2 className="lj-h2 mb-5">Talvez a resposta esteja aqui</h2>
					<Duvidas />
				</div>
			</section>

			<section className="lj-secao">
				<div className="lj-faixa">
					<p className="lj-mini flex items-center gap-2">
						<Bico tamanho={18} />
						Sem loja física: imprimimos em casa, por encomenda, e enviamos para
						todo o Brasil.
					</p>
					<Link href="/produtos" className="lj-link mt-5">
						Ver os produtos
						<Seta />
					</Link>
				</div>
			</section>
		</>
	);
}
