import { MigrationPendente, PageHeading } from "@/components/ui";
import { carregarOuPedirMigration } from "@/lib/queries/erro";
import { carregarFilamentos } from "@/lib/queries/filamentos";
import { MIGRATION_FILAMENTOS, O_QUE_CRIA } from "./constantes";
import EstoqueView from "./EstoqueView";

export default async function PaginaFilamentos() {
	const carga = await carregarOuPedirMigration(carregarFilamentos);

	if (!carga.pronto) {
		return (
			<MigrationPendente
				arquivo={MIGRATION_FILAMENTOS}
				oQueCria={O_QUE_CRIA}
				detalhe={carga.detalhe}
			/>
		);
	}

	return (
		<>
			<PageHeading
				titulo="Filamentos"
				descricao="Cada rolo por número, com as gramas que sobraram. Substitui a planilha."
			/>
			<EstoqueView dados={carga.dados} />
		</>
	);
}
