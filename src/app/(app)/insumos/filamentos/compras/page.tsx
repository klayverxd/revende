import { MigrationPendente, PageHeading } from "@/components/ui";
import { carregarOuPedirMigration } from "@/lib/queries/erro";
import { carregarFilamentos } from "@/lib/queries/filamentos";
import {
	ALINHAR_FILAMENTOS,
	CONFERENCIA_FILAMENTOS,
	MIGRATION_FILAMENTOS,
	O_QUE_CRIA,
} from "../constantes";
import ComprasView from "./ComprasView";

export default async function PaginaComprasView() {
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
			<PageHeading titulo="Compras" descricao="O que foi comprado e ainda não chegou. Quando chegar, vira rolo no estoque com o próprio Nº." />
			<ComprasView dados={carga.dados} />
		</>
	);
}
