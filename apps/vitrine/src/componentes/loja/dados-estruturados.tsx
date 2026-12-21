import { paraScript } from "@/dados/seo";

/**
 * Os dados estruturados de uma página, para o Google (ver `@/dados/seo`).
 * O `paraScript` é o que torna seguro o `dangerouslySetInnerHTML`.
 */
export function DadosEstruturados({ dados }: { dados: unknown }) {
	return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: paraScript(dados) }} />;
}
