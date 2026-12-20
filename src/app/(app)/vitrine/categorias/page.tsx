import { MigrationPendente, PageHeading } from "@/components/ui";
import { carregarOuPedirMigration } from "@/lib/queries/erro";
import { carregarCapasDosNichos, listarCategorias, listarTags } from "@/lib/queries/vitrine";
import { MIGRATION_VITRINE } from "../constantes";
import CategoriasView from "./CategoriasView";

export default async function PaginaCategorias() {
	const carga = await carregarOuPedirMigration(() =>
		Promise.all([listarCategorias(), listarTags()]),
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

	const [categorias, tags] = carga.dados;
	// À parte e sem derrubar a tela: sem a 041, só não aparece a escolha da foto.
	const capas = await carregarCapasDosNichos();

	return (
		<>
			<PageHeading
				titulo="Categorias e tags"
				descricao="Categoria é o que a peça é — uma por produto, e vira menu. Tag é para que serve e de que fala — várias por produto, e viram filtro."
			/>
			<CategoriasView categorias={categorias} tags={tags} capas={capas} />
		</>
	);
}
