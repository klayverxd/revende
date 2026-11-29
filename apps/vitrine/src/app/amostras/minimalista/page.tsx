import type { Metadata } from "next";
import { Space_Grotesk } from "next/font/google";
import { Pagina } from "@/componentes/minimalista/pagina";
import "./minimalista.css";

/**
 * Amostra E — Minimalista divertido.
 *
 * A fonte fica aqui, na rota, e não no layout global: cada amostra carrega só
 * a sua personalidade, e nenhuma paga o peso das outras.
 *
 * Uma família só, e de propósito. Numa direção com poucos elementos na tela a
 * letra **é** a direção, e misturar duas já seria ornamento. Space Grotesk
 * (OFL, variável 300–700) é grotesca e neutra na estrutura — hierarquia por
 * tamanho e peso, como a direção pede — mas tem o detalhe torto nos terminais
 * e nas diagonais que vem da Space Mono. É o mesmo truque da página: base
 * séria, uma piada discreta. Não é Inter, Roboto nem Poppins, e não repete a
 * letra de nenhuma das outras amostras.
 */
const fonte = Space_Grotesk({
	subsets: ["latin", "latin-ext"],
	variable: "--fonte-mini",
	display: "swap",
	fallback: ["ui-sans-serif", "system-ui", "Segoe UI", "sans-serif"],
});

export const metadata: Metadata = {
	title: "Minimalista divertido — amostra da Vitrine | Imprimimos 3D",
	description:
		"Amostra de direção visual: muito branco e uma linha só — o filamento — que desenha a loja inteira.",
};

export default function PaginaMinimalista() {
	return (
		<div className={fonte.variable}>
			<Pagina />
		</div>
	);
}
