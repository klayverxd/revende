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
	ANDA_SOZINHA,
	ARRANJOS,
	alturaDaPeca,
	type ArranjoFormas,
	type Peca,
} from "./formas-arranjos";

export type { ArranjoFormas };

/**
 * A medida vai em VARIÁVEL, e não em `width` direto, para o celular poder
 * encolher a peça pela folha sem mexer nas propriedades de movimento.
 *
 * O GIRO VAI EM `rotate`, NÃO EM `transform`. Três coisas movem a mesma peça,
 * e cada uma tem a sua propriedade justamente para não se apagarem:
 *
 *   rotate     o giro, daqui, fixo
 *   translate  o ímã do ponteiro (`ima.tsx`), a cada quadro
 *   transform  a deriva da rolagem (`animation-timeline: view()`), na folha
 *
 * O navegador compõe as três na ordem acima. Enquanto o giro morava em
 * `transform`, a deriva o apagava: o arco de 90° da `secaoB` e o da `leitura`
 * ficavam DEITADOS assim que entravam na tela, e nada acusava — a animação
 * simplesmente vencia o `style`, que é o comportamento normal dela.
 */
/**
 * A VARIAÇÃO DA FLUTUAÇÃO, peça por peça.
 *
 * Todas flutuando no mesmo ritmo não parecem soltas no ar: parecem uma camada
 * só subindo e descendo, que é efeito de slide, não de peça boiando. A
 * diferença vem do índice — determinística, para o servidor e o navegador
 * renderizarem igual (um `Math.random()` aqui daria erro de hidratação a cada
 * carga).
 *
 * O ATRASO É NEGATIVO de propósito: a animação já começa no meio do ciclo, e
 * cada peça num ponto diferente. Com atraso positivo elas ficariam todas
 * paradas esperando a vez, e a página abriria com o fundo congelado.
 *
 * A amplitude vem de `ANDA_SOZINHA`, a MESMA constante que o teste de
 * colisão soma na folga. Aumentar aqui sem aumentar lá deixaria duas peças se
 * encostando no meio do voo, com o teste verde.
 */
function flutuacao(i: number): CSSProperties {
	return {
		"--lj-f-dur": `${7 + ((i * 17) % 50) / 10}s`,
		"--lj-f-atraso": `-${((i * 23) % 60) / 10}s`,
		"--lj-f-vira": `${((i * 37) % 9) - 4}deg`,
		"--lj-f-sobe": `${ANDA_SOZINHA - (i % 3)}px`,
	} as CSSProperties;
}

function medidas(p: Peca): CSSProperties {
	return {
		"--lj-f-l": `${p.d}px`,
		"--lj-f-a": `${alturaDaPeca(p)}px`,
		top: p.top,
		bottom: p.bottom,
		left: p.left,
		right: p.right,
		color: p.cor,
		rotate: p.giro ? `${p.giro}deg` : undefined,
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
		/* `data-arranjo` é para quem depura: sem ele, descobrir qual seção usa
		   qual arranjo exige contar peças na tela. */
		<div className="lj-formas" data-arranjo={arranjo} aria-hidden="true">
			{pecas.map((p, i) => (
				<span
					key={i}
					className="lj-forma"
					data-f={p.f}
					data-longe={p.longe ? "1" : undefined}
					data-deriva={p.deriva ? "1" : undefined}
					style={{ ...medidas(p), ...flutuacao(i) }}
				/>
			))}
		</div>
	);
}
