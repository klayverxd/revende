import type { NextConfig } from "next";

/**
 * Cabeçalhos de segurança do SISTEMA.
 *
 * Nenhum deles existia. O que cada um compra:
 *
 *   X-Frame-Options / frame-ancestors — impedem que o sistema seja carregado
 *   dentro de um iframe de outro site. Sem isso, uma página qualquer embute
 *   `app.imprimimos3d.com.br` invisível por cima do próprio conteúdo e colhe
 *   os cliques de quem está logado: a pessoa acha que clicou num banner e
 *   clicou em "excluir". Os dois juntos porque `frame-ancestors` é o moderno
 *   e o `X-Frame-Options` é o que navegador velho entende.
 *
 *   nosniff — o navegador para de adivinhar o tipo do arquivo pelo conteúdo.
 *   É o que impede que uma foto enviada para o bucket seja interpretada como
 *   script ao ser aberta.
 *
 *   Referrer-Policy: no-referrer — nenhum endereço desta aplicação sai no
 *   cabeçalho `Referer` ao clicar num link externo. **É por causa do extrato
 *   do consignatário**: o token vive no caminho da URL (`/r/<uuid>`), e um
 *   clique num link de fora dessa página entregaria o token ao site de
 *   destino. O padrão dos navegadores já corta o caminho, mas aqui o que
 *   está em jogo é um endereço que dá acesso sem senha — e nada neste
 *   sistema precisa de `Referer` para funcionar.
 *
 *   Permissions-Policy — desliga câmera, microfone e localização para a
 *   página e para tudo que ela embutir. O sistema não usa nenhum dos três.
 */
const SEGURANCA = [
	{ key: "X-Frame-Options", value: "DENY" },
	{ key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
	{ key: "X-Content-Type-Options", value: "nosniff" },
	{ key: "Referrer-Policy", value: "no-referrer" },
	{
		key: "Permissions-Policy",
		value: "camera=(), microphone=(), geolocation=()",
	},
	/*
	 * O sistema inteiro fora do índice de busca.
	 *
	 * Quase tudo aqui está atrás de login, então o conteúdo não vazaria — mas
	 * `/r/<token>` NÃO está: é página pública, sem sessão, com o extrato
	 * financeiro de uma loja. Basta o link cair num grupo público, num
	 * encurtador ou numa extensão de navegador que manda a URL visitada para
	 * um servidor, e o extrato entra no índice. O cabeçalho vale para toda
	 * resposta, inclusive as que o Next não renderiza como HTML — é por isso
	 * que ele existe além da `metadata` da página.
	 */
	{ key: "X-Robots-Tag", value: "noindex, nofollow" },
];

const nextConfig: NextConfig = {
	images: {
		remotePatterns: [
			{
				protocol: "https",
				hostname: "*.supabase.co",
				pathname: "/storage/v1/object/public/**",
			},
		],
	},
	async headers() {
		return [{ source: "/:path*", headers: SEGURANCA }];
	},
};

export default nextConfig;
