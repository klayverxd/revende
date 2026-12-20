"use client";

import Link from "next/link";
import {
	DISPONIBILIDADES,
	linkAssunto,
	ROTULO_DISPONIBILIDADE,
	type Categoria,
	type Produto,
} from "@/dados/loja";
import { REVENDA_ABERTA } from "@/dados/revenda";
import { Mais, Seta, Whats } from "./arte";
import { SeloEntrega } from "./cartao";
import { Formas } from "./formas";
import { FotoPeca } from "./foto";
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
 * Instagram, é quase todo mundo.
 *
 * Um cartão por NICHO, com a foto de uma peça dele (2026-12-07). Eram dez
 * cápsulas com ícone, e o usuário perguntou se a seção valia a pena: uma
 * lista de nomes com desenhinho lê como menu, e não mostra nada à venda. A
 * foto mostra, e quem escolhe é `capaDoNicho` — ninguém precisa decidir a
 * imagem de cada nicho, e ela acompanha o catálogo.
 *
 * Os nichos são os do sistema (decididos em 2026-12-02): categoria é para
 * quem a peça é, não o formato dela.
 *
 * Trilho até 1023px, com o terceiro cartão espiando na borda; da tela larga
 * em diante os sete cabem numa fileira e acendem em cascata.
 *
 * Os nichos chegam prontos do servidor (`nichosComCapa`): calcular aqui
 * obrigaria a mandar o catálogo inteiro para o navegador só para escolher
 * sete fotos.
 */
export function Categorias({ nichos }: { nichos: (Categoria & { capa: Produto })[] }) {
	if (nichos.length === 0) return null;

	return (
		<section className="lj-secao lj-com-formas">
			<Formas arranjo="secaoA" />
			<Revelar className="lj-faixa">
				<h2 className="lj-h2">O que você procura?</h2>
			</Revelar>

			<Revelar className="mt-5 lg:hidden">
				<Trilho rotulo="categorias">
					{nichos.map(n => (
						<div key={n.id} className="lj-item-nicho">
							<AtalhoNicho id={n.id} nome={n.nome} capa={n.capa} />
						</div>
					))}
				</Trilho>
			</Revelar>

			<div className="lj-faixa mt-6 hidden lg:block">
				<RevelarCascata className="grid grid-cols-7 gap-4">
					{nichos.map((n, i) => (
						<ItemCascata key={n.id} indice={i} className="grid">
							<AtalhoNicho id={n.id} nome={n.nome} capa={n.capa} />
						</ItemCascata>
					))}
				</RevelarCascata>
			</div>
		</section>
	);
}

/*
 * A foto fica escondida do leitor de tela: o link se chama pelo nicho, e
 * ouvir "Letreiro infantil de parede, Decoração" faria a foto parecer o
 * destino do toque.
 */
function AtalhoNicho({ id, nome, capa }: { id: string; nome: string; capa: Produto }) {
	return (
		<Link href={`/produtos?categoria=${id}`} className="lj-nicho">
			<span className="lj-palco camadas" aria-hidden="true">
				<FotoPeca produto={capa} sizes="(max-width: 640px) 148px, (max-width: 1024px) 176px, 160px" />
			</span>
			<span className="lj-nicho-nome">{nome}</span>
		</Link>
	);
}

/* ------------------------------------------------------- disponibilidade --- */

/**
 * As três respostas para "quando chega?", explicadas uma vez e lado a lado.
 * O cartão só mostra o selo na exceção (pronta ou na impressora); aqui é
 * onde os três ganham significado.
 */
export function ComoChega() {
	return (
		<div className="grid gap-3 sm:grid-cols-3">
			{DISPONIBILIDADES.map(d => (
				<div key={d} className="lj-bloco">
					<SeloEntrega estado={d} />
					<p className="lj-corpo mt-3 text-[0.9375rem]">
						{ROTULO_DISPONIBILIDADE[d].explica ?? SOB_ENCOMENDA_NO_BLOCO}
					</p>
				</div>
			))}
		</div>
	);
}

