"use client";

import { useEffect, useState } from "react";

/**
 * A fita escura acima do cabeçalho.
 *
 * É o lugar das três coisas que o cliente pergunta antes de olhar preço: se
 * chega onde ele mora, em quanto tempo, e se dá para mudar a cor. Ditas
 * aqui, somem da página — é metade do motivo de o cabeçalho ter emagrecido.
 *
 * Ela ROLA JUNTO com a página, de propósito: só o cabeçalho gruda. Uma fita
 * fixa come 34px de tela em todas as páginas, e no celular isso é a altura
 * de um preço.
 *
 * Os três avisos ficam empilhados no mesmo lugar, e só muda qual está
 * opaco. Assim a altura nunca muda — uma troca que remove e insere texto
 * empurraria a página inteira no meio da leitura.
 */

const AVISOS = [
	"Enviamos para todo o Brasil",
	"Pronta entrega sai no mesmo dia",
	"Escolha a cor e o nome da sua peça",
];

/** Tempo de cada aviso na tela. Longo o bastante para ler sem correr. */
const INTERVALO = 4600;

export function AvisoTopo() {
	const [i, setI] = useState(0);

	useEffect(() => {
		// Quem pediu menos movimento fica com o primeiro aviso, parado: um
		// texto que troca sozinho é exatamente o que a preferência evita.
		const prefere = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
		if (prefere?.matches) return;

		const t = setInterval(() => setI(n => (n + 1) % AVISOS.length), INTERVALO);
		return () => clearInterval(t);
	}, []);

	return (
		<div className="lj-aviso">
			{/*
			 * Para leitor de tela isto é decoração que se repete, e anunciar de
			 * novo a cada quatro segundos atrapalha. Os três textos ficam no
			 * DOM, lidos de uma vez, e o palco fica escondido.
			 */}
			<p className="sr-only">{AVISOS.join(". ")}.</p>

			<div className="lj-aviso-palco" aria-hidden="true">
				{AVISOS.map((texto, n) => (
					<span key={texto} className="lj-aviso-item" data-ativo={n === i ? "1" : undefined}>
						{texto}
					</span>
				))}
			</div>
		</div>
	);
}
