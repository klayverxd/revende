import { PageHeading } from "@/components/ui";
import { listarCategorias, listarTags } from "@/lib/queries/vitrine";
import CategoriasView from "./CategoriasView";

export default async function PaginaCategorias() {
	const [categorias, tags] = await Promise.all([listarCategorias(), listarTags()]);

	return (
		<>
			<PageHeading
				titulo="Categorias e tags"
				descricao="Categoria é o que a peça é — uma por produto, e vira menu. Tag é para que serve e de que fala — várias por produto, e viram filtro."
			/>
			<CategoriasView categorias={categorias} tags={tags} />
		</>
	);
}
