import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import { MARCA } from "@imprimimos/tokens";
import { AmostraBrutalista } from "@/componentes/brutalista/amostra";
import "./brutalista.css";

/**
 * Archivo (OFL), variável de 100 a 900.
 *
 * Uma família só: o 900 dá o peso de display que a direção pede e os pesos de
 * 500 a 700 seguram o corpo. Um arquivo de fonte em vez de dois é a diferença
 * que se sente no 4G, que é como a maioria chega aqui.
 */
const archivo = Archivo({
	subsets: ["latin"],
	display: "swap",
	variable: "--fonte-brutal",
	fallback: ["Arial Black", "Arial", "system-ui", "sans-serif"],
});

export const metadata: Metadata = {
	title: `Amostra: neo-brutalismo divertido — ${MARCA.nome}`,
	description:
		"Direção visual A para a Vitrine: bordas pretas, sombras sólidas que afundam ao toque, cores chapadas e tipografia pesada.",
};

export default function PaginaBrutalista() {
	return (
		<div className={archivo.variable}>
			<AmostraBrutalista />
		</div>
	);
}
