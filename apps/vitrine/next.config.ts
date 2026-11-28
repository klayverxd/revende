import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	// A Vitrine não fala com o Supabase por enquanto: as amostras usam dados
	// fictícios locais. Quando a loja for real, ela lê só uma view pública.
	transpilePackages: ["@imprimimos/tokens"],
};

export default nextConfig;
