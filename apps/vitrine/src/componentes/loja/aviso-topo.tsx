"use client";

import { useEffect, useState } from "react";

/**
 * A fita escura acima do cabeçalho.
 *
 * É o lugar das duas coisas que o cliente pergunta antes de olhar preço: se
 * chega onde ele mora e se dá para fazer do jeito dele. Ditas aqui, somem da
 * página — é metade do motivo de o cabeçalho ter emagrecido.
 *
 * Eram três, com "pronta entrega sai no mesmo dia". Saiu: prometer na fita o
 * que depende do item é promessa que a página de baixo desmente.
 *
 * "Sob encomenda" mora AQUI, e não em cada cartão (usuário, 2026-12-20): é
 * a regra da loja inteira, e dita uma vez fala por todos os produtos. O
 * cartão só ganha selo quando a peça foge dela.
 *
 * Ela ROLA JUNTO com a página, de propósito: só o cabeçalho gruda. Uma fita
 * fixa come 34px de tela em todas as páginas, e no celular isso é a altura
 * de um preço.
 *
 * Os avisos ficam empilhados no mesmo lugar, e só muda qual está opaco.
 * Assim a altura nunca muda — uma troca que remove e insere texto empurraria
 * a página inteira no meio da leitura.
 */

/**
 * O emoji fica SEPARADO do texto de propósito.
 *
 * Ele é decoração: na fita entra antes da frase, e na linha que o leitor de
 * tela anuncia não entra nenhuma vez — "caminhão Enviamos para todo o
 * Brasil" é o tipo de ruído que faz alguém desligar o leitor.
 */
const AVISOS = [
	{ emoji: "🚚", texto: "Enviamos para todo o Brasil" },
	{ emoji: "🎨", texto: "Tudo feito sob encomenda, do seu jeito" },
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
			 * novo a cada quatro segundos atrapalha. Os dois textos ficam no
			 * DOM, lidos de uma vez, e o palco fica escondido.
			 */}
			<p className="sr-only">{AVISOS.map(a => a.texto).join(". ")}.</p>

			<div className="lj-aviso-palco" aria-hidden="true">
				{AVISOS.map((a, n) => (
					<span
						key={a.texto}
						className="lj-aviso-item"
						data-ativo={n === i ? "1" : undefined}
					>
						<span className="lj-aviso-emoji">{a.emoji}</span>
						{a.texto}
					</span>
				))}
			</div>
		</div>
	);
}
