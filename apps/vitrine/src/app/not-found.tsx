import type { Metadata } from "next";
import { NaoEncontrada } from "@/componentes/loja/nao-encontrada";
import LayoutLoja from "./(loja)/layout";

/**
 * Qualquer endereço sem rota cai aqui, e este arquivo só ganha o layout RAIZ
 * (o `<html>`), não o da loja: o grupo `(loja)` só envolve as rotas que estão
 * dentro dele. Por isso a casca da loja entra à mão, para o 404 ter o mesmo
 * cabeçalho, rodapé, pele da época e carrinho das outras páginas.
 *
 * NO `npm run dev` esta página aparece SEM ESTILO: o servidor de
 * desenvolvimento do Next não entrega a folha da loja ao 404 geral. No build,
 * que é o que vai ao ar, ela sai completa. Para conferir, use `next build` e
 * `next start` (a configuração `vitrine-build` do `launch.json`).
 */
export const metadata: Metadata = {
	title: "Página não encontrada | Imprimimos 3D",
	robots: { index: false },
};

export default function NaoEncontradaGeral() {
	return (
		<LayoutLoja>
			<NaoEncontrada />
		</LayoutLoja>
	);
}
