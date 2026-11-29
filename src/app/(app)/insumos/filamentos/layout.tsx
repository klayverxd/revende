import { TabsNav } from "@/components/ui";

/**
 * Insumos → Filamentos.
 *
 * Cinco telas, na ordem do ciclo de um rolo: o que está na prateleira, o que
 * está vindo, o que já acabou, quem fornece e os limites que pintam tudo.
 *
 * As abas PLA, Silk e PETG da planilha não viraram telas: são cópias do mesmo
 * estoque separadas por tipo, e aqui isso é um chip de filtro.
 */
export default function LayoutFilamentos({ children }: { children: React.ReactNode }) {
	return (
		<div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
			<TabsNav
				label="Seções do controle de filamentos"
				abas={[
					{ href: "/insumos/filamentos", label: "Estoque", exata: true },
					{ href: "/insumos/filamentos/compras", label: "Compras" },
					{ href: "/insumos/filamentos/historico", label: "Histórico" },
					{ href: "/insumos/filamentos/marcas", label: "Marcas" },
					{ href: "/insumos/filamentos/config", label: "Cores e limites" },
				]}
			/>
			{children}
		</div>
	);
}
