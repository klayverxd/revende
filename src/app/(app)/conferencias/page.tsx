import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "@/components/ui";
import ConferenciasView, {
	type AcertoPendenteCard,
	type AcertoHistoricoRow,
} from "./ConferenciasView";

/**
 * Os acertos do consignado — pendentes e recebidos.
 *
 * A aba "Conferir" saiu em 2026-12-02 junto com a consulta de envios em
 * aberto que a alimentava: depois da conversão da migration 030 aqueles
 * envios estão todos convertidos em movimentações, e o `qtd_vendida`
 * congelado fazia a tela anunciar conferências que já tinham acontecido.
 * Conferir virou ação da loja (`/revendedores/[id]/conferir`).
 *
 * `acerto` é a mesma tabela nos dois modelos, então esta tela continua
 * valendo — só mudou de onde o acerto nasce (`conferencia_id` em vez de
 * `envio_id`).
 */
export default async function ConferenciasPage() {
	const supabase = await createClient();

	const [{ data: pendentesRaw }, { data: historicoRaw }] = await Promise.all([
		supabase
			.from("acerto")
			.select(
				"acerto_id, revendedor_id, envio_id, conferencia_id, modelo_acerto, valor_a_receber, valor_liquido, comissao_calculada, created_at, revendedor:revendedor_id(nome)"
			)
			.eq("status", "PENDENTE")
			.is("deleted_at", null)
			.order("created_at", { ascending: true }),
		supabase
			.from("acerto")
			.select(
				"acerto_id, envio_id, data_recebimento, modelo_acerto, valor_repassado, valor_a_receber, valor_liquido, observacao, revendedor:revendedor_id(nome)"
			)
			.eq("status", "RECEBIDO")
			.is("deleted_at", null)
			.order("data_recebimento", { ascending: false }),
	]);

	const pendentesMap = new Map<string, AcertoPendenteCard>();
	for (const a of pendentesRaw ?? []) {
		const revNome =
			(a.revendedor as unknown as { nome: string } | null)?.nome ?? "Revendedor";
		const key = a.revendedor_id as string;
		const valorCalculado =
			(a.modelo_acerto as string) === "COMISSAO"
				? ((a.valor_liquido as number | null) ?? 0)
				: ((a.valor_a_receber as number | null) ?? 0);

		if (!pendentesMap.has(key)) {
			pendentesMap.set(key, {
				revendedor_id: a.revendedor_id as string,
				revendedor_nome: revNome,
				modelo_acerto: a.modelo_acerto as "COMISSAO" | "VALOR_MINIMO",
				total_pendente: 0,
				mais_antigo: a.created_at as string,
				acertos: [],
			});
		}
		const card = pendentesMap.get(key)!;
		card.total_pendente += valorCalculado;
		if (
			new Date(a.created_at as string).getTime() <
			new Date(card.mais_antigo).getTime()
		) {
			card.mais_antigo = a.created_at as string;
		}
		card.acertos.push({
			acerto_id: a.acerto_id as string,
			envio_id: (a.envio_id as string | null) ?? null,
			conferencia_id: (a.conferencia_id as string | null) ?? null,
			valor_calculado: valorCalculado,
			valor_a_receber: (a.valor_a_receber as number | null) ?? null,
			valor_liquido: (a.valor_liquido as number | null) ?? null,
			comissao_calculada: (a.comissao_calculada as number | null) ?? null,
			created_at: a.created_at as string,
		});
	}

	const pendentes: AcertoPendenteCard[] = Array.from(pendentesMap.values()).map(
		c => ({
			...c,
			total_pendente: Number(c.total_pendente.toFixed(2)),
		})
	);

	const historico: AcertoHistoricoRow[] = (historicoRaw ?? []).map(a => ({
		acerto_id: a.acerto_id as string,
		envio_id: (a.envio_id as string | null) ?? null,
		data_recebimento: (a.data_recebimento as string | null) ?? null,
		revendedor_nome:
			(a.revendedor as unknown as { nome: string } | null)?.nome ?? "Revendedor",
		modelo_acerto: a.modelo_acerto as "COMISSAO" | "VALOR_MINIMO",
		valor:
			(a.valor_repassado as number | null) ??
			(a.valor_a_receber as number | null) ??
			(a.valor_liquido as number | null) ??
			0,
		observacao: (a.observacao as string | null) ?? null,
	}));

	return (
		<div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
			<PageHeading
				titulo="Acertos"
				descricao="O que cada loja tem a acertar e o histórico do que já foi pago."
			/>

			<ConferenciasView pendentes={pendentes} historico={historico} />
		</div>
	);
}
