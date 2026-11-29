import { MigrationPendente, PageHeading } from "@/components/ui";
import { carregarOuPedirMigration } from "@/lib/queries/erro";
import { listarCategorias, listarProdutosVitrine, listarTags } from "@/lib/queries/vitrine";
import { MIGRATION_VITRINE } from "../constantes";
import ProdutosVitrineView from "./ProdutosVitrineView";

export default async function PaginaProdutosVitrine() {
	const carga = await carregarOuPedirMigration(() =>
		Promise.all([listarProdutosVitrine(), listarCategorias(), listarTags()]),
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

	const [produtos, categorias, tags] = carga.dados;

	return (
		<>
			<PageHeading
				titulo="Produtos no site"
				descricao="Quem aparece, em que categoria, com que prazo e com que texto. O que não estiver marcado aqui não existe para o cliente."
			/>
			<ProdutosVitrineView produtos={produtos} categorias={categorias} tags={tags} />
		</>
	);
}
