"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { avisarSite } from "@/lib/vitrine/avisar-site";
import { validar, zTexto, zTextoOmitivel, zUuid } from "@/lib/validacao";
import { proximoNumero, STATUS_COMPRA } from "@/modules/filamento/estoque";
import { NATUREZAS, problemaDasCores } from "@/modules/filamento/natureza";

/**
 * Ações do controle de filamentos.
 *
 * Toda uma começa por `validar()`: Server Action é endpoint HTTP, e o
 * formulário do navegador não protege nada.
 *
 * Duas regras atravessam quase tudo aqui:
 *
 *  1. **Peso que muda vira pesagem.** Qualquer ajuste grava uma linha em
 *     `filamento_pesagem`. É o que permite ver o ritmo de consumo de uma cor,
 *     e é de graça: a planilha perdia o peso de ontem toda vez.
 *  2. **Nº não se reaproveita.** O próximo número olha os rolos acabados
 *     também — o número está escrito na etiqueta do carretel, e dois rolos com
 *     a mesma etiqueta tornam o histórico inútil.
 */

const BASE = "/insumos/filamentos";

function recarregar() {
	revalidatePath(BASE);
	revalidatePath(`${BASE}/compras`);
	revalidatePath(`${BASE}/comprar`);
	revalidatePath(`${BASE}/historico`);
	revalidatePath(`${BASE}/marcas`);
	revalidatePath(`${BASE}/config`);
	avisarSite();
}

const zGramas = z
	.number()
	.int("As gramas precisam ser um número inteiro")
	.min(0, "As gramas não podem ser negativas")
	.max(20000, "Gramas fora da faixa aceitável");

const zData = z
	.string()
	.regex(/^\d{4}-\d{2}-\d{2}$/, "Data deve estar no formato AAAA-MM-DD");

async function numerosUsados(): Promise<number[]> {
	const supabase = await createClient();
	// Inclui os acabados de propósito: o Nº não volta a ser usado.
	const { data, error } = await supabase
		.from("filamento_rolo")
		.select("numero")
		.is("deleted_at", null);
	if (error) throw new Error(error.message);
	return (data ?? []).map(r => Number(r.numero));
}

/** Toda mudança de peso deixa rastro. Falhar aqui não desfaz a baixa. */
async function registrarPesagem(roloId: string, gramas: number, origem: string) {
	const supabase = await createClient();
	await supabase.from("filamento_pesagem").insert({
		rolo_id: roloId,
		gramas,
		origem,
	});
}

/* ----------------------------------------------------------------- rolos --- */

const schemaRolo = z.object({
	tipo_id: zUuid,
	tom_id: zUuid,
	marca_id: zUuid,
	gramas: zGramas,
	quantidade: z
		.number()
		.int()
		.min(1, "No mínimo um rolo")
		.max(50, "Cadastre no máximo 50 rolos de uma vez"),
	observacao: zTextoOmitivel(300),
});

export type EntradaRolo = z.input<typeof schemaRolo>;

/**
 * Cadastra um ou vários rolos iguais, sem compra registrada antes.
 *
 * `quantidade` existe porque é assim que um rolo chega: três iguais na mesma
 * caixa. Cadastrar um e clicar em "duplicar" duas vezes dá o mesmo resultado
 * com o triplo dos toques.
 */
export async function criarRolos(input: EntradaRolo) {
	const dados = validar(schemaRolo, input, "Não foi possível cadastrar o rolo");
	const supabase = await createClient();

	const usados = await numerosUsados();
	let proximo = proximoNumero(usados);

	const novos = Array.from({ length: dados.quantidade }, () => ({
		numero: proximo++,
		tipo_id: dados.tipo_id,
		tom_id: dados.tom_id,
		marca_id: dados.marca_id,
		gramas: dados.gramas,
		status: "ATIVO" as const,
		observacao: dados.observacao ?? null,
	}));

	const { data, error } = await supabase
		.from("filamento_rolo")
		.insert(novos)
		.select("rolo_id, gramas");
	if (error) throw new Error(error.message);

	for (const r of data ?? []) {
		await registrarPesagem(r.rolo_id as string, Number(r.gramas), "MANUAL");
	}

	recarregar();
}

