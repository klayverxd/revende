import { MigrationPendente, PageHeading } from "@/components/ui";
import { carregarOuPedirMigration } from "@/lib/queries/erro";
import { carregarConfig, resumoVitrine } from "@/lib/queries/vitrine";
import { MIGRATION_VITRINE } from "../constantes";
import ConfigVitrineView from "./ConfigVitrineView";

export default async function PaginaConfigVitrine() {
	const carga = await carregarOuPedirMigration(() =>
		Promise.all([carregarConfig(), resumoVitrine()]),
	);

	if (!carga.pronto) {
		return (
			<MigrationPendente
				arquivo={MIGRATION_VITRINE}
				oQueCria="traz as categorias, as tags, as seções e as views públicas do site"
				detalhe={carga.detalhe}
			/>
		);
	}

	const [config, resumo] = carga.dados;

	return (
		<>
			<PageHeading
				titulo="Configuração da loja"
				descricao="O endereço da loja, o WhatsApp que recebe os pedidos e o interruptor que põe tudo no ar."
			/>
			<ConfigVitrineView config={config} resumo={resumo} />
		</>
	);
}
