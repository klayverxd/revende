"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { avisarSite } from "@/lib/vitrine/avisar-site";
import { validar, zTexto, zTextoOmitivel, zUuid } from "@/lib/validacao";
import {
	DISPONIBILIDADES,
	PASSO_ORDEM,
	TEMAS_SAZONAIS,
	TIPOS_TAG,
	paraSlug,
	slugValido,
} from "@/modules/vitrine/estrutura";

/**
 * Ações da área de montagem do site.
 *
 * Toda uma começa por `validar()`: Server Action é endpoint HTTP, e o
 * formulário do navegador não protege nada. O slug nunca vem do cliente — é
 * derivado aqui do nome, com `paraSlug`, porque o CHECK do banco recusa o
 * resto e o usuário veria o erro cru do Postgres.
 */

function recarregar() {
	revalidatePath("/vitrine");
	revalidatePath("/vitrine/produtos");
	revalidatePath("/vitrine/categorias");
	revalidatePath("/vitrine/config");
	avisarSite();
}

/**
 * Deriva o slug do nome e garante que ele passa no CHECK.
 *
 * Nome que vira slug vazio ("???", só emoji) é erro do usuário, não do banco:
 * a mensagem precisa dizer isso.
 */
function slugDoNome(nome: string, oQue: string): string {
	const slug = paraSlug(nome);
	if (!slug || !slugValido(slug)) {
		throw new Error(
			`Não consegui montar um endereço a partir de "${nome}". ` +
				`Use letras ou números no nome d${oQue}.`,
		);
	}
	return slug;
}

/* ----------------------------------------------------------- categorias --- */

const schemaCategoria = z.object({
	categoria_id: zUuid.optional(),
	nome: zTexto(60),
	resumo: zTextoOmitivel(200),
	ativo: z.boolean().optional(),
});

export type EntradaCategoria = z.input<typeof schemaCategoria>;

export async function salvarCategoria(input: EntradaCategoria) {
	const dados = validar(schemaCategoria, input, "Não foi possível salvar a categoria");
	const supabase = await createClient();

	const registro = {
		nome: dados.nome,
		slug: slugDoNome(dados.nome, "a categoria"),
		resumo: dados.resumo ?? null,
		ativo: dados.ativo ?? true,
	};

	if (dados.categoria_id) {
		const { error } = await supabase
			.from("vitrine_categoria")
			.update(registro)
			.eq("categoria_id", dados.categoria_id);
		if (error) throw new Error(error.message);
	} else {
		const { data } = await supabase
			.from("vitrine_categoria")
			.select("ordem")
			.is("deleted_at", null)
			.order("ordem", { ascending: false })
			.limit(1);
		const ultima = Number(data?.[0]?.ordem ?? 0);
		const { error } = await supabase
			.from("vitrine_categoria")
			.insert({ ...registro, ordem: ultima + PASSO_ORDEM });
		if (error) throw new Error(error.message);
	}

	recarregar();
}

/**
 * A foto do nicho em "O que você procura?" (migration 041). `null` devolve
 * a escolha ao automático.
 *
 * O produto é conferido aqui, e não só pela chave estrangeira: ela aceitaria
 * o id de um produto de OUTRO workspace, e a leitura com RLS só acha os
 * deste. Precisa também estar no nicho — a view pública ignora a escolha que
 * não estiver, e gravar uma escolha que nunca aparece só confundiria.
 */
export async function definirCapaDoNicho(categoriaId: string, modeloId: string | null) {
	const dados = validar(
		z.object({ categoriaId: zUuid, modeloId: zUuid.nullable() }),
		{ categoriaId, modeloId },
		"Não foi possível escolher a foto",
	);
	const supabase = await createClient();

	if (dados.modeloId) {
		const { data: peca, error } = await supabase
			.from("modelo")
			.select("categoria_id, foto_url")
			.eq("modelo_id", dados.modeloId)
			.is("deleted_at", null)
			.maybeSingle();
		if (error) throw new Error(error.message);
		if (!peca) throw new Error("Esse produto não foi encontrado.");
		if (peca.categoria_id !== dados.categoriaId) {
			throw new Error("Esse produto não está nesta categoria.");
		}
		if (!peca.foto_url) throw new Error("Esse produto ainda não tem foto.");
	}

	const { error } = await supabase
		.from("vitrine_categoria")
		.update({ capa_modelo_id: dados.modeloId })
		.eq("categoria_id", dados.categoriaId);
	if (error) {
		if (error.message.includes("capa_modelo_id")) {
			throw new Error("Falta rodar a migration 041 no Supabase para escolher a foto.");
		}
		throw new Error(error.message);
	}
	recarregar();
}

