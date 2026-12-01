"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { arredondar } from "@/lib/format";
import { gravarSnapshotCalculo } from "@/lib/queries/calculo";
import { createClient } from "@/lib/supabase/server";
import {
	validar,
	zQuantidade,
	zTexto,
	zTextoOmitivel,
	zUuid,
	zValor,
} from "@/lib/validacao";
import { criarCardRapido } from "../producao/actions";

/**
 * Onde o custo calculado pode ir parar, além do catálogo.
 *
 * O catálogo resolve o produto que se repete. Não resolve "20 chaveiros de
 * bola de esporte": uma venda de verdade, que precisa entrar no financeiro, e
 * um produto que não vale cadastrar — catálogo poluído estraga a busca, a
 * esteira e o preço de todo mundo, e não dá para despoluir depois.
 *
 * Por isso os outros dois destinos daqui levam o custo para um **item livre**
 * (`pedido_item.tipo = 'CORINGA'`), que o financeiro já conta desde sempre:
 * nenhuma consulta de receita ou lucro passa pelo catálogo.
 *
 * O que estas ações acrescentam é o RASTRO. Antes, o custo de um item livre
 * era um número digitado; agora o `calculo_id` aponta para o cálculo inteiro,
 * e dá para responder "por que R$1,73?" seis meses depois.
 */

const zNum = z.number().finite().nonnegative();

/**
 * O snapshot vem do cliente, então é conferido aqui.
 *
 * Não recalculo o custo no servidor — isso exigiria reconstruir a entrada
 * inteira do motor, e o número em jogo é um custo INTERNO: quem o inflasse
 * estaria mentindo só para si mesmo. O que o servidor faz é checar que o
 * snapshot é coerente consigo mesmo (ver `conferirCoerencia`), o que pega
 * payload corrompido sem reimplementar a calculadora.
 */
const schemaCalculo = z.object({
	equipamento_id: z.string().max(64),
	tempo_impressao_min: zNum,
	materias_primas: z
		.array(z.object({ materia_prima_id: zUuid, quantidade: zNum }))
		.max(20),
	pct_falhas: zNum.max(1),
	custo_energia: zNum,
	custo_materias_primas: zNum,
	custo_depreciacao: zNum,
	custo_falhas: zNum,
	custo_mao_de_obra: zNum,
	custo_insumos: zNum,
	custo_embalagem: zNum,
	custo_modelagem: zNum,
	custo_extra: zNum,
	custo_total: zNum,
	quantidade: z.number().int().positive(),
	num_placas: z.number().int().positive(),
	custo_unitario: zNum,
	custo_extra_id: z.string().nullable().optional(),
});

type CalculoValidado = z.infer<typeof schemaCalculo>;

/**
 * O custo da peça vezes as peças do lote tem de dar o custo do lote.
 *
 * Um centavo de folga por peça para o arredondamento do snapshot (4 casas) e
 * um piso de um centavo para o lote de uma peça só.
 */
function conferirCoerencia(c: CalculoValidado) {
	const esperado = c.custo_unitario * c.quantidade;
	const folga = Math.max(0.01, c.quantidade * 0.01);
	if (Math.abs(esperado - c.custo_total) > folga) {
		throw new Error("O cálculo não fecha: custo por peça e custo do lote não batem");
	}
}

/** Dinheiro no item tem duas casas — é o que a coluna guarda. */
const emReais = (v: number) => arredondar(v, 2);

function revalidar(pedidoId: string) {
	revalidatePath(`/producao/${pedidoId}`);
	revalidatePath("/producao");
	revalidatePath("/producao/lista");
	revalidatePath("/financeiro");
}

// ─────────────────────────────────────────── 1. item que já existe ────────

const schemaItemExistente = z.object({
	pedidoId: zUuid,
	itemId: zUuid,
	custoUnit: zValor,
	precoVendaUnit: zValor.nullable(),
	calculo: schemaCalculo,
});

export interface UsarEmItemInput {
	pedidoId: string;
	itemId: string;
	custoUnit: number;
	/** `null` mantém o preço que já estava lá — o custo não mexe no preço. */
	precoVendaUnit: number | null;
	calculo: CalculoValidado;
}

/**
 * Manda o custo para um item que já está no pedido.
 *
 * É a porta de quem veio do card: clicou em "Calcular o custo" no item, caiu
 * na calculadora com o item já escolhido, e volta com o número.
 */
export async function usarCustoEmItem(input: UsarEmItemInput) {
	const d = validar(
		schemaItemExistente,
		input,
		"Não foi possível usar este custo no item"
	);
	conferirCoerencia(d.calculo);

	const supabase = await createClient();
	const calculoId = await gravarSnapshotCalculo(supabase, d.calculo, null);

	const campos: Record<string, unknown> = {
		custo_unit: emReais(d.custoUnit),
		calculo_id: calculoId,
	};
	if (d.precoVendaUnit != null) campos.preco_venda_unit = emReais(d.precoVendaUnit);

	const { error } = await supabase
		.from("pedido_item")
		.update(campos)
		.eq("item_id", d.itemId)
		.eq("pedido_id", d.pedidoId);

	/**
	 * Sem a migration `034` a coluna não existe e o update inteiro falha —
	 * inclusive o custo, que é o que a pessoa veio buscar. Então tenta de
	 * novo sem o rastro: o custo chega, a explicação espera a migration.
	 */
	if (error) {
		delete campos.calculo_id;
		const { error: segundo } = await supabase
			.from("pedido_item")
			.update(campos)
			.eq("item_id", d.itemId)
			.eq("pedido_id", d.pedidoId);
		if (segundo) throw new Error(segundo.message);
	}

	revalidar(d.pedidoId);
}

