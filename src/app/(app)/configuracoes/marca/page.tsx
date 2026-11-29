import { PageHeading } from "@/components/ui";
import { carregarIdentidade } from "@/lib/queries/marca";
import MarcaView from "./MarcaView";

export default async function PaginaMarca() {
	const { textos, logos, configurada } = await carregarIdentidade();

	return (
		<div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
			<PageHeading
				titulo="Identidade da marca"
				descricao="As logos e os textos que o sistema e o site de vendas usam. Suba uma vez, vale nos dois."
			/>

			{!configurada && (
				<p className="rounded-card border border-hairline bg-paper p-4 text-sm text-ink shadow-card">
					Esta tela precisa da migration{" "}
					<strong className="font-medium">027_identidade.sql</strong>. Até aplicá-la, o
					sistema usa o nome e o lema padrão e o envio de arquivos não grava.
				</p>
			)}

			<MarcaView logos={logos} textos={textos} />
		</div>
	);
}
