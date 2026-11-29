"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { FORMATOS_LOGO } from "@imprimimos/tokens";
import { createClient } from "@/lib/supabase/server";
import { validar, zTexto, zTextoOmitivel } from "@/lib/validacao";

/**
 * As artes e os textos da marca.
 *
 * O arquivo em si sobe direto do navegador para o Storage (é o mesmo caminho
 * do upload de foto de produto, e evita passar megabytes pelo servidor). O
 * que chega aqui é só o endereço — e por isso ele é conferido: um `url` vindo
 * do cliente que apontasse para outro lugar faria o sistema inteiro exibir a
 * imagem de um terceiro.
 */

function recarregar() {
	revalidatePath("/configuracoes/marca");
	revalidatePath("/", "layout");
}

const schemaLogo = z.object({
	formato: z.enum(FORMATOS_LOGO),
	url: z.url("Endereço de imagem inválido").max(600),
	caminho: zTexto(300),
	descricao: zTextoOmitivel(120),
	largura: z.number().int().positive().max(20000).nullable().optional(),
	altura: z.number().int().positive().max(20000).nullable().optional(),
});

export type EntradaLogo = z.input<typeof schemaLogo>;

export async function salvarLogo(input: EntradaLogo) {
	const dados = validar(schemaLogo, input, "Não foi possível salvar a logo");

	// O endereço precisa ser do nosso bucket. Sem esta checagem, a action
	// aceitaria qualquer URL e a logo do sistema viraria o que alguém mandasse.
	if (!dados.url.includes("/storage/v1/object/public/marca/")) {
		throw new Error("Esta imagem não está no armazenamento da marca.");
	}

	const supabase = await createClient();
	const { error } = await supabase.from("marca_arquivo").upsert(
		{
			formato: dados.formato,
			url: dados.url,
			caminho: dados.caminho,
			descricao: dados.descricao ?? null,
			largura: dados.largura ?? null,
			altura: dados.altura ?? null,
		},
		{ onConflict: "user_id,formato" },
	);
	if (error) throw new Error(error.message);

	recarregar();
}

export async function removerLogo(formato: string) {
	const dados = validar(
		z.object({ formato: z.enum(FORMATOS_LOGO) }),
		{ formato },
		"Não foi possível remover a logo",
	);

	const supabase = await createClient();
	const { data } = await supabase
		.from("marca_arquivo")
		.select("caminho")
		.eq("formato", dados.formato)
		.maybeSingle();

	const { error } = await supabase
		.from("marca_arquivo")
		.delete()
		.eq("formato", dados.formato);
	if (error) throw new Error(error.message);

	// O arquivo some junto: logo órfã no bucket é lixo que ninguém encontra
	// depois. Se a remoção falhar, o cadastro já saiu e a tela segue certa.
	if (data?.caminho) {
		await supabase.storage.from("marca").remove([data.caminho as string]);
	}

	recarregar();
}

const schemaTextos = z.object({
	nome: zTexto(60),
	nome_curto: zTexto(40),
	lema: zTexto(80),
});

export type EntradaTextos = z.input<typeof schemaTextos>;

export async function salvarTextosMarca(input: EntradaTextos) {
	const dados = validar(schemaTextos, input, "Não foi possível salvar");
	const supabase = await createClient();

	const { data: atual } = await supabase
		.from("marca_config")
		.select("config_id")
		.maybeSingle();

	if (atual) {
		const { error } = await supabase
			.from("marca_config")
			.update(dados)
			.eq("config_id", atual.config_id);
		if (error) throw new Error(error.message);
	} else {
		const { error } = await supabase.from("marca_config").insert(dados);
		if (error) throw new Error(error.message);
	}

	recarregar();
}
