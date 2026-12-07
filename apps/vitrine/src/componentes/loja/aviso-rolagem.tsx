"use client";

import { useEffect, useState } from "react";
import { Seta } from "./arte";
import { useCarrinho } from "./carrinho";

/**
 * A gota que avisa que a página continua.
 *
 * O herói foi medido para caber INTEIRO na primeira dobra do celular — foi o
 * pedido do usuário, que via as fotos cortadas. O efeito colateral: a dobra
 * passou a parecer a página toda. Nada espiava embaixo, e no celular a barra
 * de rolagem só aparece depois que se rola.
 *
 * Daí esta gota marinha no canto de baixo à direita — o único canto livre do
 * herói no celular (as gotas de foto ocupam as duas colunas, e a da direita
 * termina mais alto). Ela entra depois da coreografia do herói, balança
 * devagar para baixo e SOME no primeiro movimento de rolagem: depois que a
 * pessoa já sabe que dá para rolar, o aviso só atrapalharia. Tocada, ela
 * leva à seção seguinte.
 *
 * Fica fora quando há item no carrinho: a barra do carrinho ocupa o rodapé
 * da tela, e já é sinal de sobra de que existe mais coisa.
 */

/** Rolou mais que isto, o aviso cumpriu o papel. */
const ROLOU = 24;

export function AvisoRolagem() {
	const { quantidade } = useCarrinho();
	const [noTopo, setNoTopo] = useState(true);

	useEffect(() => {
		const medir = () => setNoTopo(window.scrollY <= ROLOU);
		medir();
		window.addEventListener("scroll", medir, { passive: true });
		return () => window.removeEventListener("scroll", medir);
	}, []);

	function descer() {
		const proxima = document.querySelector(".lj-heroi")?.nextElementSibling;
		const suave = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		if (proxima) proxima.scrollIntoView({ behavior: suave ? "smooth" : "auto", block: "start" });
		else window.scrollBy({ top: window.innerHeight * 0.7, behavior: suave ? "smooth" : "auto" });
	}

	const visivel = noTopo && quantidade === 0;

	return (
		<button
			type="button"
			className="lj-rolar"
			data-visivel={visivel ? "1" : undefined}
			aria-hidden={visivel ? undefined : true}
			tabIndex={visivel ? undefined : -1}
			aria-label="Ver o resto da página"
			onClick={descer}
		>
			{/* Três camadas, três movimentos: o botão some ao rolar (opacidade),
			    a gota entra uma vez depois do herói, a seta balança. */}
			<span className="lj-rolar-gota">
				<Seta tamanho={20} />
			</span>
		</button>
	);
}
