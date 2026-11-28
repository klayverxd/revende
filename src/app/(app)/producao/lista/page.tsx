import Link from "next/link";
import { Columns3 } from "lucide-react";
import { buscarPedidos, buscarDashboardPedidos } from "@/app/(app)/pedidos/actions";
import PedidosList from "@/app/(app)/pedidos/PedidosList";
import PedidosDashboard from "@/app/(app)/pedidos/PedidosDashboard";
import { PageHeading } from "@/components/ui";
import { buttonClasses } from "@/components/ui/button-classes";

export const metadata = { title: "Produção · lista" };

/**
 * Visão de tabela da esteira, para quando é preciso filtrar, ordenar ou ver
 * muitos pedidos de uma vez — o kanban é bom para trabalhar, a tabela é boa
 * para conferir.
 */
export default async function ProducaoListaPage() {
	const [pedidos, dashboard] = await Promise.all([
		buscarPedidos(),
		buscarDashboardPedidos(),
	]);

	return (
		<div className="flex flex-col gap-6">
			<PageHeading
				titulo="Pedidos em lista"
				descricao="Todos os pedidos, com filtro e ordenação."
				acao={
					<Link href="/producao" className={buttonClasses({ variant: "outline" })}>
						<Columns3 aria-hidden />
						Ver esteira
					</Link>
				}
			/>

			<PedidosDashboard dashboard={dashboard} />
			<PedidosList pedidos={pedidos} />
		</div>
	);
}
