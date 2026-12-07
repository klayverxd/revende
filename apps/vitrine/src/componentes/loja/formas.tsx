import type { CSSProperties } from "react";

/**
 * As formas flutuantes do fundo — a parte que desenha.
 *
 * ────────────────────────────────────────────────────────────────────────────
 * AS PEÇAS E AS POSIÇÕES MORAM EM `formas-arranjos.ts`, com o porquê de cada
 * regra e um teste que as prova. Aqui só se transforma aquilo em `style`.
 *
 * POR QUE ISTO É UM COMPONENTE COM ARRANJOS PRONTOS, e não um punhado de
 * `<div>` soltas em cada página: enfeite de fundo é onde uma identidade se
 * desfaz mais rápido. Cada tela ganha "só mais um anelzinho", as cores
 * escorregam, os tamanhos param de conversar, e em três meses o site parece
 * montado por quatro pessoas. Arranjo novo entra lá, ao lado dos outros, onde
 * a comparação é inevitável.
 *
 * REGRAS QUE O COMPONENTE SOZINHO NÃO GARANTE:
 *
 *   1. O pai PRECISA ter `position: relative` e `overflow: clip` — é o que
 *      `.lj-com-formas` faz, e o que `.lj-navy` e `.lj-rodape` já trazem. As
 *      peças são posicionadas para fora da margem de propósito (é o que faz o
 *      fundo parecer maior que a tela) e sem o corte isso vira rolagem
 *      horizontal, que no celular é o defeito mais caro que existe.
 *
 *   2. Nada de peça grande atrás de texto longo. Elas moram nos cantos.
 * ────────────────────────────────────────────────────────────────────────────
 */

import {
	ARRANJOS,
	alturaDaPeca,
	type ArranjoFormas,
	type Peca,
} from "./formas-arranjos";

export type { ArranjoFormas };

/**
 * A medida vai em VARIÁVEL, e não em `width` direto, para o celular poder
 * encolher a peça pela folha sem mexer no `transform` — que aqui já carrega o
 * giro da cruz, do arco e da cápsula, e seria sobrescrito por um `scale`.
 */
function medidas(p: Peca): CSSProperties {
	return {
		"--lj-f-l": `${p.d}px`,
		"--lj-f-a": `${alturaDaPeca(p)}px`,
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
