import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { type ModeloAcerto } from "@/modules/acerto/calcular";
import { REGRA_PADRAO, type QuemRecebe, type RegraSemContagem } from "@/modules/consignado";
import CadastroRevendedorForm from "./CadastroRevendedorForm";
import RegrasDaLoja, { type RegrasAtuais } from "./RegrasDaLoja";

interface Props {
	readonly params: Promise<{ id: string }>;
}

/**
 * As colunas da migration 029 vêm numa consulta à parte, com erro engolido.
 *
 * Pedi-las junto do cadastro faria a tela inteira falhar num banco sem a
 * migration — e o cadastro de contato e comissão não tem nada a ver com o
 * modelo novo. Sem a 029, o card de regras simplesmente não aparece.
 */
async function carregarRegras(
	supabase: Awaited<ReturnType<typeof createClient>>,
	id: string,
): Promise<RegrasAtuais | null> {
	try {
		const [loja, ultima] = await Promise.all([
			supabase
				.from("revendedor")
				.select(
					"quem_recebe, frequencia_visita_dias, proxima_visita, regra_preco_sem_contagem, modelo_acerto, comissao_fixa, comissao_pct, valor_minimo_padrao",
				)
				.eq("revendedor_id", id)
				.maybeSingle(),
			supabase
				.from("conferencia")
				.select("data")
				.eq("revendedor_id", id)
				.eq("status", "FECHADA")
				.is("deleted_at", null)
				.order("data", { ascending: false })
				.limit(1)
				.maybeSingle(),
		]);
		if (loja.error || !loja.data) return null;

		return {
			revendedorId: id,
			quemRecebe: ((loja.data.quem_recebe as string | null) ?? "EMPRESA") as QuemRecebe,
			comissao: {
				modeloAcerto: (loja.data.modelo_acerto as ModeloAcerto | null) ?? "COMISSAO",
				comissaoFixa: (loja.data.comissao_fixa as number | null) ?? 0,
				comissaoPct: (loja.data.comissao_pct as number | null) ?? 0,
				valorMinimoUnit: (loja.data.valor_minimo_padrao as number | null) ?? null,
			},
			frequenciaDias: (loja.data.frequencia_visita_dias as number | null) ?? null,
			proximaVisita: (loja.data.proxima_visita as string | null) ?? null,
			regraPrecoSemContagem: ((loja.data.regra_preco_sem_contagem as string | null) ??
				REGRA_PADRAO) as RegraSemContagem,
			ultimaVisita: (ultima.data?.data as string | undefined) ?? null,
		};
	} catch {
		return null;
	}
}

export default async function CadastroRevendedorPage({ params }: Props) {
	const { id } = await params;
	const supabase = await createClient();

	const [{ data }, regras] = await Promise.all([
		supabase
			.from("revendedor")
			.select(
				"revendedor_id, nome, telefone, email, endereco, modelo_acerto, comissao_fixa, comissao_pct, valor_minimo_padrao",
			)
			.eq("revendedor_id", id)
			.is("deleted_at", null)
			.single(),
		carregarRegras(supabase, id),
	]);

	if (!data) notFound();

	return (
		<div className="flex flex-col gap-5">
			<CadastroRevendedorForm
				revendedor={{
					revendedor_id: data.revendedor_id as string,
					nome: data.nome as string,
					telefone: (data.telefone as string | null) ?? null,
					email: (data.email as string | null) ?? null,
					endereco: (data.endereco as string | null) ?? null,
					modelo_acerto: data.modelo_acerto as "COMISSAO" | "VALOR_MINIMO",
					comissao_fixa: (data.comissao_fixa as number | null) ?? null,
					comissao_pct: (data.comissao_pct as number | null) ?? null,
					valor_minimo_padrao: (data.valor_minimo_padrao as number | null) ?? null,
				}}
			/>

			{regras && <RegrasDaLoja atuais={regras} />}
		</div>
	);
}
