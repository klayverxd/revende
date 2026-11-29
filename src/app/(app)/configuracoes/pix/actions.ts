"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { validar, zTexto } from "@/lib/validacao";

/**
 * Os dados do beneficiário do Pix.
 *
 * Uma linha por workspace. O BR Code em si é montado em
 * `@/modules/pix/brcode`, no servidor, na hora de mostrar o acerto.
 */

const schema = z.object({
	chave: zTexto(77),
	nome_beneficiario: zTexto(25),
	cidade: zTexto(15),
});

export async function salvarConfigPix(input: {
	chave: string;
	nome_beneficiario: string;
	cidade: string;
}) {
	const dados = validar(schema, input, "Não foi possível salvar os dados do Pix");

	const supabase = await createClient();
	const { data: atual } = await supabase.from("config_pix").select("config_id").maybeSingle();

	const { error } = atual?.config_id
		? await supabase.from("config_pix").update(dados).eq("config_id", atual.config_id)
		: await supabase.from("config_pix").insert(dados);
	if (error) throw new Error(error.message);

	revalidatePath("/configuracoes/pix");
	revalidatePath("/revendedores");
}