export async function excluirCategoria(categoriaId: string) {
	validar(zUuid, categoriaId, "Não foi possível excluir a categoria");
	const supabase = await createClient();

	// Soft delete, e o produto perde a categoria em vez de sumir do site.
	const { error } = await supabase
		.from("vitrine_categoria")
		.update({ deleted_at: new Date().toISOString(), ativo: false })
		.eq("categoria_id", categoriaId);
	if (error) throw new Error(error.message);

	recarregar();
}

export async function reordenarCategoria(categoriaId: string, ordem: number) {
	const dados = validar(
		z.object({ categoriaId: zUuid, ordem: z.number().finite() }),
		{ categoriaId, ordem },
		"Não foi possível mudar a ordem",
	);
	const supabase = await createClient();
	const { error } = await supabase
		.from("vitrine_categoria")
		.update({ ordem: dados.ordem })
		.eq("categoria_id", dados.categoriaId);
	if (error) throw new Error(error.message);
	recarregar();
}

/* ----------------------------------------------------------------- tags --- */

const schemaTag = z.object({
	tag_id: zUuid.optional(),
	nome: zTexto(60),
	tipo: z.enum(TIPOS_TAG),
	ativo: z.boolean().optional(),
});

export type EntradaTag = z.input<typeof schemaTag>;

export async function salvarTag(input: EntradaTag) {
	const dados = validar(schemaTag, input, "Não foi possível salvar a tag");
	const supabase = await createClient();

	const registro = {
		nome: dados.nome,
		slug: slugDoNome(dados.nome, "a tag"),
		tipo: dados.tipo,
		ativo: dados.ativo ?? true,
	};

	if (dados.tag_id) {
		const { error } = await supabase
			.from("vitrine_tag")
			.update(registro)
			.eq("tag_id", dados.tag_id);
		if (error) throw new Error(error.message);
	} else {
		const { data } = await supabase
			.from("vitrine_tag")
			.select("ordem")
			.eq("tipo", dados.tipo)
			.is("deleted_at", null)
			.order("ordem", { ascending: false })
			.limit(1);
		const ultima = Number(data?.[0]?.ordem ?? 0);
		const { error } = await supabase
			.from("vitrine_tag")
			.insert({ ...registro, ordem: ultima + PASSO_ORDEM });
		if (error) throw new Error(error.message);
	}

	recarregar();
}

export async function excluirTag(tagId: string) {
	validar(zUuid, tagId, "Não foi possível excluir a tag");
	const supabase = await createClient();
	const { error } = await supabase
		.from("vitrine_tag")
		.update({ deleted_at: new Date().toISOString(), ativo: false })
		.eq("tag_id", tagId);
	if (error) throw new Error(error.message);
	recarregar();
}

/* ------------------------------------------------------------- produtos --- */

const schemaProduto = z.object({
	modelo_id: zUuid,
	vitrine_visivel: z.boolean(),
	disponibilidade: z.enum(DISPONIBILIDADES),
	categoria_id: zUuid.nullable(),
	descricao_site: zTextoOmitivel(1200),
	prazo_producao: zTextoOmitivel(60),
	medidas: zTextoOmitivel(60),
	personalizavel: z.boolean(),
	destaque: z.boolean(),
	atacado: z.boolean(),
	tags: z.array(zUuid).max(20, "São muitas tags num produto só"),
});

export type EntradaProduto = z.input<typeof schemaProduto>;

/**
 * Salva o que um produto precisa para aparecer no site.
 *
 * O slug é gerado na primeira vez e **nunca mais muda**: ele já pode estar
 * num link mandado pelo WhatsApp, e trocar o endereço de um produto que
 * vende é quebrar o link de quem ia comprar.
 */
