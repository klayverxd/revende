import type { MetadataRoute } from "next";
import { idsDosProdutos } from "@/dados/catalogo-servidor";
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

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
	const ids = await idsDosProdutos();
	return [
		{ url: urlDoSite("/"), changeFrequency: "weekly", priority: 1 },
		{ url: urlDoSite("/produtos"), changeFrequency: "weekly", priority: 0.9 },
		...ids.map(id => ({
			url: urlDoSite(`/produto/${id}`),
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