/**
 * Define as gramas restantes de um rolo.
 *
 * `delta` é o atalho do lado da impressora (−50 g, −100 g); `gramas` é o peso
 * medido. Os dois caem aqui para a pesagem ser registrada de um jeito só.
 */
export async function ajustarPeso(
	roloId: string,
	alvo: { gramas?: number; delta?: number },
) {
	const dados = validar(
		z.object({
			roloId: zUuid,
			gramas: zGramas.optional(),
			delta: z.number().int().min(-20000).max(20000).optional(),
		}),
		{ roloId, ...alvo },
		"Não foi possível ajustar o peso",
	);
	if (dados.gramas === undefined && dados.delta === undefined) {
		throw new Error("Informe o peso ou quanto tirar.");
	}

	const supabase = await createClient();
	const { data: atual, error: erroLeitura } = await supabase
		.from("filamento_rolo")
		.select("gramas, status")
		.eq("rolo_id", dados.roloId)
		.single();
	if (erroLeitura) throw new Error(erroLeitura.message);
	if (atual.status !== "ATIVO") {
		throw new Error("Este rolo já acabou. Reabra antes de mudar o peso.");
	}

	// Nunca abaixo de zero: o CHECK do banco recusaria, e o usuário veria o
	// erro cru do Postgres por ter clicado em −100 g num rolo com 40 g.
	const novo =
		dados.gramas !== undefined
			? dados.gramas
			: Math.max(0, Number(atual.gramas) + (dados.delta ?? 0));

	const { error } = await supabase
		.from("filamento_rolo")
		.update({ gramas: novo })
		.eq("rolo_id", dados.roloId);
	if (error) throw new Error(error.message);

	await registrarPesagem(
		dados.roloId,
		novo,
		dados.delta !== undefined ? "BAIXA_RAPIDA" : "MANUAL",
	);
	recarregar();
}

/**
 * Dá baixa: o rolo acabou, e acabou com 0 g.
 *
 * O número que o estoque mostrava na hora da baixa **não é guardado**. Ele
 * não é sobra — é o erro da estimativa — e registrá-lo com nome de sobra faria
 * a tela dizer que se joga filamento fora, o que não acontece. A pesagem de 0
 * entra no histórico, e a anterior continua lá para quem quiser comparar.
 */
export async function baixarRolo(roloId: string, dataFim: string, observacao?: string) {
	const dados = validar(
		z.object({
			roloId: zUuid,
			dataFim: zData,
			observacao: zTextoOmitivel(300),
		}),
		{ roloId, dataFim, observacao },
		"Não foi possível dar baixa",
	);

	const supabase = await createClient();
	const { error } = await supabase
		.from("filamento_rolo")
		.update({
			status: "ACABADO",
			data_fim: dados.dataFim,
			gramas: 0,
			observacao: dados.observacao ?? null,
		})
		.eq("rolo_id", dados.roloId);
	if (error) throw new Error(error.message);

	await registrarPesagem(dados.roloId, 0, "MANUAL");
	recarregar();
}

/**
 * Desfaz uma baixa feita por engano.
 *
 * O peso volta do **histórico de pesagens**: a última leitura acima de zero
 * antes da baixa. É para isso que o histórico serve — e é o que torna
 * desnecessária uma coluna só para lembrar o peso de antes.
 */
export async function reabrirRolo(roloId: string) {
	validar(zUuid, roloId, "Não foi possível reabrir o rolo");
	const supabase = await createClient();

	const { data: anterior } = await supabase
		.from("filamento_pesagem")
		.select("gramas")
		.eq("rolo_id", roloId)
		.gt("gramas", 0)
		.order("created_at", { ascending: false })
		.limit(1);

	const { error } = await supabase
		.from("filamento_rolo")
		.update({
			status: "ATIVO",
			data_fim: null,
			// Sem pesagem anterior (rolo que veio da importação), volta zerado:
			// é mais honesto do que inventar um peso, e a tela pede o ajuste.
			gramas: Number(anterior?.[0]?.gramas ?? 0),
		})
		.eq("rolo_id", roloId);
	if (error) throw new Error(error.message);
	recarregar();
}

