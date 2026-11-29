import { TabsNav } from "@/components/ui";

interface Props {
	readonly revendedorId: string;
}

export default function RevendedorTabs({ revendedorId }: Props) {
	const base = `/revendedores/${revendedorId}`;

	return (
		<TabsNav
			label="Seções do revendedor"
			abas={[
				{ label: "Geral", href: base, exata: true },
				{ label: "Saldo", href: `${base}/saldo` },
				{ label: "Conferir", href: `${base}/conferir` },
				{ label: "Preços", href: `${base}/precos` },
				{ label: "Histórico", href: `${base}/historico` },
				{ label: "Cadastro", href: `${base}/cadastro` },
			]}
		/>
	);
}
