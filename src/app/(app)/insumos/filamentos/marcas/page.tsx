import { MigrationPendente, PageHeading } from "@/components/ui";
import { carregarOuPedirMigration } from "@/lib/queries/erro";
import { carregarFilamentos } from "@/lib/queries/filamentos";
import {
	ALINHAR_FILAMENTOS,
	CONFERENCIA_FILAMENTOS,
	MIGRATION_FILAMENTOS,
	O_QUE_CRIA,
} from "../constantes";
import MarcasView from "./MarcasView";

export default async function PaginaMarcasView() {
	const carga = await carregarOuPedirMigration(carregarFilamentos);

	if (!carga.pronto) {
		return (
			<MigrationPendente
				arquivo={MIGRATION_FILAMENTOS}
				oQueCria={O_QUE_CRIA}
				detalhe={carga.detalhe}
				conferencia={CONFERENCIA_FILAMENTOS}
				alinhamento={ALINHAR_FILAMENTOS}
			/>
		);
	}

	return (
		<>
			<PageHeading titulo="Marcas" descricao="Quanto cada marca tem na prateleira, e qual delas está prestes a sumir." />
			<MarcasView dados={carga.dados} />
		</>
	);
}
