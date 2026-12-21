"use client";

import type { CSSProperties, ReactNode } from "react";

import { Bico, Caixa, Lapis } from "./arte";
import { Marca } from "./marca";
import { useAoEntrar } from "./movimento";

/**
 * O CAMINHO DA PEÇA — o que fica entre o herói e o catálogo.
 *
 * No lugar dele havia uma faixa escura com as promessas correndo, e o
 * usuário a recusou em 2026-12-07: "não estou achando que faz parte da nossa
 * identidade". Tinha razão por três lados. Letreiro correndo é o recurso de
 * qualquer tema de loja pronta; repetia a fita de avisos do topo, que já
 * reveza as mesmas frases; e texto andando é o que menos se lê no celular.
 *
 * O que entrou é a tese do site virando transição: o FIO. Uma linha de 2px,
 * o filamento, pendurada entre três gotas — a mesma gota marinho do herói,
 * dos botões e das categorias —, e cada gota é uma parada da peça:
 * você escolhe, imprimimos, chega até você. A do meio é o nome da marca, que
 * já é o verbo — e cabe numa linha, onde "A gente imprime" quebrava em duas
 * no celular e desalinhava a coluna. Desde 2026-12-21 ela é o LOGOTIPO, na
 * cor das gotas (usuário): escrito na fonte do texto, "Imprimimos" parecia
 * só mais um passo, e não a marca no meio do caminho. O fio se desenha uma vez
 * quando entra na tela, da esquerda para a direita, e cada gota aparece
 * quando a linha chega nela. Depois fica parado: um loop a menos no site.
 *
 * O conteúdo é o mesmo da faixa (os fatos que ela dizia, revisados pelo
 * usuário em 2026-12-06), não promessa nova — e ainda mais curto: em
 * 2026-12-07 ele cortou "depois do seu pedido" e "com rastreio". A parada do
 * meio ficou só com o título, e o detalhe passou a ser opcional.
 *
 * A LINHA É SVG ESTICADO (`preserveAspectRatio="none"`): a curva acompanha
 * qualquer largura. O fio continua com 2px SEM `non-scaling-stroke`, porque
 * a altura é fixa (24px de tela para 24 de desenho) e um traço quase
 * horizontal tem a espessura da escala vertical, que é 1. E aqui o
 * `non-scaling-stroke` quebrava o desenho: com ele o Chrome mede o tracejado
 * em pixels de tela, e no desktop, com a linha esticada a 880px, o "100%"
 * do `pathLength` cobria só dois terços dela — o fio parava antes da
 * terceira gota. As
 * gotas ficam no centro de três colunas iguais (1/6, 1/2 e 5/6 da largura),
 * que é exatamente onde a curva passa pela altura do meio.
 */

interface Parada {
	readonly icone: ReactNode;
	readonly titulo: string;
	readonly detalhe?: string;
	/** O título sai como o logotipo, e `titulo` vira o texto para leitor de tela. */
	readonly logotipo?: boolean;
}

const PARADAS: readonly Parada[] = [
	{ icone: <Lapis tamanho={20} />, titulo: "Você escolhe", detalhe: "nome, cor e tamanho" },
	{ icone: <Bico tamanho={20} />, titulo: "Imprimimos", logotipo: true },
	{ icone: <Caixa tamanho={20} />, titulo: "Chega até você", detalhe: "em todo o Brasil" },
];

/*
 * O fio PENDURADO entre as gotas, como o filamento entre dois pinos: reto ao
 * entrar em cada gota (y = 12, a altura do centro dela) e cedendo 10 unidades
 * no meio de cada vão. As tangentes são horizontais em todo ponto de emenda,
 * então a curva não quebra em lugar nenhum.
 */
const FIO =
	"M 0 12 C 40 12 70 12 100 12 " +
	"C 160 12 170 22 200 22 C 230 22 240 12 300 12 " +
	"C 360 12 370 22 400 22 C 430 22 440 12 500 12 " +
	"C 530 12 560 12 600 12";

export function CaminhoDaPeca() {
	/*
	 * 85% à vista, e não os 12% dos blocos que sobem: o que conta aqui é VER o
	 * fio se desenhar. Com 12%, no celular ele disparava ainda na carga — o
	 * caminho começa logo abaixo da primeira tela — e terminava antes de
	 * alguém rolar até ele.
	 */
	const { alvo, visivel } = useAoEntrar<HTMLElement>(0.85);

	return (
		<section
			ref={alvo}
			className="lj-caminho"
			aria-label="Como a sua peça chega até você"
			data-visivel={visivel ? "1" : undefined}
		>
			<div className="lj-faixa">
				<div className="lj-caminho-trilho">
					<svg
						className="lj-caminho-fio"
						viewBox="0 0 600 24"
						preserveAspectRatio="none"
						aria-hidden="true"
						focusable="false"
					>
						<path
							d={FIO}
							pathLength={100}
							fill="none"
							stroke="currentColor"
							strokeWidth={2}
							strokeLinecap="round"
						/>
					</svg>
					<ol className="lj-caminho-paradas">
						{PARADAS.map((p, i) => (
							<li key={p.titulo} className="lj-caminho-parada" style={{ "--i": i } as CSSProperties}>
								<span className="lj-caminho-gota" aria-hidden="true">
									{p.icone}
								</span>
								{p.logotipo ? (
									<span className="lj-caminho-titulo lj-caminho-logo">
										<Marca nome={p.titulo} />
									</span>
								) : (
									<span className="lj-caminho-titulo">{p.titulo}</span>
								)}
								{p.detalhe && <span className="lj-caminho-detalhe">{p.detalhe}</span>}
							</li>
						))}
					</ol>
				</div>
			</div>
		</section>
	);
}