export async function salvarProdutoVitrine(input: EntradaProduto) {
	const dados = validar(schemaProduto, input, "Não foi possível salvar o produto");
	const supabase = await createClient();

	const { data: atual, error: erroLeitura } = await supabase
		.from("modelo")
		.select("nome, slug")
		.eq("modelo_id", dados.modelo_id)
		.single();
	if (erroLeitura) throw new Error(erroLeitura.message);

	let slug = (atual?.slug as string | null) ?? null;
	if (!slug) {
		const base = slugDoNome((atual?.nome as string) ?? "produto", "o produto");
		const { data: usados } = await supabase
			.from("modelo")
			.select("slug")
			.is("deleted_at", null)
			.not("slug", "is", null);
		const tomados = new Set((usados ?? []).map(u => u.slug as string));
		slug = base;
		for (let n = 2; tomados.has(slug) && n < 1000; n++) slug = `${base}-${n}`;
	}

	const { error } = await supabase
		.from("modelo")
		.update({
			vitrine_visivel: dados.vitrine_visivel,
			disponibilidade: dados.disponibilidade,
			categoria_id: dados.categoria_id,
			slug,
			descricao_site: dados.descricao_site ?? null,
			prazo_producao: dados.prazo_producao ?? null,
			medidas: dados.medidas ?? null,
			personalizavel: dados.personalizavel,
			destaque: dados.destaque,
			atacado: dados.atacado,
		})
		.eq("modelo_id", dados.modelo_id);
	if (error) throw new Error(error.message);

	// As tags são substituídas em bloco: é o que a tela edita.
	const { error: erroApaga } = await supabase
		.from("modelo_tag")
		.delete()
		.eq("modelo_id", dados.modelo_id);
	if (erroApaga) throw new Error(erroApaga.message);

	if (dados.tags.length > 0) {
		const { error: erroInsere } = await supabase
			.from("modelo_tag")
			.insert(dados.tags.map(tag_id => ({ modelo_id: dados.modelo_id, tag_id })));
		if (erroInsere) throw new Error(erroInsere.message);
	}

	recarregar();
}

/** Atalho da listagem: ligar e desligar o produto do site num toque. */
export async function alternarVisivel(modeloId: string, visivel: boolean) {
	const dados = validar(
		z.object({ modeloId: zUuid, visivel: z.boolean() }),
		{ modeloId, visivel },
		"Não foi possível mudar a visibilidade",
	);
	const supabase = await createClient();

	// Visível sem slug não aparece na view pública: gera agora, se faltar.
	if (dados.visivel) {
		const { data } = await supabase
			.from("modelo")
			.select("nome, slug")
			.eq("modelo_id", dados.modeloId)
			.single();
		if (data && !data.slug) {
			await salvarSlug(dados.modeloId, (data.nome as string) ?? "produto");
		}
	}

	const { error } = await supabase
		.from("modelo")
		.update({ vitrine_visivel: dados.visivel })
		.eq("modelo_id", dados.modeloId);
	if (error) throw new Error(error.message);

	recarregar();
}

async function salvarSlug(modeloId: string, nome: string) {
	const supabase = await createClient();
	const base = slugDoNome(nome, "o produto");
	const { data: usados } = await supabase
		.from("modelo")
		.select("slug")
		.is("deleted_at", null)
		.not("slug", "is", null);
	const tomados = new Set((usados ?? []).map(u => u.slug as string));
	let slug = base;
	for (let n = 2; tomados.has(slug) && n < 1000; n++) slug = `${base}-${n}`;
	await supabase.from("modelo").update({ slug }).eq("modelo_id", modeloId);
}

/**
 * Edição direta na linha da listagem.
 *
 * Marcar vinte produtos, um a um, abrindo e fechando um painel, é o tipo de
 * trabalho que faz ninguém marcar nenhum. Estas três ações existem para a
 * tabela poder ser preenchida sem abrir nada — cada uma grava um campo só.
 */
export async function definirCategoria(modeloId: string, categoriaId: string | null) {
	const dados = validar(
		z.object({ modeloId: zUuid, categoriaId: zUuid.nullable() }),
		{ modeloId, categoriaId },
		"Não foi possível mudar a categoria",
	);
	const supabase = await createClient();
	const { error } = await supabase
		.from("modelo")
		.update({ categoria_id: dados.categoriaId })
		.eq("modelo_id", dados.modeloId);
	if (error) throw new Error(error.message);
	recarregar();
}

/**
 * O destaque da página inicial, direto na linha.
 *
 * Ele morava só dentro do painel do produto, com outro nome, e o usuário
 * não o achou (2026-12-20): a estrela na linha é o mesmo campo, à vista.
 */
export async function alternarDestaque(modeloId: string, destaque: boolean) {
	const dados = validar(
		z.object({ modeloId: zUuid, destaque: z.boolean() }),
		{ modeloId, destaque },
		"Não foi possível mudar o destaque",
	);
	const supabase = await createClient();
	const { error } = await supabase
		.from("modelo")
		.update({ destaque: dados.destaque })
		.eq("modelo_id", dados.modeloId);
	if (error) throw new Error(error.message);
	recarregar();
}

