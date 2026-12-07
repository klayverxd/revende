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
 *   2. Peça de cor nunca passa por trás de texto. Isso não se garante aqui,
 *      em porcentagem: é medido na página (`formas-guarda.tsx`), e a peça
 *      que chegaria perto de uma frase troca para o tom de fundo.
 * ────────────────────────────────────────────────────────────────────────────
 */

import {
	ANDA_SOZINHA,
	ARRANJOS,
	GIRAM,
	alturaDaPeca,
	tomDaPeca,
	type ArranjoFormas,
	type Peca,
} from "./formas-arranjos";

export type { ArranjoFormas };

/**
 * TRÊS MOVIMENTOS, DUAS CAMADAS.
 *
 * Cada peça é um `<span>` por fora e outro por dentro, e não é capricho: são
 * três movimentos independentes, e o navegador só tem três propriedades de
 * movimento — que ele compõe numa ordem fixa, `translate → rotate →
 * transform`, cada uma DENTRO do sistema de coordenadas da anterior.
 *
 *   FORA      translate   o ímã do ponteiro (`ima.tsx`), a cada quadro
 *             transform   a flutuação, na folha (`lj-flutua`)
 *   DENTRO    rotate      o giro periódico, na folha (`lj-gira`)
 *             transform   o giro do ponteiro e do toque (`ima.tsx`)
 *
 * Os dois giros de dentro SOMAM: `transform` vem depois de `rotate`, e dois
 * giros em torno do mesmo centro se acumulam. A peça que está no meio do giro
 * periódico e recebe um toque gira mais, não pula.
 *
 * Numa camada só, o giro ficaria ENTRE o ímã e a flutuação, e a flutuação
 * passaria a acontecer no sistema já girado: a peça andaria para a direita
 * com a cruz em 0° e para a esquerda com ela em 180°, e o caminho todo
 * rodaria junto com ela. Separando, os dois de fora andam na tela e o de
 * dentro gira a figura no lugar.
 *
 * O ângulo inicial (`giro` do arranjo) vai em variável, `--lj-g`, porque a
 * animação do giro escreve `rotate` e venceria um `rotate` no `style` — a
 * peça perderia a pose dela no primeiro quadro. A folha lê a mesma variável
 * parada (sem animação) e como ponto de partida da volta.
 */

/**
 * Um sorteio que dá sempre o mesmo resultado para a mesma semente.
 *
 * Tem de ser determinístico: o servidor desenha a página e o navegador a
 * hidrata, e um `Math.random()` aqui daria um caminho diferente em cada lado —
 * erro de hidratação a cada carga. Inteiro (`Math.imul`), e não `Math.sin`,
 * porque o último dígito do seno pode variar entre motores de JavaScript.
 */
function sorteio(texto: string): () => number {
	let h = 2166136261;
	for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
	return () => {
		h = (h + 0x6d2b79f5) | 0;
		let t = Math.imul(h ^ (h >>> 15), 1 | h);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const px = (v: number) => `${v.toFixed(1)}px`;

/**
 * O CAMINHO DA FLUTUAÇÃO E O RITMO DO GIRO, peça por peça.
 *
 * Quatro pontos em volta do lugar da peça, cada um num quarto do círculo e
 * a uma distância sorteada. A peça passa por eles e volta ao primeiro, então
 * desenha uma volta torta — não um sobe-e-desce. Todas no mesmo caminho não
 * pareceriam soltas no ar: pareceriam uma camada só balançando, que é efeito
 * de slide.
 *
 * NENHUM PONTO PASSA DE `ANDA_SOZINHA`, a MESMA constante que o teste de
 * colisão soma na folga. Aumentar o voo aqui sem aumentar lá deixaria duas
 * peças se encostando no meio do caminho, com o teste verde.
 *
 * A semente é o arranjo MAIS o índice. Só o índice daria a mesma coreografia
 * à primeira peça de todas as seções, e o olho acha o padrão rolando a página.
 *
 * OS ATRASOS SÃO NEGATIVOS de propósito: a animação já começa no meio, cada
 * peça num ponto. Com atraso positivo elas esperariam paradas a vez delas, e
 * a página abriria com o fundo congelado.
 */
function movimento(arranjo: ArranjoFormas, i: number, p: Peca) {
	const r = sorteio(`${arranjo}:${i}`);

	const fora: Record<string, string> = {};
	const partida = r() * Math.PI * 2;
	for (let k = 0; k < 4; k++) {
		const angulo = partida + (k * Math.PI) / 2 + (r() - 0.5) * 0.9;
		const raio = ANDA_SOZINHA * (0.55 + 0.45 * r());
		fora[`--lj-f-x${k}`] = px(Math.cos(angulo) * raio);
		fora[`--lj-f-y${k}`] = px(Math.sin(angulo) * raio);
	}
	const voo = 10 + r() * 6;
	fora["--lj-f-dur"] = `${voo.toFixed(1)}s`;
	fora["--lj-f-atraso"] = `-${(r() * voo).toFixed(1)}s`;

	const dentro: Record<string, string> = {};
	if (p.giro) dentro["--lj-g"] = `${p.giro}deg`;
	const sentido = r() < 0.5 ? 1 : -1;
	if (GIRAM.includes(p.f)) {
		/*
		 * O GIRO É UM ARRANQUE, NÃO UMA RODA. Uma volta que acelera rápido e
		 * vai freando, uma pausa, e de novo — pedido do usuário em 2026-12-07.
		 * O ciclo inteiro é o giro (24% dele, na folha) mais a pausa.
		 *
		 * A cruz é leve: ciclo de 5 a 8 s. A cápsula tem corpo e gira mais
		 * devagar, em ciclos de 8 a 12 s — a mesma ideia de massa do ímã, onde
		 * a peça grande anda menos.
		 */
		const ciclo = p.f === "cruz" ? 5 + r() * 3 : 8 + r() * 4;
		dentro["--lj-g-dur"] = `${ciclo.toFixed(1)}s`;
		dentro["--lj-g-atraso"] = `-${(r() * ciclo).toFixed(1)}s`;
		dentro["--lj-g-volta"] = `${360 * sentido}deg`;
	}

	return { fora: fora as CSSProperties, dentro: dentro as CSSProperties, sentido };
}

/**
 * A medida vai em VARIÁVEL, e não em `width` direto, para o celular poder
 * encolher a peça pela folha sem mexer nas propriedades de movimento.
 *
 * A cor também (`--lj-f-cor`): no `color` do `style` ela venceria qualquer
 * regra da folha, e a guarda do texto precisa trocá-la pela folha.
 */
function medidas(p: Peca): CSSProperties {
	return {
		"--lj-f-l": `${p.d}px`,
		"--lj-f-a": `${alturaDaPeca(p)}px`,
		top: p.top,
		bottom: p.bottom,
		left: p.left,
		right: p.right,
		"--lj-f-cor": p.cor,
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
			{pecas.map((p, i) => {
				const { fora, dentro, sentido } = movimento(arranjo, i, p);
				return (
					<span
						key={i}
						className="lj-forma"
						data-f={p.f}
						data-tom={tomDaPeca(p)}
						/* O sentido vai no atributo para o ímã girar a peça para o
						   MESMO lado do giro periódico: dois sentidos na mesma
						   peça parecem defeito, não física. */
						data-gira={GIRAM.includes(p.f) ? String(sentido) : undefined}
						data-longe={p.longe ? "1" : undefined}
						style={{ ...medidas(p), ...fora }}
					>
						<span className="lj-forma-corpo" style={dentro} />
					</span>
				);
			})}
		</div>
	);
}
