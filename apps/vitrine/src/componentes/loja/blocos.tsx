"use client";

import Link from "next/link";
import {
	categorias,
	DISPONIBILIDADES,
	linkAssunto,
	ROTULO_DISPONIBILIDADE,
} from "@/dados/loja";
import { FORMA_DA_CATEGORIA, IconeCategoria, Mais, Seta, Whats } from "./arte";
import { SeloEntrega } from "./cartao";
import { Formas } from "./formas";
import { ItemCascata, Revelar, RevelarCascata } from "./movimento";
import { Trilho } from "./trilho";

/**
 * Blocos de conteúdo que aparecem em mais de uma página.
 *
 * Nenhum é interativo: a sanfona das dúvidas é `<details>` nativo, que abre
 * sem JavaScript, entra na busca do navegador (Ctrl+F acha texto fechado nos
 * navegadores novos) e já vem com o teclado funcionando.
 */

/* ------------------------------------------------------------ categorias --- */

/**
 * A porta de entrada de quem chega sem saber o que quer — que, vindo do
 * Instagram, é quase todo mundo. Rola na horizontal no celular e vira grade
 * no desktop.
 */
export function Categorias() {
	return (
		<section className="lj-secao lj-com-formas">
			<Formas arranjo="secaoA" />
			<Revelar className="lj-faixa">
				<h2 className="lj-h2">O que você procura?</h2>
			</Revelar>

			<Revelar className="mt-6 sm:hidden">
				<Trilho rotulo="categorias">
					{categorias.map(c => (
						<Link key={c.id} href={`/produtos?categoria=${c.id}`} className="lj-categoria">
							<span className="lj-categoria-palco">
								<IconeCategoria forma={FORMA_DA_CATEGORIA[c.id] ?? "cubo"} />
							</span>
							<span className="lj-categoria-nome">{c.nome}</span>
						</Link>
					))}
				</Trilho>
			</Revelar>

			{/*
			 * Só no desktop a cascata faz sentido: a grade inteira cabe na
			 * tela, e os ícones acendem da esquerda para a direita. No celular
			 * isto é um trilho que rola, e metade ficaria fora da vista.
			 */}
			<div className="lj-faixa mt-6 hidden sm:block">
				<RevelarCascata className="grid grid-cols-4 gap-6 lg:grid-cols-5">
					{categorias.map((c, i) => (
						<ItemCascata key={c.id} indice={i}>
							<Link href={`/produtos?categoria=${c.id}`} className="lj-categoria">
								<span className="lj-categoria-palco">
									<IconeCategoria forma={FORMA_DA_CATEGORIA[c.id] ?? "cubo"} />
								</span>
								<span className="lj-categoria-nome">{c.nome}</span>
							</Link>
						</ItemCascata>
					))}
				</RevelarCascata>
			</div>
		</section>
	);
}

/* ------------------------------------------------------- disponibilidade --- */

/**
 * As três respostas para "quando chega?", explicadas uma vez e lado a lado.
 * O selo aparece em todo cartão; aqui é onde ele ganha significado.
 */
export function ComoChega() {
	return (
		<div className="grid gap-3 sm:grid-cols-3">
			{DISPONIBILIDADES.map(d => (
				<div key={d} className="lj-bloco">
					<SeloEntrega estado={d} />
					<p className="lj-corpo mt-3 text-[0.9375rem]">{ROTULO_DISPONIBILIDADE[d].explica}</p>
				</div>
			))}
		</div>
	);
}

/* ----------------------------------------------------------- como funciona --- */

export const PASSOS = [
	{
		titulo: "Escolha a peça e a cor",
		texto:
			"Todo produto tem o preço fechado aqui no site. Você pode misturar pronta entrega e sob encomenda no mesmo pedido.",
	},
	{
		titulo: "Mande o pedido pelo WhatsApp",
		texto:
			"O carrinho vira uma mensagem pronta, com os itens e o total. A gente responde confirmando cor, prazo e frete.",
	},
	{
		titulo: "A gente imprime e confere",
		texto:
			"Peça por peça, à mão. Nada sai daqui sem a gente conferir e embalar.",
	},
	{
		titulo: "Chega na sua casa",
		texto:
			"Enviamos para todo o Brasil, com o código de rastreio. Combinamos a forma de envio junto com o pedido.",
	},
];

