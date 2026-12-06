"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * O miolo da loja, com entrada a cada troca de tela.
 *
 * ────────────────────────────────────────────────────────────────────────────
 * O PROBLEMA. Navegação de App Router não recarrega a página: da home para o
 * catálogo o cabeçalho fica parado e o miolo troca de um quadro para o outro,
 * sem nada no meio. No desktop ainda há a barra de endereço mudando; no
 * celular, que é de onde vem quase todo mundo, não há pista nenhuma de que o
 * toque foi registrado — e a sensação é de ter clicado errado.
 *
 * COMO. `key={rota}` faz o React descartar a árvore anterior e montar a nova,
 * o que reinicia a animação da folha a cada mudança de caminho. Vale notar o
 * que ele NÃO reinicia: `/produtos?categoria=geek` tem o mesmo `pathname` que
 * `/produtos`, então marcar um filtro não re-anima a lista — que é exatamente
 * o certo, porque ali a pessoa está comparando produto, não trocando de tela.
 *
 * O movimento mora na folha (`.lj-pagina`), não aqui: é CSS pelo mesmo motivo
 * que o resto do site é CSS — uma biblioteca de animação custaria dezenas de
 * kB de JavaScript em TODAS as páginas, por 240 ms de opacidade.
 * ────────────────────────────────────────────────────────────────────────────
 */
export function Pagina({ children }: { readonly children: ReactNode }) {
	const rota = usePathname();
	return (
		<main key={rota} className="lj-pagina">
			{children}
		</main>
	);
}