export async function definirDisponibilidade(modeloId: string, disponibilidade: string) {
	const dados = validar(
		z.object({ modeloId: zUuid, disponibilidade: z.enum(DISPONIBILIDADES) }),
		{ modeloId, disponibilidade },
		"Não foi possível mudar o prazo",
	);
	const supabase = await createClient();
	const { error } = await supabase
		.from("modelo")
		.update({ disponibilidade: dados.disponibilidade })
		.eq("modelo_id", dados.modeloId);
	if (error) throw new Error(error.message);
	recarregar();
}

/**
 * O preço de varejo e o de promoção, na faixa de uma unidade.
 *
 * São duas linhas de `modelo_preco`, não duas colunas: o preço é histórico e
 * uma promoção que acaba não pode apagar o preço cheio. Promoção vazia
 * desativa a linha em vez de apagá-la — um pedido antigo ainda aponta para ela.
 */
export async function definirPrecoVitrine(
	modeloId: string,
	preco: number | null,
	precoPromo: number | null,
) {
	const dados = validar(
		z
			.object({
				modeloId: zUuid,
				preco: z.number().min(0).max(1_000_000).nullable(),
				precoPromo: z.number().min(0).max(1_000_000).nullable(),
			})
			.refine(v => v.precoPromo === null || v.preco === null || v.precoPromo < v.preco, {
				message: "A promoção precisa ser menor que o preço cheio.",
				path: ["precoPromo"],
			}),
		{ modeloId, preco, precoPromo },
		"Não foi possível salvar o preço",
	);

	const supabase = await createClient();

	const { data: existentes, error: erroLeitura } = await supabase
		.from("modelo_preco")
		.select("preco_id, eh_promocao, quantidade_minima")
		.eq("modelo_id", dados.modeloId)
		.is("deleted_at", null)
		.lte("quantidade_minima", 1);
	if (erroLeitura) throw new Error(erroLeitura.message);

	for (const [promo, valor] of [
		[false, dados.preco],
		[true, dados.precoPromo],
	] as const) {
		const atual = (existentes ?? []).find(e => Boolean(e.eh_promocao) === promo);

		if (valor === null) {
			if (atual) {
				const { error } = await supabase
					.from("modelo_preco")
					.update({ ativo: false })
					.eq("preco_id", atual.preco_id);
				if (error) throw new Error(error.message);
			}
			continue;
		}

		if (atual) {
			const { error } = await supabase
				.from("modelo_preco")
				.update({ preco: valor, ativo: true })
				.eq("preco_id", atual.preco_id);
			if (error) throw new Error(error.message);
		} else {
			const { error } = await supabase.from("modelo_preco").insert({
				modelo_id: dados.modeloId,
				rotulo: promo ? "Promoção" : "Varejo",
				quantidade_minima: 1,
				preco: valor,
				eh_promocao: promo,
				ativo: true,
			});
			if (error) throw new Error(error.message);
		}
	}

	recarregar();
}

/* --------------------------------------------------------------- seções --- */

const schemaSecao = z.object({
	secao_id: zUuid.optional(),
	titulo: zTexto(80),
	subtitulo: zTextoOmitivel(200),
	chamada: zTexto(40),
	tema: z.enum(TEMAS_SAZONAIS),
	ativo: z.boolean().optional(),
	filtro_categoria_id: zUuid.nullable().optional(),
	filtro_tag_id: zUuid.nullable().optional(),
	filtro_disponibilidade: z.enum(DISPONIBILIDADES).nullable().optional(),
	filtro_personalizavel: z.boolean().optional(),
});

export type EntradaSecao = z.input<typeof schemaSecao>;

/** O banco recusa tema que a 043 ainda não liberou: diz o que falta. */
function erroDaSecao(mensagem: string): Error {
	if (mensagem.includes("vitrine_secao_tema_check")) {
		return new Error("Falta rodar a migration 043 no Supabase para usar este tema.");
	}
	return new Error(mensagem);
}