export function Passos({ compacto = false }: { compacto?: boolean }) {
	return (
		<ol className={compacto ? "grid gap-4 sm:grid-cols-2" : "grid gap-5 sm:grid-cols-2"}>
			{PASSOS.map((p, i) => (
				<li key={p.titulo} className="lj-passo lj-bloco">
					<span className="lj-passo-num" aria-hidden="true">
						{i + 1}
					</span>
					<span>
						<span className="lj-h3 block">{p.titulo}</span>
						<span className="lj-corpo mt-1 block text-[0.9375rem]">{p.texto}</span>
					</span>
				</li>
			))}
		</ol>
	);
}

/* ----------------------------------------------------------------- dúvidas --- */

const DUVIDAS = [
	{
		p: "O preço que está no site é o final?",
		r: "É o preço da peça. O frete é combinado junto com o pedido, pelo WhatsApp, porque depende do seu CEP e de quantas peças você levar — juntar vários itens quase sempre sai mais barato do que pedir um de cada vez.",
	},
	{
		p: "Qual é a diferença entre pronta entrega, em produção e sob encomenda?",
		r: "Pronta entrega já está impresso e embalado aqui: sai no mesmo dia. Em produção está na impressora agora, e são poucos dias. Sob encomenda é feito depois do seu pedido, do jeito que você pedir — leva mais tempo e é onde entram o nome, a cor e o tamanho que você escolher.",
	},
	{
		p: "Dá para pedir algo que não está no site?",
		r: "Dá, e é metade do que fazemos. Manda uma foto, um desenho ou só a descrição no WhatsApp. A gente diz se é possível, quanto custa e em quantos dias fica pronto, sem compromisso.",
	},
	{
		p: "Vocês fazem em quantidade, para revenda?",
		r: "Fazemos. Temos condições de atacado para lojas e para quem revende em feira ou pela internet, e também trabalhamos com consignação. A página de revendedores explica como funciona.",
	},
	{
		p: "As peças são resistentes? Posso usar com comida?",
		r: "São rígidas e feitas para o uso do dia a dia — não são peças de enfeite que quebram no primeiro esbarrão. O que elas não gostam é de calor forte: não deixe no carro fechado nem na janela batendo sol, e não leve ao micro-ondas nem à máquina de lavar louça. Carimbos e cortadores lavam à mão, com água morna.",
	},
	{
		p: "Quanto tempo leva para chegar?",
		r: "O prazo de produção está em cada produto. O prazo de entrega depende do envio escolhido e do seu endereço, e a gente combina antes de fechar — nada é postado sem você saber quando chega.",
	},
];

export function Duvidas() {
	return (
		<div>
			{DUVIDAS.map(d => (
				<details key={d.p} className="lj-dobra">
					<summary>
						{d.p}
						<Mais tamanho={20} />
					</summary>
					<p className="lj-dobra-corpo">{d.r}</p>
				</details>
			))}
		</div>
	);
}

/* ------------------------------------------------------------ revendedores --- */

/** A chamada de revendedor, do jeito que ela aparece na home. */
export function ChamadaRevendedores() {
	return (
		<section className="lj-secao lj-com-formas">
			<Formas arranjo="secaoB" />
			<div className="lj-faixa">
				<div className="lj-bloco lj-bloco-cheio sm:flex sm:items-center sm:justify-between sm:gap-8">
					<div>
						<h2 className="lj-h2">Quer revender nossas peças?</h2>
						<p className="lj-corpo mt-3">
							Preço de atacado, peças que já vendem e reposição combinada. Também
							trabalhamos com consignação: você expõe e só paga o que vender.
						</p>
					</div>
					<Link href="/revendedores" className="lj-btn lj-btn-claro mt-5 flex-none sm:mt-0">
						Ver as condições
						<Seta />
					</Link>
				</div>
			</div>
		</section>
	);
}

/** O fecho de toda página: o caminho mais curto até a conversa. */
export function ChamadaWhatsApp({
	titulo = "Não achou o que queria?",
	texto = "Boa parte do que fazemos nasce de um pedido. Manda a ideia no WhatsApp e a gente responde com preço e prazo.",
	assunto = "Oi! Vim pelo site e queria uma peça personalizada.",
}: {
	titulo?: string;
	texto?: string;
	assunto?: string;
}) {
	return (
		<section className="lj-secao">
			<div className="lj-faixa text-center">
				<h2 className="lj-h2">{titulo}</h2>
				<p className="lj-corpo mx-auto mt-3">{texto}</p>
				<a
					className="lj-btn mt-6"
					href={linkAssunto(assunto)}
					target="_blank"
					rel="noopener noreferrer"
				>
					<Whats tamanho={18} />
					Falar no WhatsApp
				</a>
			</div>
		</section>
	);
}
