import type { SupabaseClient } from "@supabase/supabase-js";
import type { Atividade } from "@/modules/pedido/atividade";

/** Quantas linhas o card carrega. Além disso ninguém rola. */
const LIMITE = 100;

/**
 * O histórico de um card.
 *
 * Consulta SEPARADA, e que falha em silêncio, pelo mesmo motivo do rastro do
 * cálculo: enquanto a migration `035` não estiver aplicada, a tabela não
 * existe, e pedir `pedido_atividade` dentro do `select` grande do card
 * derrubaria a tela mais usada do sistema por causa de um painel. Sem a
 * migration o card abre igual, só sem o histórico.
 *
 * `nomes` traduz o autor na hora, e não na tela, porque a tela já recebe o
 * card pronto — e porque o mesmo mapa resolve o `de`/`para` de responsável.
 */
export async function lerAtividadesDoPedido(
	supabase: SupabaseClient,
	pedidoId: string,
	nomes: Map<string, string>
): Promise<Atividade[]> {
	const { data, error } = await supabase
		.from("pedido_atividade")
		.select("atividade_id, acao, campo, de, para, alvo, criado_por, created_at")
		.eq("pedido_id", pedidoId)
		.order("created_at", { ascending: false })
		.limit(LIMITE);

	if (error || !data) return [];

	return (data as Record<string, unknown>[]).map(a => {
		const autorId = a.criado_por as string | null;
		return {
			atividade_id: a.atividade_id as string,
			acao: a.acao as string,
			campo: (a.campo as string | null) ?? null,
			de: (a.de as string | null) ?? null,
			para: (a.para as string | null) ?? null,
			alvo: (a.alvo as string | null) ?? null,
			autor: autorId ? (nomes.get(autorId) ?? null) : null,
			created_at: a.created_at as string,
		};
	});
}