// ───────────────────────────────────── 2. pedido que já existe ────────────

const schemaItemNovo = z.object({
	pedidoId: zUuid,
	descricao: zTexto(200),
	quantidade: zQuantidade,
	custoUnit: zValor,
	precoVendaUnit: zValor.nullable(),
	calculo: schemaCalculo,
});

export interface UsarEmPedidoInput {
	pedidoId: string;
	descricao: string;
	quantidade: number;
	custoUnit: number;
	precoVendaUnit: number | null;
	calculo: CalculoValidado;
}

/** Acrescenta um item livre, com o custo e o rastro, a um pedido existente. */
export async function usarCustoEmPedido(input: UsarEmPedidoInput) {
	const d = validar(
		schemaItemNovo,
		input,
		"Não foi possível acrescentar o item ao pedido"
	);
	conferirCoerencia(d.calculo);

	const supabase = await createClient();
	const calculoId = await gravarSnapshotCalculo(supabase, d.calculo, null);

	await inserirItemLivre(supabase, d.pedidoId, {
		descricao: d.descricao,
		quantidade: d.quantidade,
		custoUnit: d.custoUnit,
		precoVendaUnit: d.precoVendaUnit,
		calculoId,
	});

	revalidar(d.pedidoId);
}

// ─────────────────────────────────────────── 3. pedido novo ───────────────

const schemaPedidoNovo = z.object({
	colunaId: z.string().min(1).max(50),
	titulo: zTexto(200),
	clienteNome: zTextoOmitivel(200),
	descricao: zTexto(200),
	quantidade: zQuantidade,
	custoUnit: zValor,
	precoVendaUnit: zValor.nullable(),
	calculo: schemaCalculo,
});

export interface CriarPedidoInput {
	colunaId: string;
	titulo: string;
	clienteNome?: string;
	descricao: string;
	quantidade: number;
	custoUnit: number;
	precoVendaUnit: number | null;
	calculo: CalculoValidado;
}

/**
 * Cria o card a partir do cálculo, já com o item dentro.
 *
 * É o caminho que o atendimento percorre de verdade: o cliente pergunta,
 * você calcula, manda o orçamento no WhatsApp e — se der certo — vira
 * pedido. O preço que foi para o orçamento e o preço que entra no pedido
 * passam a ser o mesmo número por construção, e não por redigitar. É no
 * redigitar que o registro financeiro começa a mentir.
 *
 * A numeração, a coluna e a ordem na esteira são as de `criarCardRapido`:
 * um card nascido aqui é indistinguível de um nascido na esteira, inclusive
 * na disputa de `numero_pedido` entre duas pessoas anotando ao mesmo tempo.
 */
export async function criarPedidoDoCalculo(input: CriarPedidoInput) {
	const d = validar(
		schemaPedidoNovo,
		input,
		"Não foi possível criar o pedido"
	);
	conferirCoerencia(d.calculo);

	const { pedidoId, numeroPedido } = await criarCardRapido({
		titulo: d.titulo,
		colunaId: d.colunaId,
		clienteNome: d.clienteNome,
	});

	const supabase = await createClient();
	const calculoId = await gravarSnapshotCalculo(supabase, d.calculo, null);

	await inserirItemLivre(supabase, pedidoId, {
		descricao: d.descricao,
		quantidade: d.quantidade,
		custoUnit: d.custoUnit,
		precoVendaUnit: d.precoVendaUnit,
		calculoId,
	});

	revalidar(pedidoId);
	return { pedidoId, numeroPedido };
}

// ───────────────────────────────────────────────────────── comum ─────────

/**
 * O insert do item livre, com a mesma queda suave do resto: sem a migration
 * `034` o item entra sem o rastro, em vez de não entrar.
 */
async function inserirItemLivre(
	supabase: Awaited<ReturnType<typeof createClient>>,
	pedidoId: string,
	item: {
		descricao: string;
		quantidade: number;
		custoUnit: number;
		precoVendaUnit: number | null;
		calculoId: string | null;
	}
) {
	const linha: Record<string, unknown> = {
		pedido_id: pedidoId,
		tipo: "CORINGA",
		modelo_id: null,
		descricao_custom: item.descricao,
		quantidade: item.quantidade,
		custo_unit: emReais(item.custoUnit),
		preco_venda_unit:
			item.precoVendaUnit != null ? emReais(item.precoVendaUnit) : null,
	};

	const { error } = await supabase
		.from("pedido_item")
		.insert({ ...linha, calculo_id: item.calculoId });
	if (!error) return;

	const { error: segundo } = await supabase.from("pedido_item").insert(linha);
	if (segundo) throw new Error(segundo.message);
}
