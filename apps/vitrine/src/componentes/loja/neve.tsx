import type { CSSProperties } from "react";

/**
 * A neve da pele de Natal.
 *
 * Só marcação: quem decide se ela aparece é a folha, que só mostra a camada
 * com `data-tema="natal"` no `.loja` e sem movimento reduzido. Assim o
 * componente não precisa saber que dia é hoje — quem sabe é o script do
 * layout, antes da primeira pintura —, e fora da época são 30 `<span>`
 * escondidos, que não custam nada.
 *
 * Os números saem de um sorteio com semente fixa, e não de `Math.random()`:
 * o servidor desenha a página e o navegador a hidrata, e um sorteio
 * diferente em cada lado é erro de hidratação a cada carga.
 *
 * O atraso é NEGATIVO: cada floco começa no meio da queda, e a página abre
 * com a neve já caindo, em vez de uma leva inteira nascendo no topo ao
 * mesmo tempo.
 */

const FLOCOS = 30;

function sorteio(semente: number): () => number {
	let h = semente >>> 0;
	return () => {
		h = (h + 0x6d2b79f5) | 0;
		let t = Math.imul(h ^ (h >>> 15), 1 | h);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const sortear = sorteio(1225);
const flocos = Array.from({ length: FLOCOS }, (_, i) => {
	const tempo = 11 + sortear() * 13; // 11 a 24 s para atravessar a tela
	return {
		"--x": `${((i + sortear()) / FLOCOS) * 100}%`,
		"--s": `${(2 + sortear() * 4).toFixed(1)}px`,
		"--o": (0.45 + sortear() * 0.45).toFixed(2),
		"--t": `${tempo.toFixed(1)}s`,
		"--a": `${(-sortear() * tempo).toFixed(1)}s`,
		"--b": `${(6 + sortear() * 18).toFixed(0)}px`,
	} as CSSProperties;
});

export function Neve() {
	return (
		<div className="lj-neve" aria-hidden="true">
			{flocos.map((estilo, i) => (
				<span key={i} className="lj-neve-floco" style={estilo} />
			))}
		</div>
	);
}