/** Corrige tipo, tom, marca ou observação de um rolo já cadastrado. */
export async function corrigirRolo(input: {
	rolo_id: string;
	tipo_id: string;
	tom_id: string;
	marca_id: string;
	observacao?: string | null;
}) {
	const dados = validar(
		z.object({
			rolo_id: zUuid,
			tipo_id: zUuid,
			tom_id: zUuid,
			marca_id: zUuid,
			observacao: zTextoOmitivel(300),
		}),
		input,
		"Não foi possível corrigir o rolo",
	);

	const supabase = await createClient();
	const { error } = await supabase
		.from("filamento_rolo")
		.update({
			tipo_id: dados.tipo_id,
			tom_id: dados.tom_id,
			marca_id: dados.marca_id,
			observacao: dados.observacao ?? null,
		})
		.eq("rolo_id", dados.rolo_id);
	if (error) throw new Error(error.message);
	recarregar();
}

/** Cadastro errado: some da lista, mas o Nº não volta a ser usado. */
export async function excluirRolo(roloId: string) {
	validar(zUuid, roloId, "Não foi possível excluir o rolo");
	const supabase = await createClient();
	const { error } = await supabase
		.from("filamento_rolo")
		.update({ deleted_at: new Date().toISOString() })
		.eq("rolo_id", roloId);
	if (error) throw new Error(error.message);
	recarregar();
}

/* --------------------------------------------------------------- compras --- */

const schemaCompra = z
	.object({
		compra_id: zUuid.optional(),
		tipo_id: zUuid,
		/** Vazio só em compra de outlet: a cor se descobre quando o pacote chega. */
		tom_id: zUuid.nullable().optional(),
		/** Compra de outlet (migration 039). */
		outlet: z.boolean().optional(),
		marca_id: zUuid,
		rolos: z.number().int().min(1, "No mínimo um rolo").max(200),
		gramas_por_rolo: zGramas.refine(v => v > 0, "Informe as gramas por rolo"),
		data_compra: zData.nullable().optional(),
		previsao: zData.nullable().optional(),
		loja: zTextoOmitivel(80),
		valor_pago: z.number().min(0).max(1_000_000).nullable().optional(),
		status: z.enum(STATUS_COMPRA).optional(),
		observacao: zTextoOmitivel(300),
	})
	.refine(c => Boolean(c.tom_id) || c.outlet === true, {
		message: "Escolha a cor. Só compra de outlet entra sem cor.",
		path: ["tom_id"],
	});

export type EntradaCompra = z.input<typeof schemaCompra>;

export async function salvarCompra(input: EntradaCompra) {
	const dados = validar(schemaCompra, input, "Não foi possível salvar a compra");
	const supabase = await createClient();

	const registro = {
		tipo_id: dados.tipo_id,
		tom_id: dados.tom_id ?? null,
		// Só escreve a coluna da 039 quando é outlet: a compra comum continua
		// gravando num banco que ainda não tem a migration.
		...(dados.outlet ? { outlet: true } : {}),
		marca_id: dados.marca_id,
		rolos: dados.rolos,
		gramas_por_rolo: dados.gramas_por_rolo,
		data_compra: dados.data_compra ?? null,
		previsao: dados.previsao ?? null,
		loja: dados.loja ?? null,
		valor_pago: dados.valor_pago ?? null,
		status: dados.status ?? "COMPRADO",
		observacao: dados.observacao ?? null,
	};

	if (dados.compra_id) {
		const { error } = await supabase
			.from("filamento_compra")
			.update(registro)
			.eq("compra_id", dados.compra_id);
		if (error) throw new Error(error.message);
	} else {
		const { error } = await supabase.from("filamento_compra").insert(registro);
		if (error) throw new Error(error.message);
	}

	recarregar();
}

export async function mudarStatusCompra(compraId: string, status: string) {
	const dados = validar(
		z.object({ compraId: zUuid, status: z.enum(STATUS_COMPRA) }),
		{ compraId, status },
		"Não foi possível mudar o status",
	);
	const supabase = await createClient();
	const { error } = await supabase
		.from("filamento_compra")
		.update({ status: dados.status })
		.eq("compra_id", dados.compraId);
	if (error) throw new Error(error.message);
	recarregar();
}

/**
 * A compra chegou: vira rolo no estoque.
 *
 * `rolosRecebidos` pode ser diferente do que foi registrado — a planilha já
 * recebeu 2 rolos de uma compra lançada com 1, e isso acontece mesmo. A tela
 * avisa da diferença; aqui ela é aceita, porque o que está na prateleira é o
 * que vale.
 *
 * **Compra de outlet chega sem cor** (migration 039): a cor só se descobre
 * ao abrir o pacote. Aí `corQueChegou` diz qual é — uma cor de outlet já
 * cadastrada ou uma nova, que nasce aqui como OUTLET — e o tom é gravado na
 * compra, para o histórico dizer o que veio.
 */
