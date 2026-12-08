import type { Metadata } from "next";
import { NaoEncontrada } from "@/componentes/loja/nao-encontrada";

/** O `notFound()` de dentro da loja: uma peça que não existe ou saiu do site. */
export const metadata: Metadata = {
	title: "Página não encontrada | Imprimimos 3D",
	robots: { index: false },
};

export default function NaoEncontradaNaLoja() {
	return <NaoEncontrada />;
}
