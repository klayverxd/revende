"use server";

import { createClient } from "@/lib/supabase/server";

/**
 * O que sobrou das ações da conferência por envio.
 *
 * O formulário de conferir um envio saiu em 2026-12-02: conferir virou uma
 * contagem da loja inteira (`/revendedores/[id]/conferir`), que escreve no
 * livro. Saíram com ele `confirmarConferenciaRevendedor`,
 * `salvarPrecoNoCadastro`, `editarDataConferencia` e `editarDataEnvio` —
 * tudo o que escrevia em `envio`, `envio_item` e `revendedor_modelo_preco`.
 *
 * Ficou só a LEITURA: o relatório copiável dos acertos antigos, que ainda
 * precisa dos itens do envio para montar a mensagem da loja.
 */

export interface ConferenciaDetalheItem {
	modelo_nome: string;
	modelo_codigo: string | null;
	qtd_enviada: number;
	qtd_vendida: number;
	qtd_devolvida: number;
	preco_unitario: number | null;
	valor_minimo_unit: number | null;
	valor_total_venda: number | null;
	valor_a_receber: number | null;
	modelo_acerto: "COMISSAO" | "VALOR_MINIMO";
}

export interface ConferenciaDetalheEnvio {
	envio_id: string;
	data_envio: string;
	updated_at: string;
	itens: ConferenciaDetalheItem[];
}

export async function buscarDetalheConferencia(
	envioIds: string[]
): Promise<ConferenciaDetalheEnvio[]> {
	if (!envioIds.length) return [];
	const supabase = await createClient();

	const { data, error } = await supabase
		.from("envio")
		.select(
			`envio_id, data_envio, updated_at,
			 envio_item(
				modelo_acerto, qtd_enviada, qtd_vendida, qtd_devolvida,
				preco_unitario, valor_minimo_unit, valor_total_venda, valor_a_receber,
				modelo:modelo_id(nome, codigo)
			 )`
		)
		.in("envio_id", envioIds)
		.is("deleted_at", null)
		.order("data_envio", { ascending: true });

	if (error) throw new Error(error.message);

	return (data ?? []).map(e => ({
		envio_id: e.envio_id as string,
		data_envio: e.data_envio as string,
		updated_at: e.updated_at as string,
		itens: ((e.envio_item as unknown as Array<{
			modelo_acerto: string;
			qtd_enviada: number;
			qtd_vendida: number | null;
			qtd_devolvida: number | null;
			preco_unitario: number | null;
			valor_minimo_unit: number | null;
			valor_total_venda: number | null;
			valor_a_receber: number | null;
			modelo: { nome: string; codigo: string | null } | null;
		}>) ?? [])
			.filter(i => (i.qtd_vendida ?? 0) > 0)
			.map(i => ({
				modelo_nome: i.modelo?.nome ?? "—",
				modelo_codigo: i.modelo?.codigo ?? null,
				qtd_enviada: i.qtd_enviada ?? 0,
				qtd_vendida: i.qtd_vendida ?? 0,
				qtd_devolvida: i.qtd_devolvida ?? 0,
				preco_unitario: i.preco_unitario,
				valor_minimo_unit: i.valor_minimo_unit,
				valor_total_venda: i.valor_total_venda,
				valor_a_receber: i.valor_a_receber,
				modelo_acerto: i.modelo_acerto as "COMISSAO" | "VALOR_MINIMO",
			})),
	}));
}
