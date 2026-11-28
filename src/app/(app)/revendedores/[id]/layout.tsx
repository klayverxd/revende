import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { Badge, PageHeading } from "@/components/ui";
import RevendedorTabs from "./RevendedorTabs";

interface Props {
	readonly params: Promise<{ id: string }>;
	readonly children: React.ReactNode;
}

export default async function RevendedorLayout({ params, children }: Props) {
	const { id } = await params;
	const supabase = await createClient();

	const { data: revendedor } = await supabase
		.from("revendedor")
		.select("revendedor_id, nome, modelo_acerto, ativo")
		.eq("revendedor_id", id)
		.is("deleted_at", null)
		.single();

	if (!revendedor) notFound();

	return (
		<div className="mx-auto flex w-full max-w-7xl flex-col gap-5">
			<PageHeading
				titulo={revendedor.nome as string}
				descricao={
					revendedor.modelo_acerto === "VALOR_MINIMO"
						? "Modelo: Valor por produto"
						: "Modelo: Comissão"
				}
				acao={
					<Badge variant={revendedor.ativo ? "success" : "neutral"}>
						{revendedor.ativo ? "Ativo" : "Inativo"}
					</Badge>
				}
			/>

			<RevendedorTabs revendedorId={id} />

			<div>{children}</div>
		</div>
	);
}
