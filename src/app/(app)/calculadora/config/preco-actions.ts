"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { validar, zTexto, zUuid, zValor } from "@/lib/validacao";

/**
 * Configuração de preço: canais, markups, piso, atacado, mão de obra,
 * insumos e embalagem.
 *
 * Tudo o que antes estava escrito no código — a tabela da Shopee, os 300% de
 * varejo, "o primeiro equipamento da lista" — passa por aqui.
 *
 * Server Action é endpoint HTTP: cada uma valida na primeira linha.
 */

function revalidar() {
	revalidatePath("/calculadora");
	revalidatePath("/calculadora/config");
	revalidatePath("/calculadora/config/preco");
}

/* ------------------------------------------------------------- padrões --- */

const schemaPadrao = z.object({ id: zUuid });

/**
 * Qual impressora a calculadora abre selecionada.
 *
 * Limpa o padrão anterior antes de marcar o novo: o índice parcial da
 * migration 028 recusa dois padrões no mesmo workspace, e a recusa chegaria
 * ao usuário como erro do Postgres.
 */
export async function definirEquipamentoPadrao(id: string) {
	validar(schemaPadrao, { id }, "Não foi possível definir a impressora padrão");
	const supabase = await createClient();
	await supabase.from("config_equipamento").update({ padrao: false }).eq("padrao", true);
	const { error } = await supabase
		.from("config_equipamento")
		.update({ padrao: true })
		.eq("equipamento_id", id);
	if (error) throw new Error(error.message);
	revalidar();
}

export async function definirMateriaPadrao(id: string) {
	validar(schemaPadrao, { id }, "Não foi possível definir a matéria-prima padrão");
	const supabase = await createClient();
	await supabase.from("config_materia_prima").update({ padrao: false }).eq("padrao", true);
	const { error } = await supabase
		.from("config_materia_prima")
		.update({ padrao: true })
		.eq("materia_prima_id", id);
	if (error) throw new Error(error.message);
	revalidar();
}

/* --------------------------------------------------------- markups e piso --- */

const schemaPreco = z
	.object({
		markup_varejo_pct: z.number().min(0).max(5000),
		markup_atacado_pct: z.number().min(0).max(5000),
		markup_minimo_pct: z.number().min(0).max(5000),
	})
	.refine(v => v.markup_minimo_pct <= v.markup_atacado_pct, {
		message: "O preço mínimo não pode exigir mais lucro que o atacado",
		path: ["markup_minimo_pct"],
	});

export async function salvarConfigPreco(input: {
	markup_varejo_pct: number;
	markup_atacado_pct: number;
	markup_minimo_pct: number;
}) {
	const dados = validar(schemaPreco, input, "Não foi possível salvar os markups");
	const supabase = await createClient();
	const { data: atual } = await supabase.from("config_preco").select("config_id").maybeSingle();

	const { error } = atual?.config_id
		? await supabase.from("config_preco").update(dados).eq("config_id", atual.config_id)
		: await supabase.from("config_preco").insert(dados);
	if (error) throw new Error(error.message);
	revalidar();
}

/* ------------------------------------------------------ faixas de atacado --- */

const schemaFaixaAtacado = z.object({
	faixa_id: zUuid.optional(),
	a_partir_de: z.number().int().positive().max(1_000_000),
	markup_pct: z.number().min(0).max(5000),
});

export async function salvarFaixaAtacado(input: {
	faixa_id?: string;
	a_partir_de: number;
	markup_pct: number;
}) {
	const { faixa_id, ...dados } = validar(
		schemaFaixaAtacado,
		input,
		"Não foi possível salvar a faixa de atacado",
	);
	const supabase = await createClient();
	const { error } = faixa_id
		? await supabase.from("config_faixa_atacado").update(dados).eq("faixa_id", faixa_id)
		: await supabase.from("config_faixa_atacado").insert(dados);
	if (error) throw new Error(error.message);
	revalidar();
}

export async function excluirFaixaAtacado(id: string) {
	validar(schemaPadrao, { id }, "Não foi possível remover a faixa");
	const supabase = await createClient();
	const { error } = await supabase.from("config_faixa_atacado").delete().eq("faixa_id", id);
	if (error) throw new Error(error.message);
	revalidar();
}

/* --------------------------------------------------------------- canais --- */

const schemaCanal = z.object({
	canal_id: zUuid.optional(),
	nome: zTexto(60),
	slug: z
		.string()
		.trim()
		.regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use só letras minúsculas, números e hífen"),
	comissao_pct: z.number().min(0).max(95),
	taxa_fixa: zValor,
	arredondamento: z.enum(["nenhum", "redondo", "quebrado"]),
	ordem: z.number().min(0).max(1000),
});

export async function salvarCanal(input: {
	canal_id?: string;
	nome: string;
	slug: string;
	comissao_pct: number;
	taxa_fixa: number;
	arredondamento: "nenhum" | "redondo" | "quebrado";
	ordem: number;
}) {
	const { canal_id, ...dados } = validar(
		schemaCanal,
		input,
		"Não foi possível salvar o canal",
	);
	const supabase = await createClient();
	const { error } = canal_id
		? await supabase.from("config_canal").update(dados).eq("canal_id", canal_id)
		: await supabase.from("config_canal").insert(dados);
	if (error) throw new Error(error.message);
	revalidar();
}

