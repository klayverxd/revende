import type { CSSProperties } from "react";

/**
 * As formas flutuantes do fundo.
 *
 * ────────────────────────────────────────────────────────────────────────────
 * POR QUE ISTO É UM COMPONENTE COM ARRANJOS PRONTOS, e não quatro `<div>`
 * soltas em cada página.
 *
 * Enfeite de fundo é o lugar onde uma identidade se desfaz mais rápido: cada
 * tela ganha "só mais um anelzinho", as cores escorregam, os tamanhos param de
 * conversar, e em três meses o site parece montado por quatro pessoas. Aqui
 * existem QUATRO arranjos nomeados e mais nenhum; quem precisar de um quinto
 * acrescenta aqui, onde ele fica ao lado dos outros e a comparação é
 * inevitável.
 *
 * O vocabulário é o das referências escolhidas pelo usuário (Kvarto, Ravlo,
 * Repalo): anel, disco, cruz e arco. Quatro peças, nada de estrela, onda ou
 * triângulo — a disciplina é o que faz parecer uma marca em vez de um banco
 * de clip-art.
 *
 * REGRAS QUE O COMPONENTE SOZINHO NÃO GARANTE:
 *
 *   1. O pai PRECISA ter `position: relative` e `overflow: clip`. As peças
 *      são posicionadas para fora da margem de propósito — é o que faz o
 *      fundo parecer maior que a tela — e sem o corte isso vira rolagem
 *      horizontal, que no celular é o defeito mais caro que existe.
 *      `.lj-navy` já traz os dois; qualquer outro pai precisa pôr.
 *
 *   2. Nada de peça grande atrás de texto longo. Elas moram nos cantos.
 * ────────────────────────────────────────────────────────────────────────────
 */

type Figura = "anel" | "disco" | "cruz" | "arco";

interface Peca {
	readonly f: Figura;
	/** Lado do quadrado que a contém, em px. O arco usa metade da altura. */
	readonly d: number;
	/** Um token de cor; a peça é desenhada com `currentColor`. */
	readonly cor: string;
	readonly top?: string;
	readonly bottom?: string;
	readonly left?: string;
	readonly right?: string;
	/** Gira o arco e a cruz. A cruz torta é o que ela tem de brincalhão. */
	readonly giro?: number;
	/**
	 * Some no celular. Vale para a peça que só existe para preencher canto
	 * de desktop — em 390px ela estaria por cima do texto ou fora da tela.
	 */
	readonly longe?: boolean;
	/** Deriva alguns pixels conforme a seção passa pela tela. */
	readonly deriva?: boolean;
}

/**
 * Os arranjos nomeados.
 *
 * `heroi` é o mais cheio porque é o único bloco que a pessoa vê parada, antes
 * de rolar; `calma` é quase nada, para as seções de leitura — ali a forma
 * serve de respiro entre dois blocos, não de assunto.
 *
 * `secaoA` e `secaoB` existem porque as fileiras de produto se repetem: com
 * um arranjo só, a terceira seção denunciava a cópia (a mesma peça, no mesmo
 * canto, três vezes descendo a página). São espelhados — um pesa à direita, o
 * outro à esquerda — e a home alterna entre eles, o que basta para o olho ler
 * como variação e não como repetição.
 */
const ARRANJOS = {
	heroi: [
		{ f: "anel", d: 180, cor: "var(--lj-acao)", top: "-70px", right: "-60px", deriva: true },
		{ f: "disco", d: 88, cor: "var(--lj-navy)", bottom: "-28px", left: "-30px" },
		{ f: "arco", d: 120, cor: "var(--lj-areia)", top: "22%", left: "-56px", giro: 90 },
		{ f: "cruz", d: 34, cor: "var(--lj-acao)", bottom: "14%", right: "4%", giro: 14 },
	],
	navy: [
		{ f: "anel", d: 200, cor: "var(--lj-navy-suave)", bottom: "-96px", left: "-72px", deriva: true },
		{ f: "disco", d: 64, cor: "var(--lj-acao)", top: "12%", right: "7%", deriva: true },
		{ f: "cruz", d: 40, cor: "var(--lj-navy-tinta)", top: "62%", right: "16%", giro: -12, longe: true },
		{ f: "arco", d: 96, cor: "var(--lj-navy-fio)", top: "-18px", left: "22%", giro: 180, longe: true },
	],
	calma: [
		{ f: "disco", d: 120, cor: "var(--lj-palco)", top: "-44px", right: "-44px", deriva: true },
		{ f: "cruz", d: 28, cor: "var(--lj-acao)", bottom: "12%", left: "3%", giro: 18 },
	],
	secaoA: [
		{ f: "anel", d: 150, cor: "var(--lj-areia)", top: "-54px", right: "-52px", deriva: true },
		{ f: "cruz", d: 30, cor: "var(--lj-acao)", bottom: "18%", left: "3%", giro: -14 },
	],
	secaoB: [
		{ f: "arco", d: 140, cor: "var(--lj-palco)", bottom: "-6px", left: "-50px", giro: 90, deriva: true },
		{ f: "disco", d: 46, cor: "var(--lj-acao)", top: "16%", right: "5%", deriva: true },
	],
	rodape: [
		{ f: "arco", d: 160, cor: "var(--lj-navy-suave)", bottom: "-40px", right: "-40px", longe: true },
		{ f: "anel", d: 96, cor: "var(--lj-acao)", top: "-36px", left: "12%", deriva: true },
	],
} satisfies Record<string, readonly Peca[]>;

export type ArranjoFormas = keyof typeof ARRANJOS;

/**
 * O arco é meia cápsula: a caixa tem metade da altura da largura, senão a
 * curva do topo vira um ovo em vez do semicírculo que a referência tem.
 */
function medidas(p: Peca): CSSProperties {
	const altura = p.f === "arco" ? p.d / 2 : p.d;
	return {
		// Em variável, não em `width`: o celular encolhe a peça pela folha,
		// e um `scale` no `transform` apagaria o giro que mora aqui.
		"--lj-f-l": `${p.d}px`,
		"--lj-f-a": `${altura}px`,
		top: p.top,
		bottom: p.bottom,
		left: p.left,
		right: p.right,
		color: p.cor,
		transform: p.giro ? `rotate(${p.giro}deg)` : undefined,
	} as CSSProperties;
}

export function Formas({ arranjo }: { readonly arranjo: ArranjoFormas }) {
	/*
	 * O alargamento para `Peca[]` é preciso: o `satisfies` mantém o tipo
	 * literal de cada arranjo, e aí uma peça que não declarou `longe` não tem
	 * a propriedade no tipo dela. É o mesmo `satisfies` que garante que nenhuma
	 * peça invente um campo — vale os dois.
	 */
	const pecas: readonly Peca[] = ARRANJOS[arranjo];
	return (
		<div className="lj-formas" aria-hidden="true">
			{pecas.map((p, i) => (
				<span
					key={i}
					className="lj-forma"
					data-f={p.f}
					data-longe={p.longe ? "1" : undefined}
					data-deriva={p.deriva ? "1" : undefined}
					style={medidas(p)}
				/>
			))}
		</div>
	);
}
