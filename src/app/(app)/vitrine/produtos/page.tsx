import { PageHeading } from "@/components/ui";
import { listarCategorias, listarProdutosVitrine, listarTags } from "@/lib/queries/vitrine";
import ProdutosVitrineView from "./ProdutosVitrineView";

export default async function PaginaProdutosVitrine() {
	const [produtos, categorias, tags] = await Promise.all([
		listarProdutosVitrine(),
		listarCategorias(),
		listarTags(),
	]);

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
