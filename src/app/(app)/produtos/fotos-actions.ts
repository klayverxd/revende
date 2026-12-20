"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { avisarSite } from "@/lib/vitrine/avisar-site";
import type { PayloadFoto } from "@/lib/db/contrato";
import { validar, zUuid } from "@/lib/validacao";
import {
	BUCKET_FOTOS,
	FOTOS_POR_PRODUTO,
	caminhoDoProduto,
	caminhoNoBucket,
	mesmaColecao,
} from "@/modules/produto/fotos";

/**
 * As fotos de um produto (migration 037).
 *
 * O arquivo sobe direto do navegador para o bucket — a action só registra.
 * Por isso ela não confia em nada do que chega: o caminho tem de estar na
 * pasta do produto, o produto tem de ser do workspace (a RLS confere de
 * novo), e reordenar só vale com exatamente as fotos que já estão lá.
 *
 * A capa (`modelo.foto_url`) ninguém grava aqui: o gatilho da 037 copia a
 * primeira foto para ela a cada mudança.
 */

function recarregar(modeloId: string) {
	revalidatePath("/produtos");
	revalidatePath(`/produtos/${modeloId}`);
	revalidatePath("/vitrine/produtos");
	avisarSite();
}

type Cliente = Awaited<ReturnType<typeof createClient>>;

async function exigirProduto(supabase: Cliente, modeloId: string) {
	const { data, error } = await supabase
		.from("modelo")
		.select("modelo_id")
		.eq("modelo_id", modeloId)
		.is("deleted_at", null)
		.maybeSingle();
	if (error) throw new Error(`Não foi possível ler o produto: ${error.message}`);
	if (!data) throw new Error("Produto não encontrado.");
}

async function fotosDoProduto(supabase: Cliente, modeloId: string) {
	const { data, error } = await supabase
		.from("modelo_foto")
		.select("foto_id, ordem")
		.eq("modelo_id", modeloId)
		.is("deleted_at", null)
		.order("ordem")
		.order("created_at");
	if (error) throw new Error(`Não foi possível ler as fotos: ${error.message}`);
	return (data ?? []) as { foto_id: string; ordem: number }[];
}

const schemaAdicionar = z.object({
	modeloId: zUuid,
	urls: z.array(z.url("Endereço de foto inválido").max(1000)).min(1).max(FOTOS_POR_PRODUTO),
});

/** Registra fotos que já subiram para o bucket, no fim da galeria. */
export async function adicionarFotos(input: { modeloId: string; urls: string[] }) {
	const { modeloId, urls } = validar(schemaAdicionar, input, "Não foi possível salvar as fotos");

	const caminhos = urls.map(caminhoNoBucket);
	if (caminhos.some(c => !c || !caminhoDoProduto(c, modeloId))) {
		throw new Error("Não foi possível salvar as fotos — o arquivo não está na pasta deste produto.");
	}

	const supabase = await createClient();
	await exigirProduto(supabase, modeloId);

	const atuais = await fotosDoProduto(supabase, modeloId);
	if (atuais.length + urls.length > FOTOS_POR_PRODUTO) {
		throw new Error(`Cada produto tem no máximo ${FOTOS_POR_PRODUTO} fotos.`);
	}

	const proxima = atuais.reduce((m, f) => Math.max(m, f.ordem), -1) + 1;
	const linhas: PayloadFoto[] = urls.map((url, i) => ({
		modelo_id: modeloId,
		url,
		caminho: caminhos[i]!,
		ordem: proxima + i,
	}));
	const { error } = await supabase.from("modelo_foto").insert(linhas);
	if (error) throw new Error(`Não foi possível salvar as fotos: ${error.message}`);

	recarregar(modeloId);
}

const schemaRemover = z.object({ fotoId: zUuid });

/**
 * Tira a foto da galeria e apaga o arquivo. A linha fica (soft delete); o
 * arquivo não, porque foto removida que continua no ar pelo endereço não é
 * foto removida.
 */
export async function removerFoto(input: { fotoId: string }) {
	const { fotoId } = validar(schemaRemover, input, "Não foi possível remover a foto");
	const supabase = await createClient();

	const { data: foto, error: erroLeitura } = await supabase
		.from("modelo_foto")
		.select("foto_id, modelo_id, caminho")
		.eq("foto_id", fotoId)
		.is("deleted_at", null)
		.maybeSingle();
	if (erroLeitura) throw new Error(`Não foi possível remover a foto: ${erroLeitura.message}`);
	if (!foto) throw new Error("Esta foto já foi removida.");

	const { error } = await supabase
		.from("modelo_foto")
		.update({ deleted_at: new Date().toISOString() })
		.eq("foto_id", fotoId);
	if (error) throw new Error(`Não foi possível remover a foto: ${error.message}`);

	// Depois da linha, e sem derrubar a ação: se o arquivo não sair, a
	// galeria já está certa e o que sobra é um arquivo sem uso no bucket.
	if (foto.caminho) {
		await supabase.storage.from(BUCKET_FOTOS).remove([foto.caminho]);
	}

	recarregar(foto.modelo_id);
}

const schemaOrdenar = z.object({
	modeloId: zUuid,
	ids: z.array(zUuid).min(1).max(FOTOS_POR_PRODUTO),
});

/** Grava a ordem nova. A primeira vira a capa. */
export async function ordenarFotos(input: { modeloId: string; ids: string[] }) {
	const { modeloId, ids } = validar(schemaOrdenar, input, "Não foi possível mudar a ordem");
	const supabase = await createClient();

	const atuais = await fotosDoProduto(supabase, modeloId);
	if (!mesmaColecao(atuais.map(f => f.foto_id), ids)) {
		throw new Error("As fotos mudaram enquanto você mexia. Recarregue a página e tente de novo.");
	}

	const ordemAtual = new Map(atuais.map(f => [f.foto_id, f.ordem]));
	for (const [ordem, fotoId] of ids.entries()) {
		if (ordemAtual.get(fotoId) === ordem) continue;
		const { error } = await supabase.from("modelo_foto").update({ ordem }).eq("foto_id", fotoId);
		if (error) throw new Error(`Não foi possível mudar a ordem: ${error.message}`);
	}

	recarregar(modeloId);
}