export async function salvarSecao(input: EntradaSecao) {
	const dados = validar(schemaSecao, input, "Não foi possível salvar a seção");
	const supabase = await createClient();

	const registro = {
		titulo: dados.titulo,
		subtitulo: dados.subtitulo ?? null,
		chamada: dados.chamada,
		tema: dados.tema,
		ativo: dados.ativo ?? true,
		filtro_categoria_id: dados.filtro_categoria_id ?? null,
		filtro_tag_id: dados.filtro_tag_id ?? null,
		filtro_disponibilidade: dados.filtro_disponibilidade ?? null,
		filtro_personalizavel: dados.filtro_personalizavel ?? false,
	};

	if (dados.secao_id) {
		const { error } = await supabase
			.from("vitrine_secao")
			.update(registro)
			.eq("secao_id", dados.secao_id);
		if (error) throw erroDaSecao(error.message);
	} else {
		const { data } = await supabase
			.from("vitrine_secao")
			.select("ordem")
			.is("deleted_at", null)
			.order("ordem", { ascending: false })
			.limit(1);
		const ultima = Number(data?.[0]?.ordem ?? 0);
		const { error } = await supabase
			.from("vitrine_secao")
			.insert({ ...registro, ordem: ultima + PASSO_ORDEM });
		if (error) throw erroDaSecao(error.message);
	}

	recarregar();
}

export async function excluirSecao(secaoId: string) {
	validar(zUuid, secaoId, "Não foi possível excluir a seção");
	const supabase = await createClient();
	const { error } = await supabase
		.from("vitrine_secao")
		.update({ deleted_at: new Date().toISOString(), ativo: false })
		.eq("secao_id", secaoId);
	if (error) throw new Error(error.message);
	recarregar();
}

export async function reordenarSecao(secaoId: string, ordem: number) {
	const dados = validar(
		z.object({ secaoId: zUuid, ordem: z.number().finite() }),
		{ secaoId, ordem },
		"Não foi possível mudar a ordem",
	);
	const supabase = await createClient();
	const { error } = await supabase
		.from("vitrine_secao")
		.update({ ordem: dados.ordem })
		.eq("secao_id", dados.secaoId);
	if (error) throw new Error(error.message);
	recarregar();
}

/**
 * Define quais produtos a seção mostra e em que ordem.
 *
 * Substitui a lista inteira: é o que a tela edita, e tentar reconciliar
 * item a item só criaria estados intermediários para dar errado.
 */
export async function definirProdutosSecao(secaoId: string, modeloIds: string[]) {
	const dados = validar(
		z.object({
			secaoId: zUuid,
			modeloIds: z.array(zUuid).max(40, "São produtos demais numa seção só"),
		}),
		{ secaoId, modeloIds },
		"Não foi possível salvar os produtos da seção",
	);
	const supabase = await createClient();

	const { error: erroApaga } = await supabase
		.from("vitrine_secao_item")
		.delete()
		.eq("secao_id", dados.secaoId);
	if (erroApaga) throw new Error(erroApaga.message);

	if (dados.modeloIds.length > 0) {
		const { error } = await supabase.from("vitrine_secao_item").insert(
			dados.modeloIds.map((modelo_id, i) => ({
				secao_id: dados.secaoId,
				modelo_id,
				ordem: (i + 1) * PASSO_ORDEM,
			})),
		);
		if (error) throw new Error(error.message);
	}

	recarregar();
}

/* --------------------------------------------------------------- config --- */

const schemaConfig = z.object({
	config_id: zUuid.nullable().optional(),
	loja_slug: zTexto(40),
	whatsapp: zTextoOmitivel(20),
	instagram: zTextoOmitivel(80),
	publicado: z.boolean(),
});

export type EntradaConfig = z.input<typeof schemaConfig>;

export async function salvarConfig(input: EntradaConfig) {
	const dados = validar(schemaConfig, input, "Não foi possível salvar a configuração");
	const supabase = await createClient();

	// Só dígitos: o CHECK do banco recusa "(27) 99999-9999", e quem digita o
	// número quase sempre digita com máscara.
	const whats = dados.whatsapp ? dados.whatsapp.replace(/\D/g, "") : null;
	if (whats && (whats.length < 10 || whats.length > 15)) {
		throw new Error("O WhatsApp precisa ter entre 10 e 15 dígitos, com DDI e DDD.");
	}

	const registro = {
		loja_slug: slugDoNome(dados.loja_slug, "a loja"),
		whatsapp: whats,
		instagram: dados.instagram ?? null,
		publicado: dados.publicado,
	};

	if (dados.config_id) {
		const { error } = await supabase
			.from("vitrine_config")
			.update(registro)
			.eq("config_id", dados.config_id);
		if (error) throw new Error(error.message);
	} else {
		const { error } = await supabase.from("vitrine_config").insert(registro);
		if (error) throw new Error(error.message);
	}

	recarregar();
}
