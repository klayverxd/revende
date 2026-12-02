import { createClient } from "@/lib/supabase/server";
import { carregarOuPedirMigration } from "@/lib/queries/erro";
import { carregarLojasPorVisita } from "@/lib/queries/consignado";
import AgendaDeVisitas from "./AgendaDeVisitas";
import RevendedoresTable, { type RevendedorRow } from "./RevendedoresTable";

/**
 * A lista de lojas.
 *
 * Os números de cada linha vêm do **livro** (`loja_movimento`), não mais de
 * `envio_item`. A soma antiga congelou: a migration 030 converteu os envios
 * em movimentações e, de lá para cá, nenhum envio novo foi lançado — então
 * "enviado" e "vendido" mostravam o retrato da data da conversão com cara de
 * número de hoje.
 *
 * Sem a migration 029 a tela continua abrindo: a agenda some e as colunas do
 * livro ficam em "—", em vez de a lista inteira cair.
 */
export default async function RevendedoresPage() {
	const supabase = await createClient();

	const [{ data: revs }, { data: acertosRaw }, agenda] = await Promise.all([
		supabase
			.from("revendedor")
			.select(
				"revendedor_id, nome, modelo_acerto, ativo, telefone, email, endereco, comissao_fixa, comissao_pct, valor_minimo_padrao"
			)
			.is("deleted_at", null)
			.order("nome"),
		supabase
			.from("acerto")
			.select("revendedor_id, valor_a_receber, valor_liquido, modelo_acerto")
			.eq("status", "PENDENTE")
			.is("deleted_at", null),
		carregarOuPedirMigration(carregarLojasPorVisita),
	]);

	const pendentePorLoja = new Map<string, number>();
	for (const acerto of acertosRaw ?? []) {
		const revId = acerto.revendedor_id as string;
		const val =
			acerto.modelo_acerto === "COMISSAO"
				? ((acerto.valor_liquido as number) ?? 0)
				: ((acerto.valor_a_receber as number) ?? 0);
		pendentePorLoja.set(revId, (pendentePorLoja.get(revId) ?? 0) + val);
	}

	const resumoPorLoja = new Map(
		(agenda.pronto ? agenda.dados : []).map(l => [l.revendedorId, l.resumo])
	);

	const revendedores: RevendedorRow[] = (revs ?? []).map(r => {
		const id = r.revendedor_id as string;
		const resumo = resumoPorLoja.get(id) ?? null;
		return {
			revendedor_id: id,
			nome: r.nome as string,
			modelo_acerto: r.modelo_acerto as "COMISSAO" | "VALOR_MINIMO",
			ativo: r.ativo as boolean,
			na_loja: resumo?.saldo ?? null,
			total_enviado: resumo?.entregue ?? null,
			total_vendido: resumo?.vendido ?? null,
			giro: resumo?.giro ?? null,
			comissao_pendente: pendentePorLoja.get(id) ?? 0,
			telefone: r.telefone as string | null,
			email: r.email as string | null,
			endereco: r.endereco as string | null,
			comissao_fixa: r.comissao_fixa as number | null,
			comissao_pct: r.comissao_pct as number | null,
			valor_minimo_padrao: r.valor_minimo_padrao as number | null,
		};
	});

	return (
		<div className="flex flex-col gap-5">
			{agenda.pronto && <AgendaDeVisitas lojas={agenda.dados} />}
			<RevendedoresTable revendedores={revendedores} />
		</div>
	);
}
