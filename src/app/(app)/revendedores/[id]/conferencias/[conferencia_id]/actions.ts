"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { validar, zTextoOmitivel, zUuid } from "@/lib/validacao";

/**
 * Acerto e registro da visita.
 *
 * O acerto nasce da conferência (em `saldo/actions.ts`); aqui ele só muda de
 * status e recebe as fotos da vitrine.
 */

const schemaId = z.object({ acertoId: zUuid, revendedorId: zUuid });

export async function marcarAcertoQuitado(acertoId: string, revendedorId: string) {
	validar(schemaId, { acertoId, revendedorId }, "Não foi possível quitar o acerto");

	const supabase = await createClient();
	const { error } = await supabase
		.from("acerto")
		.update({
			status: "RECEBIDO",
			data_recebimento: new Date().toISOString().slice(0, 10),
		})
		.eq("acerto_id", acertoId);
	if (error) throw new Error(error.message);

	revalidatePath(`/revendedores/${revendedorId}/saldo`);
	revalidatePath("/financeiro");
}

const schemaFoto = z.object({
	conferenciaId: zUuid,
	revendedorId: zUuid,
	caminho: z.string().trim().min(1).max(400),
	descricao: zTextoOmitivel(200),
	// Uma ou duas, e nada além: é registro de visita, não álbum.
	ordem: z.number().int().min(1).max(2),
});

export async function salvarFotoDaVisita(input: {
	conferenciaId: string;
	revendedorId: string;
	caminho: string;
	descricao?: string;
	ordem: number;
}) {
	const dados = validar(schemaFoto, input, "Não foi possível salvar a foto");

	const supabase = await createClient();

	/**
	 * O caminho tem de começar pela conferência a que a foto pertence.
	 *
	 * Sem isso, um caminho forjado no cliente apontaria para o arquivo de
	 * outra visita — o bucket é privado, mas a tela assina o que estiver
	 * gravado aqui.
	 */
	if (!dados.caminho.startsWith(`${dados.conferenciaId}/`)) {
		throw new Error("Caminho de arquivo inválido");
	}

	const { error } = await supabase.from("conferencia_foto").upsert(
		{
			conferencia_id: dados.conferenciaId,
			caminho: dados.caminho,
			descricao: dados.descricao ?? null,
			ordem: dados.ordem,
		},
		{ onConflict: "conferencia_id,ordem" },
	);
	if (error) throw new Error(error.message);

	revalidatePath(`/revendedores/${dados.revendedorId}/conferencias/${dados.conferenciaId}`);
}

export async function removerFotoDaVisita(fotoId: string, revendedorId: string) {
	validar(
		z.object({ fotoId: zUuid, revendedorId: zUuid }),
		{ fotoId, revendedorId },
		"Não foi possível remover a foto",
	);

	const supabase = await createClient();
	const { data } = await supabase
		.from("conferencia_foto")
		.select("caminho, conferencia_id")
		.eq("foto_id", fotoId)
		.maybeSingle();

	const { error } = await supabase.from("conferencia_foto").delete().eq("foto_id", fotoId);
	if (error) throw new Error(error.message);

	// O arquivo sai junto: foto órfã num bucket privado é custo sem uso.
	if (data?.caminho) {
		await supabase.storage.from("consignado").remove([data.caminho as string]);
	}

	if (data?.conferencia_id) {
		revalidatePath(`/revendedores/${revendedorId}/conferencias/${data.conferencia_id}`);
	}
}
