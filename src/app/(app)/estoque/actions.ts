"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { buscarEstoqueCalculado } from "@/lib/queries/estoque";
import { gerarCodigoModelo } from "@/lib/queries/modelo";
import type { EstoqueCalculadoRow } from "@/modules/estoque/calcular";

export type { EstoqueCalculadoRow };

export interface RegistrarProducaoData {
	modelo_id: string;
	quantidade: number;
	data_producao?: string;
	observacao?: string;
}

export async function registrarProducao(data: RegistrarProducaoData) {
	if (!data.modelo_id) throw new Error("Produto obrigatorio");
	if (!Number.isFinite(data.quantidade) || data.quantidade <= 0) {
		throw new Error("Quantidade invalida");
	}

	const supabase = await createClient();
	const { error } = await supabase.from("producao").insert({
		modelo_id: data.modelo_id,
		quantidade: data.quantidade,
		data_producao: data.data_producao ?? new Date().toISOString().slice(0, 10),
		observacao: data.observacao?.trim() || null,
	});

	if (error) throw new Error(error.message);

	revalidatePath("/estoque");
	revalidatePath("/produtos");
}

export interface CriarProdutoEProducaoData {
	produto: {
		nome: string;
		codigo?: string;
		custo_producao?: number | null;
		estoque_minimo?: number;
	};
	producao: {
		quantidade: number;
		data_producao?: string;
		observacao?: string;
	};
}

export async function criarProdutoERegistrarProducao(
	data: CriarProdutoEProducaoData
) {
	if (!data.produto.nome?.trim())
		throw new Error("Nome do produto obrigatorio");
	if (
		!Number.isFinite(data.producao.quantidade) ||
		data.producao.quantidade <= 0
	) {
		throw new Error("Quantidade invalida");
	}

	const supabase = await createClient();

	const codigo = data.produto.codigo?.trim() || (await gerarCodigoModelo());

	const { data: novoModelo, error: errModelo } = await supabase
		.from("modelo")
		.insert({
			nome: data.produto.nome.trim(),
			codigo,
			custo_producao: data.produto.custo_producao ?? null,
			estoque_minimo: data.produto.estoque_minimo ?? 0,
			ativo: true,
		})
		.select("modelo_id")
		.single();

	if (errModelo || !novoModelo) {
		throw new Error(errModelo?.message ?? "Erro ao criar produto");
	}

	const { error: errProd } = await supabase.from("producao").insert({
		modelo_id: novoModelo.modelo_id,
		quantidade: data.producao.quantidade,
		data_producao:
			data.producao.data_producao ?? new Date().toISOString().slice(0, 10),
		observacao: data.producao.observacao?.trim() || null,
	});

	if (errProd) throw new Error(errProd.message);

	revalidatePath("/estoque");
	revalidatePath("/produtos");
}

/**
 * Mantida como server action para não quebrar os chamadores existentes; o
 * cálculo mora em `@/modules/estoque/calcular` e o carregamento em
 * `@/lib/queries/estoque`.
 */
export async function buscarEstoque(): Promise<EstoqueCalculadoRow[]> {
	return buscarEstoqueCalculado();
}

