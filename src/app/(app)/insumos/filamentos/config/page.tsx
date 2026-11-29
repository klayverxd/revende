import { MigrationPendente, PageHeading } from "@/components/ui";
import { carregarOuPedirMigration } from "@/lib/queries/erro";
import { carregarFilamentos } from "@/lib/queries/filamentos";
import {
	ALINHAR_FILAMENTOS,
	CONFERENCIA_FILAMENTOS,
	MIGRATION_FILAMENTOS,
	O_QUE_CRIA,
} from "../constantes";
import ConfigView from "./ConfigView";

export default async function PaginaConfigView() {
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
			<PageHeading titulo="Cores e limites" descricao="Os limites que pintam a prateleira e o cadastro de grupos de cor e tons." />
			<ConfigView dados={carga.dados} />
		</>
	);
}
