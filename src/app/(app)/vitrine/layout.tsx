import { TabsNav } from "@/components/ui";

/**
 * A área de montagem do site de vendas.
 *
 * Quatro telas, e a ordem é a de quem está montando pela primeira vez:
 * primeiro escolhe-se o que vai ao ar (Produtos), depois como se acha
 * (Categorias e tags), depois como a home é contada (Seções) — e por fim o
 * endereço e o WhatsApp (Configuração).
 *
 * As abas vêm primeiro na página porque a Seções é a home: é a tela que o
 * usuário vai abrir todo mês para trocar a capa da época.
 */
export default function LayoutVitrine({ children }: { children: React.ReactNode }) {
	return (
		<div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
			<TabsNav
				label="Seções do site de vendas"
				abas={[
					{ href: "/vitrine", label: "Seções da home", exata: true },
					{ href: "/vitrine/produtos", label: "Produtos no site" },
					{ href: "/vitrine/categorias", label: "Categorias e tags" },
					{ href: "/vitrine/config", label: "Configuração" },
				]}
			/>
			{children}
		</div>
	);
}
