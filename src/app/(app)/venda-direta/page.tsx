import Link from "next/link";
import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "@/components/ui";
import { buttonClasses } from "@/components/ui/button-classes";
import VendaDiretaTable, { type VendaDiretaRow } from "./VendaDiretaTable";

export default async function VendaDiretaPage() {
	const supabase = await createClient();

	const { data: vendasRaw } = await supabase
		.from("venda_direta")
		.select(
			"venda_id, data_venda, canal, forma_pagamento, valor_total, cliente_nome, venda_direta_item(item_id)"
		)
		.is("deleted_at", null)
		.order("data_venda", { ascending: false });

	const vendas: VendaDiretaRow[] = (vendasRaw ?? []).map(v => {
		const itens = v.venda_direta_item as Array<{ item_id: string }> | null;
		return {
			venda_id: v.venda_id as string,
			data_venda: v.data_venda as string,
			canal: v.canal as
				| "PRESENCIAL"
				| "WHATSAPP"
				| "FEIRA"
				| "EVENTO"
				| "INSTAGRAM"
				| "OUTRO",
			forma_pagamento: v.forma_pagamento as
				| "PIX"
				| "DINHEIRO"
				| "CARTAO"
				| "OUTRO",
			valor_total: (v.valor_total as number) ?? 0,
			total_itens: itens?.length ?? 0,
			cliente_nome: (v.cliente_nome as string | null) ?? null,
		};
	});

	return (
		<div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
			<PageHeading
				titulo="Venda direta"
				descricao="Vendas sem revendedor, com o canal e a forma de pagamento de cada uma."
				acao={
					<Link href="/venda-direta/nova" className={buttonClasses()}>
						<Plus aria-hidden />
						Nova venda
					</Link>
				}
			/>

			<VendaDiretaTable vendas={vendas} />
		</div>
	);
}
