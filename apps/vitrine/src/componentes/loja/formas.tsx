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
 * Repalo): anel, disco, cruz, arco e cápsula. CINCO peças, nada de estrela,
 * onda ou triângulo — a disciplina é o que faz parecer uma marca em vez de um
 * banco de clip-art.
 *
 * A cápsula entrou em 2026-12-06, com a referência Ravlo na mão. Ela não é
 * figura nova de verdade: é a forma do botão principal e do chip, que a folha
 * já reserva em `--lj-r-pilula`. Trazê-la para o fundo faz o enfeite citar a
 * interface em vez de inventar um repertório paralelo — que é exatamente a
 * diferença entre fundo com assinatura e papel de parede.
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

type Figura = "anel" | "disco" | "cruz" | "arco" | "capsula";

interface Peca {
	readonly f: Figura;
	/** Lado do quadrado que a contém, em px. Arco e cápsula são mais baixos. */
	readonly d: number;
	/** Um token de cor; a peça é desenhada com `currentColor`. */
	readonly cor: string;
	readonly top?: string;
	readonly bottom?: string;
	readonly left?: string;
	readonly right?: string;
	/** Gira o arco, a cruz e a cápsula. A cruz torta é o que ela tem de brincalhão. */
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
		{ f: "capsula", d: 132, cor: "var(--lj-palco)", top: "6%", right: "26%", giro: -16, longe: true },
		{ f: "disco", d: 22, cor: "var(--lj-navy-suave)", top: "52%", right: "3%" },
		{ f: "anel", d: 58, cor: "var(--lj-areia)", bottom: "6%", left: "34%", longe: true },
	],
	navy: [
		{ f: "anel", d: 200, cor: "var(--lj-navy-suave)", bottom: "-96px", left: "-72px", deriva: true },
		{ f: "disco", d: 64, cor: "var(--lj-acao)", top: "12%", right: "7%", deriva: true },
		{ f: "cruz", d: 40, cor: "var(--lj-navy-tinta)", top: "62%", right: "16%", giro: -12, longe: true },
		{ f: "arco", d: 96, cor: "var(--lj-navy-fio)", top: "-18px", left: "22%", giro: 180, longe: true },
		{ f: "capsula", d: 150, cor: "var(--lj-navy-realce)", bottom: "14%", right: "-46px", giro: 24 },
		{ f: "disco", d: 26, cor: "var(--lj-navy-suave)", top: "28%", left: "12%", longe: true },
	],
	calma: [
		{ f: "disco", d: 120, cor: "var(--lj-palco)", top: "-44px", right: "-44px", deriva: true },
		{ f: "cruz", d: 28, cor: "var(--lj-acao)", bottom: "12%", left: "3%", giro: 18 },
		{ f: "capsula", d: 104, cor: "var(--lj-areia)", bottom: "-18px", right: "18%", giro: -8, longe: true },
		{ f: "anel", d: 44, cor: "var(--lj-navy-suave)", top: "18%", left: "-16px" },
	],
	secaoA: [
		{ f: "anel", d: 150, cor: "var(--lj-areia)", top: "-54px", right: "-52px", deriva: true },
		{ f: "cruz", d: 30, cor: "var(--lj-acao)", bottom: "18%", left: "3%", giro: -14 },
		{ f: "capsula", d: 118, cor: "var(--lj-palco)", top: "26%", left: "-54px", giro: 72 },
		{ f: "disco", d: 20, cor: "var(--lj-navy-suave)", top: "9%", left: "26%", longe: true },
		{ f: "arco", d: 86, cor: "var(--lj-areia)", bottom: "-4px", right: "22%", longe: true },
	],
	secaoB: [
		{ f: "arco", d: 140, cor: "var(--lj-palco)", bottom: "-6px", left: "-50px", giro: 90, deriva: true },
		{ f: "disco", d: 46, cor: "var(--lj-acao)", top: "16%", right: "5%", deriva: true },
		{ f: "capsula", d: 126, cor: "var(--lj-areia)", top: "-20px", right: "24%", giro: -22, longe: true },
		{ f: "anel", d: 64, cor: "var(--lj-navy-suave)", bottom: "20%", right: "-22px" },
		{ f: "cruz", d: 24, cor: "var(--lj-navy)", bottom: "8%", left: "30%", giro: 20, longe: true },
	],
	/** O topo do catálogo: a grade já é densa, então as peças ficam nas bordas. */
	catalogo: [
		{ f: "anel", d: 128, cor: "var(--lj-areia)", top: "-46px", left: "-44px", deriva: true },
		{ f: "capsula", d: 110, cor: "var(--lj-palco)", top: "18%", right: "-40px", giro: 18 },
		{ f: "cruz", d: 26, cor: "var(--lj-acao)", bottom: "16%", right: "8%", giro: -10, longe: true },
		{ f: "disco", d: 34, cor: "var(--lj-navy-suave)", bottom: "-12px", left: "18%", longe: true },
	],
	/** Páginas de texto: peças só nas margens, nunca atrás do parágrafo. */
	leitura: [
		{ f: "arco", d: 128, cor: "var(--lj-palco)", top: "-10px", right: "-48px", giro: 90, deriva: true },
		{ f: "disco", d: 56, cor: "var(--lj-areia)", bottom: "12%", left: "-24px" },
		{ f: "cruz", d: 26, cor: "var(--lj-acao)", top: "14%", left: "4%", giro: 16, longe: true },
		{ f: "capsula", d: 96, cor: "var(--lj-areia)", bottom: "-22px", right: "26%", giro: -12, longe: true },
	],
	rodape: [
		{ f: "arco", d: 160, cor: "var(--lj-navy-suave)", bottom: "-40px", right: "-40px", longe: true },
		{ f: "anel", d: 96, cor: "var(--lj-acao)", top: "-36px", left: "12%", deriva: true },
		{ f: "capsula", d: 128, cor: "var(--lj-navy-realce)", top: "32%", right: "14%", giro: -18, longe: true },
		{ f: "disco", d: 28, cor: "var(--lj-navy-suave)", bottom: "22%", left: "4%" },
	],
} satisfies Record<string, readonly Peca[]>;

export type ArranjoFormas = keyof typeof ARRANJOS;

/**
 * Cada figura tem a sua proporção, e as duas que não são quadradas precisam
 * dela na medida, não no `transform`:
 *
 *   ARCO — metade da altura da largura. Com a caixa quadrada, a curva do topo
 *   vira um ovo em vez do semicírculo que a referência tem.
 *
 *   CÁPSULA — 34% da largura. É o que dá a barra do botão; mais alta que isso
 *   ela vira um comprimido gordo, e no limite um disco esticado.
 */
const PROPORCAO: Partial<Record<Figura, number>> = { arco: 0.5, capsula: 0.34 };

function medidas(p: Peca): CSSProperties {
	const altura = p.d * (PROPORCAO[p.f] ?? 1);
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
