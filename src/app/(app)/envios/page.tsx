import Link from "next/link";
import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import EnviosTable, { type EnvioRow } from "./EnviosTable";
import { PageHeading } from "@/components/ui";
import { buttonClasses } from "@/components/ui/button-classes";

interface SearchParams {
	revendedor?: string;
}

export default async function EnviosPage({
	searchParams,
}: {
	readonly searchParams: Promise<SearchParams>;
}) {
	const supabase = await createClient();
	const sp = await searchParams;
	const revendedorId = sp.revendedor;

	let query = supabase
		.from("envio")
		.select(
			"envio_id, revendedor_id, data_envio, status, revendedor:revendedor_id(nome), envio_item(envio_item_id, qtd_enviada, qtd_vendida, qtd_devolvida)"
		)
		.is("deleted_at", null)
		.order("data_envio", { ascending: false });

	if (revendedorId) {
		query = query.eq("revendedor_id", revendedorId);
	}

	const { data: enviosRaw } = await query;

	const envios: EnvioRow[] = (enviosRaw ?? []).map(e => {
		const rev = e.revendedor as unknown as { nome: string } | null;
		const itens = e.envio_item as Array<{
			envio_item_id: string;
			qtd_enviada: number | null;
			qtd_vendida: number | null;
			qtd_devolvida: number | null;
		}> | null;
		const totalRestante = itens?.reduce(
			(acc, i) => acc + Math.max(0, (i.qtd_enviada ?? 0) - (i.qtd_vendida ?? 0) - (i.qtd_devolvida ?? 0)),
			0
		) ?? 0;
		return {
			envio_id: e.envio_id as string,
			revendedor_id: e.revendedor_id as string,
			revendedor_nome: rev?.nome ?? "Revendedor",
			data_envio: e.data_envio as string,
			status: e.status as "ABERTO" | "CONFERIDO" | "ENCERRADO",
			total_itens: itens?.length ?? 0,
			total_unidades: itens?.reduce((acc, i) => acc + (i.qtd_enviada ?? 0), 0) ?? 0,
			total_restante: totalRestante,
		};
	});

	return (
		<div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
			<PageHeading
				titulo="Envios"
				descricao={
					revendedorId
						? "Envios filtrados por revendedor."
						: "Controle de envios para revendedores e acompanhamento de status."
				}
				acao={
					<div className="flex items-center gap-2">
						{revendedorId && (
							<Link href="/envios" className={buttonClasses({ variant: "outline" })}>
								Ver todos
							</Link>
						)}
						<Link href="/envios/novo" className={buttonClasses()}>
							<Plus aria-hidden />
							Novo envio
						</Link>
					</div>
				}
			/>
			<EnviosTable envios={envios} />
		</div>
	);
}
