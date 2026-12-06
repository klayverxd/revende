/**
 * O endereço público desta instalação do sistema.
 *
 * Existe por um motivo só: o Next precisa de uma URL absoluta para resolver
 * imagem de prévia, URL canônica e qualquer link que saia da página. Sem ela
 * ele resolve contra o endereço do deploy — e aí o que vai para fora leva
 * `*.vercel.app` em vez do domínio da marca.
 *
 * A ordem de precedência é de propósito:
 *
 *   1. `NEXT_PUBLIC_SITE_URL`, que o usuário define na Vercel quando o
 *      domínio próprio entrar no ar;
 *   2. `VERCEL_PROJECT_PRODUCTION_URL`, que a própria Vercel injeta e sempre
 *      aponta para o domínio de produção do projeto — é o que faz isto
 *      funcionar HOJE, antes de existir domínio nenhum;
 *   3. localhost, para `npm run dev`.
 *
 * Sem o passo 2 este arquivo seria mais uma variável para alguém esquecer de
 * configurar, e o sintoma — prévia errada num link do WhatsApp — não aparece
 * em teste nenhum.
 */
export const SITE_URL = new URL(
	process.env.NEXT_PUBLIC_SITE_URL ??
		(process.env.VERCEL_PROJECT_PRODUCTION_URL
			? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
			: "http://localhost:3000")
);
