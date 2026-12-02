import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import ServiceWorker from "@/components/ServiceWorker";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

export const metadata: Metadata = {
	title: "Imprimimos 3D",
	description: "Gestão de impressão 3D — produção, catálogo, consignado e financeiro",
	manifest: "/manifest.json",
	appleWebApp: {
		capable: true,
		statusBarStyle: "default",
		title: "Imprimimos 3D",
	},
};

export const viewport: Viewport = {
	themeColor: "#1e56d6",
	width: "device-width",
	initialScale: 1,
	viewportFit: "cover",
};

/**
 * Aplica o tema salvo **antes da primeira pintura**.
 *
 * O servidor sempre manda `data-tema="escuro"`, que é o padrão. Quem escolheu
 * o claro veria a tela escura piscar por um quadro se a troca esperasse o
 * React hidratar — daí o script inline, síncrono, no topo do `<body>`.
 * Falha em silêncio: em aba anônima com armazenamento bloqueado, o
 * `localStorage` lança, e aí fica o padrão.
 */
const APLICAR_TEMA = `try{var t=localStorage.getItem("tema");if(t==="claro"||t==="escuro")document.documentElement.dataset.tema=t}catch(e){}`;

export default function RootLayout({
	children,
}: Readonly<{ children: React.ReactNode }>) {
	return (
		<html
			lang="pt-BR"
			data-tema="escuro"
			className={`${geist.variable} h-full antialiased`}
			suppressHydrationWarning
		>
			<body className="min-h-full font-sans" suppressHydrationWarning>
				<script dangerouslySetInnerHTML={{ __html: APLICAR_TEMA }} />
				<ServiceWorker />
				{children}
			</body>
		</html>
	);
}
