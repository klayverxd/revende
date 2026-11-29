import type { Metadata, Viewport } from "next";
import { MARCA, AZUL } from "@imprimimos/tokens";
import "./globals.css";

export const metadata: Metadata = {
	title: `${MARCA.nome} — ${MARCA.lema.toLowerCase()}`,
	description:
		"Chaveiros, lembrancinhas, carimbos, cortadores e miniaturas feitos à mão, um a um, em impressão 3D.",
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
