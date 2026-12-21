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
/** "Imprimimos 3D | Carinho impresso em 3D", com o mesmo separador das páginas. */
const TITULO = `${MARCA.nome} | ${MARCA.lema}`;

export const metadata: Metadata = {
	metadataBase: SITE_URL,
	title: TITULO,
	description: DESCRICAO,
	/*
	 * Sem `alternates.canonical` aqui, de propósito: o layout vale para todas
	 * as páginas, e um canônico "/" no layout fazia cada ficha de produto
	 * dizer ao Google "eu sou cópia da página inicial". Cada página declara o
	 * seu endereço. O `og:url` saiu pelo mesmo motivo.
	 */
	openGraph: {
		type: "website",
		locale: "pt_BR",
		siteName: MARCA.nome,
		title: TITULO,
		description: DESCRICAO,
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