export async function receberCompra(
	compraId: string,
	rolosRecebidos: number,
	corQueChegou?: CorQueChegou,
) {
	const dados = validar(
		z.object({
			compraId: zUuid,
			rolosRecebidos: z
				.number()
				.int()
				.min(1, "Recebeu pelo menos um rolo?")
				.max(200, "São rolos demais numa compra só"),
			corQueChegou: z
				.object({
					tom_id: zUuid.optional(),
					nova: z
						.object({ grupo_id: zUuid, nome: zTexto(60), cor_hex: zHex })
						.optional(),
				})
				.refine(c => Boolean(c.tom_id) !== Boolean(c.nova), "Diga qual cor chegou")
				.optional(),
		}),
		{ compraId, rolosRecebidos, corQueChegou },
		"Não foi possível receber a compra",
	);

	const supabase = await createClient();
	const { data: compra, error: erroLeitura } = await supabase
		.from("filamento_compra")
		.select("tipo_id, tom_id, marca_id, gramas_por_rolo, status")
		.eq("compra_id", dados.compraId)
		.single();
	if (erroLeitura) throw new Error(erroLeitura.message);
	if (compra.status === "RECEBIDO") {
		throw new Error("Esta compra já foi recebida.");
	}

	const semCor = !compra.tom_id;
	let tomId = (compra.tom_id as string | null) ?? null;
	if (!tomId) {
		const cor = dados.corQueChegou;
		if (!cor) throw new Error("Esta compra é de outlet: diga qual cor chegou.");
		tomId = cor.tom_id ?? (await criarTomOutlet(cor.nova!));
	}

	const usados = await numerosUsados();
	let proximo = proximoNumero(usados);

	const novos = Array.from({ length: dados.rolosRecebidos }, () => ({
		numero: proximo++,
		tipo_id: compra.tipo_id as string,
		tom_id: tomId,
		marca_id: compra.marca_id as string,
		gramas: Number(compra.gramas_por_rolo),
		status: "ATIVO" as const,
		compra_id: dados.compraId,
	}));

	const { data: criados, error } = await supabase
		.from("filamento_rolo")
		.insert(novos)
		.select("rolo_id, gramas");
	if (error) throw new Error(error.message);

	for (const r of criados ?? []) {
		await registrarPesagem(r.rolo_id as string, Number(r.gramas), "MANUAL");
	}

	const { error: erroCompra } = await supabase
		.from("filamento_compra")
		.update({
			status: "RECEBIDO",
			recebida_em: new Date().toISOString().slice(0, 10),
			rolos: dados.rolosRecebidos,
			...(semCor ? { tom_id: tomId } : {}),
		})
		.eq("compra_id", dados.compraId);
	if (erroCompra) throw new Error(erroCompra.message);

	recarregar();
}

/** A cor que chegou numa compra de outlet: uma já cadastrada, ou uma nova. */
export type CorQueChegou = {
	tom_id?: string;
	nova?: { grupo_id: string; nome: string; cor_hex?: string | null };
};

/** Cada outlet que chega é uma cor nova, e nasce marcada como OUTLET. */
async function criarTomOutlet(nova: {
	grupo_id: string;
	nome: string;
	cor_hex?: string | null;
}): Promise<string> {
	const supabase = await createClient();
	const { data: ultimo } = await supabase
		.from("filamento_tom")
		.select("ordem")
		.eq("grupo_id", nova.grupo_id)
		.is("deleted_at", null)
		.order("ordem", { ascending: false })
		.limit(1);
	const { data, error } = await supabase
		.from("filamento_tom")
		.insert({
			grupo_id: nova.grupo_id,
			nome: nova.nome,
			cor_hex: nova.cor_hex ?? null,
			natureza: "OUTLET",
			ordem: Number(ultimo?.[0]?.ordem ?? 0) + 1,
			ativo: true,
		})
		.select("tom_id")
		.single();
	if (error) {
		if (error.code === "23505") {
			throw new Error(`Já existe uma cor chamada "${nova.nome}". Dê outro nome a esta.`);
		}
		throw new Error(error.message);
	}
	return data.tom_id as string;
}

