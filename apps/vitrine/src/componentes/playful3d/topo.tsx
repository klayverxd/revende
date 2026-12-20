"use client";

/**
 * Topo e cena da impressora.
 *
 * A assinatura da página é literal: uma mesa de impressão em isometria, o bico
 * descendo, o filamento entrando por cima e uma peça do catálogo subindo
 * camada por camada. Nenhuma forma abstrata — é a impressora.
 *
 * As três camadas andam em velocidades diferentes conforme a rolagem, mas
 * ninguém escuta `scroll` aqui dentro: `useProfundidade` escreve uma variável
 * CSS no contêiner e cada camada usa só `translate3d`. São três camadas
 * promovidas, e só enquanto o topo está na tela.
 */
import type { CSSProperties } from "react";
import { MARCA } from "@imprimimos/tokens";
import { BotaoLink } from "./botao";
import { useAoEntrar, useProfundidade } from "./ganchos";
import { bloco } from "./iso";
import { Bico, Mesa, Peca } from "./pecas";

/** O logo é um cubo impresso: as mesmas três faces e as mesmas camadas. */
const CUBO = bloco({ l: 26, p: 26, a: 26 });

function MarcaCubo() {
	return (
		<svg viewBox="-26 -42 52 56" className="p3-logo-cubo" aria-hidden="true" focusable="false">
			<g className="p3-tom" style={{ "--p3-cor": "var(--color-marca)" } as CSSProperties}>
				<polygon points={CUBO.esq} className="p3-f p3-f-esq" />
				<polygon points={CUBO.esq} className="p3-cam p3-cam-esq p3-cam-claro" />
				<polygon points={CUBO.dir} className="p3-f p3-f-dir" />
				<polygon points={CUBO.dir} className="p3-cam p3-cam-dir p3-cam-claro" />
				<polygon points={CUBO.topo} className="p3-f p3-f-topo" />
			</g>
		</svg>
	);
}

const GARANTIAS = ["Você escolhe a cor", "Pronto em 2 a 15 dias", "Pedido pelo WhatsApp"];

interface PropsTopo {
	/** Cor do filamento da estação — sai na peça que está sendo impressa. */
	tinta: string;
}

export function Topo({ tinta }: PropsTopo) {
	const cena = useProfundidade<HTMLDivElement>();
	const [refPeca, entrou] = useAoEntrar<HTMLDivElement>();

	return (
		<header className="p3-topo">
			<div className="p3-topo-barra p3-largura">
				<p className="p3-logo">
					<MarcaCubo />
					<span>{MARCA.nome}</span>
				</p>
				<p className="p3-topo-marca">Impressão 3D feita em casa</p>
			</div>

			<div className="p3-hero p3-largura">
				<h1 className="p3-hero-titulo">
					Sai da nossa <span className="p3-grifo">impressora</span> direto para a sua mesa.
				</h1>
				<p className="p3-hero-sub">
					Chaveiro, carimbo, cortador, letreiro e miniatura. Feito à mão por um casal, uma peça
					de cada vez, na cor que você escolher.
				</p>
				<BotaoLink href="#mais-pedidos" largo tom="acao">
					Ver o que sai toda semana
				</BotaoLink>
				<ul className="p3-garantias">
					{GARANTIAS.map(g => (
						<li key={g}>{g}</li>
					))}
				</ul>
			</div>

			<div className="p3-cena" ref={cena}>
				<div className="p3-camada p3-camada-mesa">
					<Mesa />
				</div>
				<div className="p3-camada p3-camada-peca">
					<div ref={refPeca} className={entrou ? "imprimindo" : "p3-aguardando"}>
						<Peca produto="cortador-estrela" cor={tinta} />
					</div>
				</div>
				<div className="p3-camada p3-camada-bico">
					<Bico />
				</div>
			</div>
		</header>
	);
}
