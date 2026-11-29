import type { Metadata } from "next";
import { Libre_Franklin, Source_Serif_4 } from "next/font/google";
import "./tradicional.css";

/**
 * Tipografia da direção tradicional, carregada só nesta rota.
 *
 * Source Serif 4 nos títulos: serifa transicional, de eixo vertical e contraste
 * moderado — a letra de catálogo e de contrato, que é exatamente o que a
 * direção precisa dizer. Tem itálico de verdade (não oblíquo sintético), e o
 * itálico aqui tem função: é a voz do ateliê, a frase que a loja grande não
 * escreve.
 *
 * Libre Franklin no corpo: grotesca de vitrine americana, neutra sem ser
 * anônima, com números tabulares que mantêm os preços alinhados na grade. As
 * duas são OFL e variáveis — três arquivos no total (serifa normal, serifa
 * itálica, grotesca), que é o que cabe num 4G.
 */
const titulo = Source_Serif_4({
	subsets: ["latin"],
	style: ["normal", "italic"],
	variable: "--fonte-titulo",
	display: "swap",
});

const corpo = Libre_Franklin({
	subsets: ["latin"],
	variable: "--fonte-corpo",
	display: "swap",
});

export const metadata: Metadata = {
	title: "Tradicional — amostra da Vitrine",
	description:
		"Amostra de direção visual: serifa clássica, grade simétrica, molduras discretas e os selos de prazo e garantia bem visíveis.",
};

export default function LayoutTradicional({ children }: { children: React.ReactNode }) {
	return <div className={`${titulo.variable} ${corpo.variable} tradicional`}>{children}</div>;
}
