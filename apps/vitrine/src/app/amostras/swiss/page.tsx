import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { MARCA } from "@imprimimos/tokens";
import { AmostraSwiss } from "@/componentes/swiss/amostra";
import "./swiss.css";

/**
 * Schibsted Grotesk (OFL), variável de 400 a 900.
 *
 * Grotesca neutra de notícia: desenho sóbrio, altura de x generosa, números
 * firmes. É a família que o estilo internacional pede sem cair em Helvetica
 * falsificada — e não é Inter, Roboto nem Poppins.
 *
 * Uma família só, um arquivo só: a direção faz hierarquia com tamanho e peso,
 * então nada aqui precisa de uma segunda fonte. No 4G isso se sente.
 */
const schibsted = Schibsted_Grotesk({
	subsets: ["latin"],
	display: "swap",
	variable: "--fonte-swiss",
	fallback: ["Helvetica Neue", "Helvetica", "Arial", "system-ui", "sans-serif"],
});

export const metadata: Metadata = {
	title: `Amostra: Swiss Modernism — ${MARCA.nome}`,
	description:
		"Direção visual G para a Vitrine: grade visível, tipografia grotesca, hierarquia por tamanho e peso, e a cor usada só como sinal.",
};

export default function PaginaSwiss() {
	return (
		<div className={schibsted.variable}>
			<AmostraSwiss />
		</div>
	);
}
