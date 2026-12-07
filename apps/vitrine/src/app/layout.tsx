import type { Metadata, Viewport } from "next";
import { MARCA, AZUL } from "@imprimimos/tokens";
import { SITE_URL } from "@/dados/site";
import "./globals.css";

const DESCRICAO =
	"Chaveiros, lembrancinhas, letreiros e luminárias impressos em 3D, com o nome e a cor que você escolher. Enviamos para todo o Brasil.";

/**
 * O cartão que aparece quando alguém cola um link da loja.
 *
 * É a parte do site que mais gente vê e que ninguém testa: um link no
 * WhatsApp, no Instagram ou num grupo vira um cartão com título, descrição e
 * endereço. Sem `metadataBase`, o Next resolve isso contra o endereço do
 * deploy, e o cartão sai assinado por `vitrine-ten-mu.vercel.app` — a peça é
 * bonita e o remetente parece um rascunho.
 *
 * A descrição aqui é diferente da que existia: aquela dizia "feitos à mão",
 * que não é verdade — é impresso —, e gastava as primeiras palavras em tipos
 * de peça em vez de dizer o que o cliente procura (nome, cor, entrega).
 */
/**
 * "Imprimimos 3D — carinho impresso em 3D". Só a primeira letra do lema cai:
 * `toLowerCase()` no lema inteiro escrevia "em 3d" no título do cartão.
 */
const TITULO = `${MARCA.nome} — ${MARCA.lema.charAt(0).toLowerCase()}${MARCA.lema.slice(1)}`;

export const metadata: Metadata = {
	metadataBase: SITE_URL,
	title: TITULO,
	description: DESCRICAO,
	alternates: { canonical: "/" },
	openGraph: {
		type: "website",
		locale: "pt_BR",
		siteName: MARCA.nome,
		title: TITULO,
		description: DESCRICAO,
		url: "/",
	},
};

export const viewport: Viewport = {
	themeColor: AZUL.primary,
	width: "device-width",
	initialScale: 1,
	viewportFit: "cover",
};

export default function RootLayout({
	children,
}: Readonly<{ children: React.ReactNode }>) {
	return (
		<html lang="pt-BR" className="h-full">
			<body className="min-h-full antialiased">{children}</body>
		</html>
	);
}
