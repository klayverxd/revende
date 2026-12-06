import type { MetadataRoute } from "next";
import { urlDoSite } from "@/dados/site";

/**
 * O que o buscador pode ler.
 *
 * `/amostras` fica de fora: são as oito direções visuais comparadas em
 * 2026-11-28, congeladas como registro da escolha. São oito identidades
 * diferentes com o mesmo catálogo fictício — indexadas, viram oito páginas
 * concorrendo com a loja de verdade pelas mesmas palavras, todas com preço
 * inventado. O cabeçalho `X-Robots-Tag` no `next.config` cobre o caso em que
 * o robô chega por um link em vez de pela raiz.
 */
export default function robots(): MetadataRoute.Robots {
	return {
		rules: {
			userAgent: "*",
			allow: "/",
			disallow: "/amostras",
		},
		sitemap: urlDoSite("/sitemap.xml"),
	};
}
