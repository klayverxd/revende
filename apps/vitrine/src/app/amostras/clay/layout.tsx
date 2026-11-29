import type { Metadata } from "next";
import { Fredoka, Rubik } from "next/font/google";
import "./clay.css";

/**
 * Tipografia da direção de massinha, carregada só nesta rota — nunca no
 * layout global, que é compartilhado com as outras amostras.
 *
 * Fredoka nos títulos: display de traço gordo e terminais totalmente
 * arredondados, a letra mais "moldável" do catálogo OFL. É a personalidade da
 * direção. Rubik no corpo: os cantos dos traços são levemente arredondados —
 * conversa com a massinha —, mas o desenho é de texto corrido, com altura de
 * x alta, que é o que segura o mínimo de 16px no celular.
 *
 * As duas são variáveis, então a página inteira custa dois arquivos.
 */
const titulo = Fredoka({
	subsets: ["latin"],
	variable: "--fonte-titulo",
	display: "swap",
});

const corpo = Rubik({
	subsets: ["latin"],
	variable: "--fonte-corpo",
	display: "swap",
});

export const metadata: Metadata = {
	title: "Soft 3D / Claymorphism — amostra da Vitrine",
	description:
		"Amostra de direção visual: superfícies de massinha com volume, linhas de camada na peça e contraste conferido em WCAG AA.",
};

export default function LayoutClay({ children }: { children: React.ReactNode }) {
	return <div className={`${titulo.variable} ${corpo.variable}`}>{children}</div>;
}
