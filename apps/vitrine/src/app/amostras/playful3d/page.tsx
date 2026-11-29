import type { Metadata } from "next";
import { Manrope, Rubik } from "next/font/google";
import { Pagina } from "@/componentes/playful3d/pagina";
import "./playful3d.css";

/**
 * Amostra H — Playful 3D.
 *
 * As fontes ficam na rota, e não no layout global: cada amostra carrega só a
 * própria personalidade, e nenhuma paga o peso das outras.
 *
 * Rubik (OFL) nos títulos: geométrica, de cantos levemente arredondados e com
 * peso de sobra — a letra tem o mesmo volume de plástico das peças, e é
 * legível em 360 px. Manrope (OFL) no corpo: geométrica também, mas desenhada
 * para texto, com altura de x alta, que é o que segura o mínimo de 16 px no
 * celular. As duas são variáveis: dois arquivos para a página inteira, e
 * nenhuma delas é Inter, Roboto, Poppins, Baloo ou Nunito.
 */
const display = Rubik({
	subsets: ["latin", "latin-ext"],
	variable: "--fonte-display",
	display: "swap",
	fallback: ["system-ui", "Segoe UI", "sans-serif"],
});

const corpo = Manrope({
	subsets: ["latin", "latin-ext"],
	variable: "--fonte-corpo",
	display: "swap",
	fallback: ["system-ui", "Segoe UI", "sans-serif"],
});

export const metadata: Metadata = {
	title: "Playful 3D — amostra da Vitrine | Imprimimos 3D",
	description:
		"Amostra de direção visual: as peças do catálogo em isometria, com linhas de camada nas faces, sombra na mesma direção e profundidade em camadas.",
};

export default function PaginaPlayful3D() {
	return (
		<div className={`${display.variable} ${corpo.variable}`}>
			<Pagina />
		</div>
	);
}
