import { MigrationPendente, PageHeading } from "@/components/ui";
import { carregarOuPedirMigration } from "@/lib/queries/erro";
import { carregarFilamentos } from "@/lib/queries/filamentos";
import {
	ALINHAR_FILAMENTOS,
	CONFERENCIA_FILAMENTOS,
	MIGRATION_FILAMENTOS,
	O_QUE_CRIA,
} from "../constantes";
import ComprarView from "./ComprarView";

export default async function PaginaComprar() {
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
			<PageHeading
				titulo="Comprar"
				descricao="Uma linha por cor, com o que está na prateleira e o que vem a caminho na mesma conta."
			/>
			<ComprarView dados={carga.dados} />
		</>
	);
}