/** Soft delete: um canal some da calculadora, mas os cálculos antigos ficam. */
export async function arquivarCanal(id: string) {
	validar(schemaPadrao, { id }, "Não foi possível arquivar o canal");
	const supabase = await createClient();
	const { error } = await supabase
		.from("config_canal")
		.update({ deleted_at: new Date().toISOString(), ativo: false })
		.eq("canal_id", id);
	if (error) throw new Error(error.message);
	revalidar();
}

/* ------------------------------------------------------- faixas do canal --- */

const schemaFaixaCanal = z.object({
	faixa_id: zUuid.optional(),
	canal_id: zUuid,
	/** `null` é a faixa aberta, "daqui para cima". */
	ate_valor: z.number().positive().max(10_000_000).nullable(),
	comissao_pct: z.number().min(0).max(95),
	taxa_fixa: zValor,
});

export async function salvarFaixaCanal(input: {
	faixa_id?: string;
	canal_id: string;
	ate_valor: number | null;
	comissao_pct: number;
	taxa_fixa: number;
}) {
	const { faixa_id, ...dados } = validar(
		schemaFaixaCanal,
		input,
		"Não foi possível salvar a faixa do canal",
	);
	const supabase = await createClient();
	const { error } = faixa_id
		? await supabase.from("config_canal_faixa").update(dados).eq("faixa_id", faixa_id)
		: await supabase.from("config_canal_faixa").insert(dados);
	if (error) throw new Error(error.message);
	revalidar();
}

export async function excluirFaixaCanal(id: string) {
	validar(schemaPadrao, { id }, "Não foi possível remover a faixa");
	const supabase = await createClient();
	const { error } = await supabase.from("config_canal_faixa").delete().eq("faixa_id", id);
	if (error) throw new Error(error.message);
	revalidar();
}

/* ---------------------------------------------------------- mão de obra --- */

const schemaMaoDeObra = z.object({
	tipo_id: zUuid.optional(),
	nome: zTexto(60),
	valor_hora: zValor,
	ordem: z.number().min(0).max(1000),
});

export async function salvarMaoDeObra(input: {
	tipo_id?: string;
	nome: string;
	valor_hora: number;
	ordem: number;
}) {
	const { tipo_id, ...dados } = validar(
		schemaMaoDeObra,
		input,
		"Não foi possível salvar a etapa",
	);
	const supabase = await createClient();
	const { error } = tipo_id
		? await supabase.from("config_mao_de_obra").update(dados).eq("tipo_id", tipo_id)
		: await supabase.from("config_mao_de_obra").insert(dados);
	if (error) throw new Error(error.message);
	revalidar();
}

export async function arquivarMaoDeObra(id: string) {
	validar(schemaPadrao, { id }, "Não foi possível remover a etapa");
	const supabase = await createClient();
	const { error } = await supabase
		.from("config_mao_de_obra")
		.update({ deleted_at: new Date().toISOString(), ativo: false })
		.eq("tipo_id", id);
	if (error) throw new Error(error.message);
	revalidar();
}

/* --------------------------------------------------------------- insumos --- */

const schemaInsumo = z.object({
	insumo_id: zUuid.optional(),
	nome: zTexto(60),
	custo_unitario: zValor,
	unidade: zTexto(12),
});

export async function salvarInsumo(input: {
	insumo_id?: string;
	nome: string;
	custo_unitario: number;
	unidade: string;
}) {
	const { insumo_id, ...dados } = validar(
		schemaInsumo,
		input,
		"Não foi possível salvar o insumo",
	);
	const supabase = await createClient();
	const { error } = insumo_id
		? await supabase.from("config_insumo").update(dados).eq("insumo_id", insumo_id)
		: await supabase.from("config_insumo").insert(dados);
	if (error) throw new Error(error.message);
	revalidar();
}

export async function arquivarInsumo(id: string) {
	validar(schemaPadrao, { id }, "Não foi possível remover o insumo");
	const supabase = await createClient();
	const { error } = await supabase
		.from("config_insumo")
		.update({ deleted_at: new Date().toISOString(), ativo: false })
		.eq("insumo_id", id);
	if (error) throw new Error(error.message);
	revalidar();
}

/* ------------------------------------------------------------- embalagem --- */

const schemaEmbalagem = z.object({
	embalagem_id: zUuid.optional(),
	nome: zTexto(60),
	custo: zValor,
	canal_id: zUuid.nullable(),
	padrao: z.boolean(),
});

export async function salvarEmbalagem(input: {
	embalagem_id?: string;
	nome: string;
	custo: number;
	canal_id: string | null;
	padrao: boolean;
}) {
	const { embalagem_id, ...dados } = validar(
		schemaEmbalagem,
		input,
		"Não foi possível salvar a embalagem",
	);
	const supabase = await createClient();
	// Uma embalagem padrão por vez: a calculadora abre com ela escolhida.
	if (dados.padrao) {
		await supabase.from("config_embalagem").update({ padrao: false }).eq("padrao", true);
	}
	const { error } = embalagem_id
		? await supabase.from("config_embalagem").update(dados).eq("embalagem_id", embalagem_id)
		: await supabase.from("config_embalagem").insert(dados);
	if (error) throw new Error(error.message);
	revalidar();
}

export async function arquivarEmbalagem(id: string) {
	validar(schemaPadrao, { id }, "Não foi possível remover a embalagem");
	const supabase = await createClient();
	const { error } = await supabase
		.from("config_embalagem")
		.update({ deleted_at: new Date().toISOString(), ativo: false })
		.eq("embalagem_id", id);
	if (error) throw new Error(error.message);
	revalidar();
}

