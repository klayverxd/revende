import type { NextConfig } from "next";

/**
 * Cabeçalhos de segurança da VITRINE.
 *
 * Quase os mesmos do sistema, com duas diferenças que vêm de ela ser pública:
 *
 *   Referrer-Policy é `strict-origin-when-cross-origin`, e não `no-referrer`.
 *   Aqui não existe token na URL, e cortar o referenciador inteiro apagaria
 *   a informação de que uma visita veio do Instagram ou do WhatsApp — que é
 *   justamente o que vale a pena saber de onde vem a venda. Esta política
 *   manda só a origem para fora do site, nunca o caminho.
 *
 *   Não existe `X-Robots-Tag` geral: a loja PRECISA ser indexada. O único
 *   bloqueio é `/amostras`, as oito direções visuais congeladas — oito
 *   páginas com o mesmo catálogo fictício e preço inventado, competindo com
 *   a loja de verdade. O `robots.ts` pede para não rastrear; o cabeçalho
 *   garante que, chegando por um link, também não indexa.
 */
const SEGURANCA = [
	{ key: "X-Frame-Options", value: "DENY" },
	{ key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
	{ key: "X-Content-Type-Options", value: "nosniff" },
	{ key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
	{
		key: "Permissions-Policy",
		value: "camera=(), microphone=(), geolocation=()",
	},
	// Uma aba aberta daqui (o WhatsApp, o Instagram) não ganha acesso a esta
	// janela, nem esta àquela. Nada no site usa `window.open` nem
	// `window.opener`, então não há o que quebrar.
	{ key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

type Padrao = NonNullable<NonNullable<NextConfig["images"]>["remotePatterns"]>[number];

function fotosDoBancoLocal(): Padrao[] {
	const endereco = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
	try {
		const u = new URL(endereco);
		if (u.hostname !== "127.0.0.1" && u.hostname !== "localhost") return [];
		return [
			{
				protocol: "http",
				hostname: u.hostname,
				port: u.port,
				pathname: "/storage/v1/object/public/produto-fotos/**",
			},
		];
	} catch {
		return [];
	}
}

/**
 * O endereço da marca, pela mesma regra de `src/dados/site.ts` (o
 * next.config não enxerga o alias `@/`, por isso a regra está repetida).
 */
function enderecoDaMarca(): URL | null {
	const bruto =
		process.env.NEXT_PUBLIC_SITE_URL ??
		(process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");
	try {
		return new URL(bruto);
	} catch {
		return null;
	}
}

/**
 * O site publicado responde em dois endereços: o da marca e o
 * `*.vercel.app` que a Vercel dá a todo projeto. Para o Google, são dois
 * sites com o mesmo conteúdo, e os links de um não contam para o outro. Em
 * produção, o `vercel.app` leva ao domínio com redirecionamento permanente.
 *
 * Fora disso: a pré-visualização de branch (`VERCEL_ENV` não é production)
 * e o `/api`, onde o sistema avisa o site de que algo mudou. Redirecionado
 * para outro domínio, o `fetch` largaria o cabeçalho de autorização no
 * caminho, e o aviso chegaria sem senha.
 */
function redirecionaVercel() {
	const marca = enderecoDaMarca();
	if (process.env.VERCEL_ENV !== "production" || !marca || marca.hostname.endsWith(".vercel.app")) return [];
	return [
		{
			source: "/:caminho((?!api/).*)",
			has: [{ type: "host" as const, value: ".*\\.vercel\\.app" }],
			destination: `${marca.origin}/:caminho`,
			permanent: true,
		},
	];
}

const nextConfig: NextConfig = {
	// A Vitrine lê do Supabase só views públicas, com a chave anônima
	// (`src/dados/supabase-publico.ts`). As amostras usam dados locais.
	transpilePackages: ["@imprimimos/tokens"],
	experimental: {
		/*
		 * O CSS vai DENTRO do HTML, em vez de três arquivos à parte.
		 *
		 * O PageSpeed de 2026-12-21 mostrou o celular esperando os três
		 * (Tailwind, a folha da loja e as fontes, 25 KiB comprimidos) antes de
		 * pintar qualquer coisa: 150 ms de tela branca a mais no 4G, e o
		 * cabeçalho, que é o maior elemento da primeira tela, demorando quase
		 * 900 ms para aparecer. Quem chega do Instagram está vendo o site pela
		 * primeira vez e não tem nenhum desses arquivos guardado, então a ida e
		 * volta a mais acontecia justamente com a visita que mais importa.
		 *
		 * O custo é o CSS não ficar guardado entre uma página e outra. Ele é
		 * pequeno, e a navegação depois da primeira página é feita pelo próprio
		 * Next, sem baixar o HTML inteiro de novo.
		 */
		inlineCss: true,
	},
	images: {
		/*
		 * Os tamanhos do Next, com um degrau a mais: 512.
		 *
		 * Entre 384 e 640 não havia nada, e é justamente onde caem as fotos
		 * que mais aparecem no celular. A do herói (250px na tela) pede 437
		 * pixels num aparelho de densidade 1,75 e 500 num de densidade 2, e o
		 * navegador, sem opção no meio, baixava a de 640. O PageSpeed de
		 * 2026-12-21 contou 17 KiB a mais só nela.
		 */
		imageSizes: [16, 32, 48, 64, 96, 128, 256, 384, 512],
		/*
		 * As fotos do catálogo do banco moram no bucket PÚBLICO `produto-fotos`
		 * (migration 009), e o `next/image` só otimiza endereço de fora que
		 * estiver listado aqui. O caminho fecha no bucket: nenhum outro
		 * arquivo do Storage passa pelo otimizador da Vitrine.
		 */
		remotePatterns: [
			{
				protocol: "https",
				hostname: "*.supabase.co",
				pathname: "/storage/v1/object/public/produto-fotos/**",
			},
			// O Supabase LOCAL (docs/ambiente-local.md), só quando o site está
			// apontado para ele — em produção a variável é https e isto some.
			...fotosDoBancoLocal(),
		],
	},
	async redirects() {
		return redirecionaVercel();
	},
	async headers() {
		return [
			{ source: "/:path*", headers: SEGURANCA },
			{
				source: "/amostras/:path*",
				headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
			},
		];
	},
};

export default nextConfig;
