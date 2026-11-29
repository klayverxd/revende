import type { Metadata } from "next";
import { Baloo_2, Nunito } from "next/font/google";
import { Pagina } from "@/componentes/retropop/Pagina";
import "./retropop.css";

/**
 * Amostra B — Retropop.
 *
 * As fontes ficam aqui, na rota, e não no layout global: cada amostra carrega
 * só a sua personalidade, e nenhuma paga o peso das outras.
 *
 * Baloo 2 (OFL): display arredondado, terminais gordos, cara de letreiro dos
 * anos 70 — e ainda legível em 390px. Nunito (OFL): corpo humanista de
 * terminais arredondados, que conversa com o display sem brigar. Nenhuma das
 * duas é Inter, Roboto ou Poppins.
 */
const display = Baloo_2({
	subsets: ["latin", "latin-ext"],
	variable: "--fonte-display",
	display: "swap",
	fallback: ["ui-rounded", "Segoe UI", "system-ui", "sans-serif"],
});

const corpo = Nunito({
	subsets: ["latin", "latin-ext"],
	variable: "--fonte-corpo",
	display: "swap",
	fallback: ["system-ui", "Segoe UI", "sans-serif"],
});

export const metadata: Metadata = {
	title: "Retropop — amostra da Vitrine | Imprimimos 3D",
	description:
		"Amostra de direção visual: paleta quente dos anos 60–70, pílulas e arcos, com o azul da marca como única cor de ação.",
};

export default function PaginaRetropop() {
	return (
		<div className={`${display.variable} ${corpo.variable}`}>
			<Pagina />
		</div>
	);
}