/**
 * Na ficha, "sob encomenda" não leva frase: a ficha técnica diz. Aqui, ao lado dos
 * outros dois estados, o cartão vazio parecia quebrado — então vai a mesma
 * resposta da dúvida frequente. "Feito depois do seu pedido, do jeito que
 * você pedir" saiu a pedido do usuário (2026-12-07).
 */
const SOB_ENCOMENDA_NO_BLOCO =
	"Leva mais tempo, e é onde entram o nome, a cor e o tamanho que você escolher.";

/* ----------------------------------------------------------- como funciona --- */

export const PASSOS = [
	{
		titulo: "Escolha a peça e a cor",
		texto:
			"Junte no carrinho as peças que quiser. O que não tem preço aqui, a gente combina no WhatsApp.",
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
		r: "Quando a peça tem preço no site, é o preço dela. O que não tem preço a gente combina pelo WhatsApp, junto com o frete, que depende do seu CEP e de quantas peças você levar. Juntar vários itens quase sempre sai mais barato do que pedir um de cada vez.",
	},
	{
		p: "Qual é a diferença entre pronta entrega, em produção e sob encomenda?",
		r: "Pronta entrega já está impresso e embalado aqui: sai no mesmo dia. Em produção está na impressora agora, e são poucos dias. Sob encomenda leva mais tempo, e é onde entram o nome, a cor e o tamanho que você escolher.",
	},
	{
		p: "Dá para pedir algo que não está no site?",
		r: "Dá, e é metade do que fazemos. Manda uma foto, um desenho ou só a descrição no WhatsApp. A gente diz se é possível, quanto custa e em quantos dias fica pronto, sem compromisso.",
	},
	// Com a revenda fechada, a pergunta perde o "para revenda" e a resposta
	// para de mandar para uma página que está em construção.
	REVENDA_ABERTA
		? {
				p: "Vocês fazem em quantidade, para revenda?",
				r: "Fazemos. Temos condições de atacado para lojas e para quem revende em feira ou pela internet, e também trabalhamos com consignação. A página de revendedores explica como funciona.",
			}
		: {
				p: "Vocês fazem em quantidade?",
				r: "Fazemos, sob encomenda: manda a quantidade e a data no WhatsApp que a gente responde com preço e prazo. A revenda para lojas ainda está em construção.",
			},
	{
		p: "Quanto tempo leva para chegar?",
		r: "Depende do envio escolhido e do seu endereço, e a gente combina antes de fechar. Nada é postado sem você saber quando chega.",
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
			{/*
			 * `leitura`, não `secaoB`: na home esta chamada cai logo ACIMA das
			 * dúvidas, que são `secaoB`. Com as duas iguais, a mesma cápsula
			 * aparecia no mesmo lugar em duas seções coladas — e o anel que
			 * atravessa a emenda vinha cair bem em cima dela. `leitura` é o
			 * arranjo esparso, que é o certo para um bloco de texto curto.
			 */}
			<Formas arranjo="leitura" />
			<div className="lj-faixa">
				{REVENDA_ABERTA ? <ConvitePraRevenda /> : <RevendaEmConstrucao />}
			</div>
		</section>
	);
}

/**
 * A revenda fechada no lançamento (`@/dados/revenda`): a mesma pergunta,
 * respondida com "em construção". Sem botão — ele levaria a uma página que
 * só repete o aviso, e um toque gasto para nada é pior do que nenhum botão.
 */
function RevendaEmConstrucao() {
	return (
		<div className="lj-bloco lj-bloco-cheio">
			<span className="lj-em-breve">Em construção</span>
			<h2 className="lj-h2 mt-4">Quer revender nossas peças?</h2>
			<p className="lj-corpo mt-3">
				Estamos preparando as condições para lojas e revendedores. Logo, logo elas
				aparecem aqui.
			</p>
		</div>
	);
}

/** A chamada de quando a revenda estiver aberta. */
function ConvitePraRevenda() {
	return (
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
				<span className="lj-btn-gota">
					<Seta />
				</span>
			</Link>
		</div>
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
					className="lj-btn lj-btn-navy mt-6"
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
