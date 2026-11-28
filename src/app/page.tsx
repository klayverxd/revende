import { redirect } from "next/navigation";

/**
 * A raiz abre a tela do dia, que é o primeiro item do menu.
 *
 * Antes abria `/dashboard`, que é um resumo do mês — útil, mas não é o que se
 * quer ver ao chegar, e ficava fora do menu, então quem saísse dela não
 * conseguia voltar.
 */
export default function RootPage() {
	redirect("/hoje");
}