export async function excluirCompra(compraId: string) {
	validar(zUuid, compraId, "Não foi possível excluir a compra");
	const supabase = await createClient();
	const { error } = await supabase
		.from("filamento_compra")
		.update({ deleted_at: new Date().toISOString() })
		.eq("compra_id", compraId);
	if (error) throw new Error(error.message);
	recarregar();
}

/* --------------------------------------------------------------- marcas --- */

const schemaMarca = z.object({
	marca_id: zUuid.optional(),
	nome: zTexto(60),
	peso_carretel_g: z.number().int().min(0).max(2000).nullable().optional(),
	ativo: z.boolean().optional(),
});

export type EntradaMarca = z.input<typeof schemaMarca>;

export async function salvarMarca(input: EntradaMarca) {
	const dados = validar(schemaMarca, input, "Não foi possível salvar a marca");
	const supabase = await createClient();

	const registro = {
		nome: dados.nome,
		peso_carretel_g: dados.peso_carretel_g ?? null,
		ativo: dados.ativo ?? true,
	};

	if (dados.marca_id) {
		const { error } = await supabase
			.from("filamento_marca")
			.update(registro)
			.eq("marca_id", dados.marca_id);
		if (error) throw new Error(error.message);
	} else {
		const { error } = await supabase.from("filamento_marca").insert(registro);
		if (error) throw new Error(error.message);
	}

	recarregar();
}

export async function excluirMarca(marcaId: string) {
	validar(zUuid, marcaId, "Não foi possível excluir a marca");
	const supabase = await createClient();

	// Marca com rolo não some: a referência é NOT NULL e, mesmo que não fosse,
	// um rolo sem marca não diz nada a quem está com ele na mão.
	const { count } = await supabase
		.from("filamento_rolo")
		.select("rolo_id", { count: "exact", head: true })
		.eq("marca_id", marcaId)
		.is("deleted_at", null);
	if ((count ?? 0) > 0) {
		throw new Error(
			`Esta marca está em ${count} rolo(s). Desative-a em vez de excluir — ` +
				"ela some das listas novas e continua no histórico.",
		);
	}

	const { error } = await supabase
		.from("filamento_marca")
		.update({ deleted_at: new Date().toISOString(), ativo: false })
		.eq("marca_id", marcaId);
	if (error) throw new Error(error.message);
	recarregar();
}

/* ----------------------------------------------------------- cores e tons --- */

