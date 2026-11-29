import { PageHeading } from "@/components/ui";
import { carregarConfig, resumoVitrine } from "@/lib/queries/vitrine";
import ConfigVitrineView from "./ConfigVitrineView";

export default async function PaginaConfigVitrine() {
	const [config, resumo] = await Promise.all([carregarConfig(), resumoVitrine()]);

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
