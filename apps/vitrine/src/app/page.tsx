import { redirect } from "next/navigation";

/**
 * A Vitrine ainda não tem home: a direção visual não foi escolhida.
 * Enquanto isso, a raiz leva ao índice das amostras.
 */
export default function Raiz() {
	redirect("/amostras");
}