/** Hex de 6 dígitos, ou vazio — que significa "não tem esta cor". */
const zHex = z
	.string()
	.trim()
	.regex(/^(#[0-9A-Fa-f]{6})?$/, "A cor precisa ser um hex tipo #1E63C8")
	.transform(v => (v === "" ? null : v))
	.nullable()
	.optional();

const schemaTom = z
	.object({
		tom_id: zUuid.optional(),
		grupo_id: zUuid,
		nome: zTexto(60),
		cor_hex: zHex,
		cor_hex2: zHex,
		cor_hex3: zHex,
		/** Lisa, outlet, bicolor ou degradê. Só vem quando a 039 está no banco. */
		natureza: z.enum(NATUREZAS).optional(),
		ordem: z.number().finite().optional(),
		ativo: z.boolean().optional(),
	})
	.superRefine((t, ctx) => {
		if (!t.natureza) return;
		const problema = problemaDasCores(t.natureza, t.cor_hex, t.cor_hex2, t.cor_hex3);
		if (problema) ctx.addIssue({ code: "custom", message: problema, path: ["cor_hex2"] });
	});

export type EntradaTom = z.input<typeof schemaTom>;

export async function salvarTom(input: EntradaTom) {
	const dados = validar(schemaTom, input, "Não foi possível salvar o tom");
	const supabase = await createClient();
	// A coluna da 039 só é escrita quando a tela a mandou — sem a migration a
	// tela não oferece a escolha, e o tom continua salvando.
	const natureza = dados.natureza ? { natureza: dados.natureza } : {};

	if (dados.tom_id) {
		const { error } = await supabase
			.from("filamento_tom")
			.update({
				grupo_id: dados.grupo_id,
				nome: dados.nome,
				cor_hex: dados.cor_hex ?? null,
				cor_hex2: dados.cor_hex2 ?? null,
				cor_hex3: dados.cor_hex3 ?? null,
				...natureza,
				ativo: dados.ativo ?? true,
				...(dados.ordem !== undefined ? { ordem: dados.ordem } : {}),
			})
			.eq("tom_id", dados.tom_id);
		if (error) throw new Error(error.message);
	} else {
		// Novo tom entra no fim do grupo: quem cadastra sabe a cor, não a
		// posição dela na escala de claro a escuro.
		const { data } = await supabase
			.from("filamento_tom")
			.select("ordem")
			.eq("grupo_id", dados.grupo_id)
			.is("deleted_at", null)
			.order("ordem", { ascending: false })
			.limit(1);
		const { error } = await supabase.from("filamento_tom").insert({
			grupo_id: dados.grupo_id,
			nome: dados.nome,
			cor_hex: dados.cor_hex ?? null,
			cor_hex2: dados.cor_hex2 ?? null,
			cor_hex3: dados.cor_hex3 ?? null,
			...natureza,
			ordem: Number(data?.[0]?.ordem ?? 0) + 1,
			ativo: true,
		});
		if (error) throw new Error(error.message);
	}

	recarregar();
}

const schemaGrupo = z.object({
	grupo_id: zUuid.optional(),
	nome: zTexto(40),
	cor_hex: z
		.string()
		.regex(/^#[0-9A-Fa-f]{6}$/, "A cor precisa ser um hex tipo #1E63C8"),
	cor_hex2: zHex,
	cor_hex3: zHex,
	ordem: z.number().finite().optional(),
	ativo: z.boolean().optional(),
});

export type EntradaGrupo = z.input<typeof schemaGrupo>;

export async function salvarGrupo(input: EntradaGrupo) {
	const dados = validar(schemaGrupo, input, "Não foi possível salvar o grupo");
	const supabase = await createClient();

	if (dados.grupo_id) {
		const { error } = await supabase
			.from("filamento_grupo_cor")
			.update({
				nome: dados.nome,
				cor_hex: dados.cor_hex,
				cor_hex2: dados.cor_hex2 ?? null,
				cor_hex3: dados.cor_hex3 ?? null,
				ativo: dados.ativo ?? true,
				...(dados.ordem !== undefined ? { ordem: dados.ordem } : {}),
			})
			.eq("grupo_id", dados.grupo_id);
		if (error) throw new Error(error.message);
	} else {
		const { data } = await supabase
			.from("filamento_grupo_cor")
			.select("ordem")
			.is("deleted_at", null)
			.order("ordem", { ascending: false })
			.limit(1);
		const { error } = await supabase.from("filamento_grupo_cor").insert({
			nome: dados.nome,
			cor_hex: dados.cor_hex,
			cor_hex2: dados.cor_hex2 ?? null,
			cor_hex3: dados.cor_hex3 ?? null,
			ordem: Number(data?.[0]?.ordem ?? 0) + 1,
			ativo: true,
		});
		if (error) throw new Error(error.message);
	}

	recarregar();
}

/* --------------------------------------------------------------- limites --- */

export async function salvarLimites(
	configId: string | null,
	acabando: number,
	medio: number,
	compra: number,
) {
	const dados = validar(
		z
			.object({
				configId: zUuid.nullable(),
				acabando: z.number().int().min(1).max(20000),
				medio: z.number().int().min(1).max(20000),
				compra: z.number().int().min(1).max(200000),
			})
			.refine(v => v.acabando < v.medio, {
				message:
					"O limite de “acabando” precisa ser menor que o de “médio” — senão a faixa amarela não existe.",
				path: ["acabando"],
			}),
		{ configId, acabando, medio, compra },
		"Não foi possível salvar os limites",
	);

	const supabase = await createClient();
	if (dados.configId) {
		const { error } = await supabase
			.from("filamento_config")
			.update({
				limite_acabando: dados.acabando,
				limite_medio: dados.medio,
				limite_compra: dados.compra,
			})
			.eq("config_id", dados.configId);
		if (error) throw new Error(error.message);
	} else {
		const { error } = await supabase
			.from("filamento_config")
			.insert({
				limite_acabando: dados.acabando,
				limite_medio: dados.medio,
				limite_compra: dados.compra,
			});
		if (error) throw new Error(error.message);
	}

	recarregar();
}
