import type { MetadataRoute } from "next";
import { produtos } from "@/dados/loja";
import { urlDoSite } from "@/dados/site";

/**
 * O mapa do site.
 *
 * A ficha de produto é a página que vende, e é também a mais difícil de o
 * buscador achar sozinho: ela só existe atrás de um filtro no catálogo, que
 * é client-side. Sem mapa, o Google indexaria a home e as quatro páginas
 * institucionais, e as dezenas de peças ficariam invisíveis.
 *
 * As prioridades são relativas entre si, não uma nota: a home manda, o
 * catálogo vem logo atrás, e as fichas acima das páginas institucionais —
 * porque é nelas que alguém cai buscando "chaveiro personalizado 3D".
 */
const INSTITUCIONAIS = ["/como-funciona", "/revendedores", "/contato"];

export default function sitemap(): MetadataRoute.Sitemap {
	return [
		{ url: urlDoSite("/"), changeFrequency: "weekly", priority: 1 },
		{ url: urlDoSite("/produtos"), changeFrequency: "weekly", priority: 0.9 },
		...produtos.map(p => ({
			url: urlDoSite(`/produto/${p.id}`),
			changeFrequency: "monthly" as const,
			priority: 0.7,
		})),
		...INSTITUCIONAIS.map(c => ({
			url: urlDoSite(c),
			changeFrequency: "monthly" as const,
			priority: 0.5,
		})),
	];
}
