import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import ServiceWorker from "@/components/ServiceWorker";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

export const metadata: Metadata = {
	metadataBase: SITE_URL,
	/*
	 * O sistema inteiro fora da busca.
	 *
	 * Quase tudo está atrás de login, mas a tela de login, o cadastro e
	 * — principalmente — o extrato público do consignatário em `/r/<token>`
	 * respondem sem sessão. O `X-Robots-Tag` do `next.config` diz o mesmo em
	 * cabeçalho, para valer também onde não há HTML; os dois juntos porque
	 * um `noindex` que depende de uma única camada é um `noindex` que uma
	 * refatoração apaga sem ninguém notar.
	 */
	robots: { index: false, follow: false },
	title: "Imprimimos 3D",
	description: "Gestão de impressão 3D — produção, catálogo, consignado e financeiro",
	manifest: "/manifest.json",
	appleWebApp: {
		capable: true,
		statusBarStyle: "default",
		// O nome embaixo do ícone na Tela de Início — sem espaço, para caber
		// inteiro (o mesmo `short_name` do manifesto).
		title: "Imprimimos3D",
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
