"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
	validar,
	zQuantidade,
	zTextoOmitivel,
	zUuid,
	zValor,
} from "@/lib/validacao";

/**
 * Itens do card, um por vez.
 *
 * O fluxo antigo passava pelo formulário completo do pedido, que APAGAVA
 * todos os itens e reinseria a lista inteira a cada salvamento. Isso trocava
 * o `item_id` de linhas que ninguém tinha tocado — e com ele qualquer coisa
 * que viesse a apontar para o item. Aqui cada item é uma linha de verdade:
 * nasce, muda e sai sozinho.
 */

const schemaItem = z
	.object({
		pedidoId: zUuid,
		tipo: z.enum(["PRODUTO", "CORINGA"]),
		modeloId: zUuid.nullable(),
		descricaoCustom: zTextoOmitivel(200),
		quantidade: zQuantidade,
		precoVendaUnit: zValor.nullable(),
		custoUnit: zValor.nullable(),
		observacao: zTextoOmitivel(500),
	})
	// Um item precisa dizer O QUE é: produto do catálogo ou descrição livre.
	// Sem isso ele aparece na lista como "Item sem descrição" e ninguém sabe
	// o que imprimir.
	.refine(v => (v.tipo === "PRODUTO" ? Boolean(v.modeloId) : Boolean(v.descricaoCustom)), {
		message: "Escolha um produto do catálogo ou descreva o item",
		path: ["modeloId"],
	});

export interface ItemInput {
	pedidoId: string;
	tipo: "PRODUTO" | "CORINGA";
	modeloId: string | null;
	descricaoCustom?: string;
	quantidade: number;
	precoVendaUnit: number | null;
	custoUnit: number | null;
	observacao?: string;
}

function revalidar(pedidoId: string) {
	revalidatePath(`/producao/${pedidoId}`);
	revalidatePath("/producao");
	revalidatePath("/producao/lista");
	revalidatePath("/financeiro");
}

/**
 * Acrescenta um item.
 *
 * Quando vem do catálogo e o custo não foi informado, puxa o custo de
 * produção do próprio produto: é o número que a calculadora gravou, e
 * digitá-lo de novo à mão é onde o lucro do pedido começa a mentir.
 */
export async function adicionarItem(input: ItemInput) {
	const d = validar(schemaItem, input, "Não foi possível adicionar o item");
	const supabase = await createClient();

	let custo = d.custoUnit;
	if (custo == null && d.modeloId) {
		const { data } = await supabase
			.from("modelo")
			.select("custo_producao")
			.eq("modelo_id", d.modeloId)
			.maybeSingle();
		custo = (data?.custo_producao as number | null) ?? null;
	}

	const { error } = await supabase.from("pedido_item").insert({
		pedido_id: d.pedidoId,
		tipo: d.tipo,
		modelo_id: d.tipo === "PRODUTO" ? d.modeloId : null,
		descricao_custom: d.tipo === "CORINGA" ? (d.descricaoCustom ?? null) : null,
		quantidade: d.quantidade,
		preco_venda_unit: d.precoVendaUnit,
		custo_unit: custo,
		observacao: d.observacao ?? null,
	});
	if (error) throw new Error(error.message);

	revalidar(d.pedidoId);
}

export async function atualizarItem(itemId: string, input: ItemInput) {
	validar(z.object({ itemId: zUuid }), { itemId }, "Item inválido");
	const d = validar(schemaItem, input, "Não foi possível salvar o item");

	const supabase = await createClient();
	const { error } = await supabase
		.from("pedido_item")
		.update({
			tipo: d.tipo,
			modelo_id: d.tipo === "PRODUTO" ? d.modeloId : null,
			descricao_custom: d.tipo === "CORINGA" ? (d.descricaoCustom ?? null) : null,
			quantidade: d.quantidade,
			preco_venda_unit: d.precoVendaUnit,
			custo_unit: d.custoUnit,
			observacao: d.observacao ?? null,
		})
		.eq("item_id", itemId);
	if (error) throw new Error(error.message);

	revalidar(d.pedidoId);
}

export async function removerItem(itemId: string, pedidoId: string) {
	validar(
		z.object({ itemId: zUuid, pedidoId: zUuid }),
		{ itemId, pedidoId },
		"Não foi possível remover o item",
	);

	const supabase = await createClient();
	const { error } = await supabase.from("pedido_item").delete().eq("item_id", itemId);
	if (error) throw new Error(error.message);

	revalidar(pedidoId);
}
