import { notFound } from "next/navigation";
import { carregarOuPedirMigration } from "@/lib/queries/erro";
import { carregarRelatorio } from "@/lib/queries/conferencia-relatorio";
import { MigrationPendente } from "@/components/ui";
import RelatorioView from "./RelatorioView";

interface PageProps {
	readonly params: Promise<{ id: string; conferencia_id: string }>;
}

export default async function RelatorioPage({ params }: PageProps) {
	const { id, conferencia_id } = await params;

	const r = await carregarOuPedirMigration(() => carregarRelatorio(conferencia_id));

	if (!r.pronto) {
		return (
			<MigrationPendente
				arquivo="supabase/migrations/029_consignado_livro.sql"
				oQueCria="o livro de movimentações por loja, as conferências e o preço com data de vigência"
				detalhe={r.detalhe}
				conferencia="supabase/consultas/conferir_consignado.sql"
			/>
		);
	}

	// A conferência pode não existir, ou ser de outra loja: as duas coisas
	// terminam igual, sem contar qual das duas foi.
	if (!r.dados || r.dados.revendedorId !== id) notFound();

	return <RelatorioView relatorio={r.dados} />;
}
