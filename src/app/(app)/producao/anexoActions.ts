"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { validar, zTextoOmitivel, zUuid } from "@/lib/validacao";

/**
 * Anexos do card: a referência que o cliente mandou.
 *
 * O arquivo sobe direto do navegador para o Storage, como a foto de produto —
 * não faz sentido passar megabytes pelo servidor só para repassá-los adiante.
 * O que chega aqui é o CAMINHO, e ele é conferido contra o pedido: um caminho
 * forjado no cliente apontaria para o anexo de outro pedido.
 *
 * O bucket é privado, então não existe URL permanente: quem mostra assina uma
 * de curta duração na hora.
 */

const BUCKET = "pedido-anexos";

const schemaNovo = z.object({
	pedidoId: zUuid,
	caminho: z.string().trim().min(1).max(400),
	nome: z.string().trim().min(1).max(200),
	tipo: zTextoOmitivel(100),
	tamanhoBytes: z.number().int().min(0).max(20_000_000).nullable(),
});

export interface AnexoInput {
	pedidoId: string;
	caminho: string;
	nome: string;
	tipo?: string;
	tamanhoBytes: number | null;
}

export async function salvarAnexo(input: AnexoInput) {
	const dados = validar(schemaNovo, input, "Não foi possível salvar o anexo");

	if (!dados.caminho.startsWith(`${dados.pedidoId}/`)) {
		throw new Error("Caminho de arquivo inválido");
	}

	const supabase = await createClient();

	// A primeira imagem vira a capa do card. Depois disso, trocar é escolha.
	const { count } = await supabase
		.from("pedido_anexo")
		.select("anexo_id", { count: "exact", head: true })
		.eq("pedido_id", dados.pedidoId)
		.is("deleted_at", null);

	const ehImagem = (dados.tipo ?? "").startsWith("image/");
	const { error } = await supabase.from("pedido_anexo").insert({
		pedido_id: dados.pedidoId,
		caminho: dados.caminho,
		url: dados.caminho,
		nome: dados.nome,
		tipo: dados.tipo ?? null,
		tamanho_bytes: dados.tamanhoBytes,
		eh_capa: ehImagem && (count ?? 0) === 0,
	});
	if (error) throw new Error(error.message);

	revalidatePath(`/producao/${dados.pedidoId}`);
	revalidatePath("/producao");
}

const schemaId = z.object({ anexoId: zUuid, pedidoId: zUuid });

export async function removerAnexo(anexoId: string, pedidoId: string) {
	validar(schemaId, { anexoId, pedidoId }, "Não foi possível remover o anexo");

	const supabase = await createClient();
	const { data } = await supabase
		.from("pedido_anexo")
		.select("caminho")
		.eq("anexo_id", anexoId)
		.maybeSingle();

	// Soft delete na tabela, remoção de verdade no bucket: arquivo órfão num
	// bucket privado é custo sem uso, e a linha fica para o histórico.
	const { error } = await supabase
		.from("pedido_anexo")
		.update({ deleted_at: new Date().toISOString(), eh_capa: false })
		.eq("anexo_id", anexoId);
	if (error) throw new Error(error.message);

	if (data?.caminho) {
		await supabase.storage.from(BUCKET).remove([data.caminho as string]);
	}

	revalidatePath(`/producao/${pedidoId}`);
	revalidatePath("/producao");
}

export async function definirCapa(anexoId: string, pedidoId: string) {
	validar(schemaId, { anexoId, pedidoId }, "Não foi possível definir a capa");

	const supabase = await createClient();
	// Uma capa por pedido: o índice parcial da 032 recusa duas, e a recusa
	// chegaria ao usuário como erro cru do Postgres.
	await supabase
		.from("pedido_anexo")
		.update({ eh_capa: false })
		.eq("pedido_id", pedidoId)
		.eq("eh_capa", true);

	const { error } = await supabase
		.from("pedido_anexo")
		.update({ eh_capa: true })
		.eq("anexo_id", anexoId);
	if (error) throw new Error(error.message);

	revalidatePath(`/producao/${pedidoId}`);
	revalidatePath("/producao");
}
