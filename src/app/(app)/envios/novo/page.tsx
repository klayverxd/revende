import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "@/components/ui";
import { buttonClasses } from "@/components/ui/button-classes";
import { buscarEstoque } from "@/app/(app)/estoque/actions";
import NovoEnvioStepper, {
	type ProdutoDisponivel,
	type RevendedorAtivo,
} from "./NovoEnvioStepper";
import { carregarRascunhoServidor } from "./draftActions";

export default async function NovoEnvioPage() {
	const supabase = await createClient();

	const [{ data: revendedores }, { data: produtos }, estoque, draftServidor] =
		await Promise.all([
			supabase
				.from("revendedor")
				.select("revendedor_id, nome, modelo_acerto")
				.eq("ativo", true)
				.is("deleted_at", null)
				.order("nome"),
			supabase
				.from("modelo")
				.select("modelo_id, codigo, nome, custo_producao")
				.eq("ativo", true)
				.is("deleted_at", null)
				.order("nome"),
			buscarEstoque(),
			carregarRascunhoServidor(),
		]);

	const estoqueMap = new Map<string, number>();
	for (const row of estoque) {
		estoqueMap.set(row.modelo_id, row.disponivel);
	}

	const revendedoresAtivos: RevendedorAtivo[] = (revendedores ?? []).map(r => ({
		revendedor_id: r.revendedor_id as string,
		nome: r.nome as string,
		modelo_acerto: r.modelo_acerto as "COMISSAO" | "VALOR_MINIMO",
	}));

	const produtosDisponiveis: ProdutoDisponivel[] = (produtos ?? []).map(p => ({
		modelo_id: p.modelo_id as string,
		codigo: (p.codigo as string | null) ?? null,
		nome: p.nome as string,
		estoque_disponivel: estoqueMap.get(p.modelo_id as string) ?? 0,
		custo_producao: (p.custo_producao as number | null) ?? null,
	}));

	return (
		<div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
			<PageHeading
				titulo="Novo envio"
				descricao="Fluxo em 3 passos para enviar itens com precificação automática."
				acao={
					<Link href="/envios" className={buttonClasses({ variant: "outline" })}>
						<ArrowLeft aria-hidden />
						Voltar
					</Link>
				}
			/>

			<NovoEnvioStepper
				revendedores={revendedoresAtivos}
				produtos={produtosDisponiveis}
				serverDraft={draftServidor}
			/>
		</div>
	);
}
