import type { Metadata } from "next";
import { Fraunces, Hanken_Grotesk } from "next/font/google";
import "./organica.css";

/**
 * Tipografia da direção orgânica, carregada só nesta rota.
 *
 * Fraunces nos títulos: é a única das candidatas em que a deformação orgânica
 * está dentro da letra, não só em volta dela — o eixo `SOFT` amolece os
 * terminais e o `WONK` troca glifos por versões tortas, que é exatamente o
 * que os blobs fazem ao toque. O eixo `opsz` dá o corte de display, com peso
 * de sobra para a chamada não sumir no feed.
 *
 * Hanken Grotesk no corpo e na interface: grotesca humanista, de ombros
 * macios, desenhada para texto corrido. Ela é mais estreita que a Fraunces,
 * então segura os 16px mínimos no celular e mantém "Pedir no WhatsApp" numa
 * linha só em 360px.
 *
 * As duas são OFL e variáveis: dois arquivos para a página inteira.
 */
const titulo = Fraunces({
	subsets: ["latin"],
	axes: ["SOFT", "WONK", "opsz"],
	variable: "--fonte-titulo",
	display: "swap",
});

const corpo = Hanken_Grotesk({
	subsets: ["latin"],
	variable: "--fonte-corpo",
	display: "swap",
});

export const metadata: Metadata = {
	title: "Formas orgânicas — amostra da Vitrine",
	description:
		"Amostra de direção visual: formas fluidas, cantos muito arredondados e o filamento como linha contínua.",
};

export default function LayoutOrganica({ children }: { children: React.ReactNode }) {
	return <div className={`${titulo.variable} ${corpo.variable} organica`}>{children}</div>;
}
