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

const nextConfig: NextConfig = {
	// A Vitrine lê do Supabase só views públicas, com a chave anônima
	// (`src/dados/supabase-publico.ts`). As amostras usam dados locais.
	transpilePackages: ["@imprimimos/tokens"],
	images: {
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
