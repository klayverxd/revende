import type { MetadataRoute } from "next";
import { produtos } from "@/dados/loja";
import { urlDoSite } from "@/dados/site";
import { REVENDA_ABERTA } from "@/dados/revenda";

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
const INSTITUCIONAIS = [
	"/como-funciona",
	// Fechada, a página de revenda é "em breve" e leva `noindex`: no mapa ela
	// seria um convite para o buscador ler o que ele está proibido de guardar.
	...(REVENDA_ABERTA ? ["/revendedores"] : []),
	"/contato",
];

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
