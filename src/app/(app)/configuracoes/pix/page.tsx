import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { carregarOuPedirMigration, exigirSemErro } from "@/lib/queries/erro";
import { MigrationPendente, PageHeading } from "@/components/ui";
import { buttonClasses } from "@/components/ui/button-classes";
import PixConfigView, { type PixConfig } from "./PixConfigView";

async function carregar(): Promise<PixConfig | null> {
	const supabase = await createClient();
	const { data, error } = await supabase
		.from("config_pix")
		.select("config_id, chave, nome_beneficiario, cidade")
		.maybeSingle();
	exigirSemErro(error, "Configuração do Pix");
	return data
		? {
				chave: data.chave as string,
				nomeBeneficiario: data.nome_beneficiario as string,
				cidade: data.cidade as string,
			}
		: null;
}

export default async function PixPage() {
	const r = await carregarOuPedirMigration(carregar);

	return (
		<div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
			<PageHeading
				titulo="Pix copia e cola"
				descricao="Os dados que entram no código de pagamento do acerto. Não há intermediador: o código é montado aqui e lido por qualquer app de banco."
				acao={
					<Link href="/configuracoes" className={buttonClasses({ variant: "outline" })}>
						<ArrowLeft aria-hidden />
						Voltar
					</Link>
				}
			/>

			{r.pronto ? (
				<PixConfigView inicial={r.dados} />
			) : (
				<MigrationPendente
					arquivo="supabase/migrations/029_consignado_livro.sql"
					oQueCria="o livro de movimentações por loja, as conferências e os dados do Pix"
					detalhe={r.detalhe}
					conferencia="supabase/consultas/conferir_consignado.sql"
				/>
			)}
		</div>
	);
}
