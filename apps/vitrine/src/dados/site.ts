/**
 * O endereço público da loja.
 *
 * Aqui ele pesa mais que no sistema: cada link da Vitrine colado no WhatsApp
 * ou no Instagram vira um cartão com título, descrição e imagem, e quem monta
 * esse cartão é o `metadataBase`. Sem ele o cartão mostra o endereço do
 * deploy — alguém recebe uma peça bonita assinada por `vitrine-ten-mu`.
 *
 *   1. `NEXT_PUBLIC_SITE_URL` — define na Vercel quando o domínio entrar;
 *   2. `VERCEL_PROJECT_PRODUCTION_URL` — injetada pela Vercel, já funciona;
 *   3. localhost:3001 para o desenvolvimento.
 */
export const SITE_URL = new URL(
	process.env.NEXT_PUBLIC_SITE_URL ??
		(process.env.VERCEL_PROJECT_PRODUCTION_URL
			? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
			: "http://localhost:3001")
);

/** Caminho absoluto a partir da raiz do site. */
export function urlDoSite(caminho: string): string {
	return new URL(caminho, SITE_URL).toString();
}
