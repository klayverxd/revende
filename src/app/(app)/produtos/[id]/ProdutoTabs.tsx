import { TabsNav } from "@/components/ui";

interface Props {
	readonly modeloId: string;
}

export default function ProdutoTabs({ modeloId }: Props) {
	return (
		<TabsNav
			label="Seções do produto"
			abas={[
				{ label: "Dados gerais", href: `/produtos/${modeloId}`, exata: true },
				{
					label: "Preços por revendedor",
					href: `/produtos/${modeloId}/precos/revendedor`,
				},
			]}
		/>
	);
}
