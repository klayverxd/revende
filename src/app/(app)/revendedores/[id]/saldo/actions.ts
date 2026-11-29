"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { arredondar } from "@/lib/format";
import {
	validar,
	zDataISO,
	zQuantidade,
	zTextoOmitivel,
	zUuid,
	zValor,
} from "@/lib/validacao";
import {
	conferirContagem,
	conferirSaldoInicial,
	deltaDoTipo,
	exigeMotivo,
	montarAcerto,
	movimentosDaConferencia,
	movimentosDoSaldoInicial,
	precoVigente,
	proximaVisitaSugerida,
	TIPOS_MOVIMENTO,
	type LinhaContagem,
	type QuemRecebe,
	type TipoMovimento,
	type Vigencia,
} from "@/modules/consignado";

/**
 * As ações do consignado centrado na loja.
 *
 * Cada uma é independente: enviar, repor, retirar, registrar perda e ajustar
 * não exigem nada antes. Era isso que o modelo por envio impedia — devolver
 * uma peça obrigava a dizer de qual envio ela tinha vindo.
 *
 * Server Action é endpoint HTTP: todas validam na primeira linha, e nenhuma
 * confia em valor de dinheiro vindo do cliente — o preço é sempre relido da
 * tabela de vigência no servidor.
 */

function hojeISO(): string {
	return new Date().toISOString().slice(0, 10);
}

function revalidar(revendedorId: string) {
	revalidatePath(`/revendedores/${revendedorId}/saldo`);
	revalidatePath(`/revendedores/${revendedorId}`);
	revalidatePath("/revendedores");
	revalidatePath("/estoque");
	revalidatePath("/financeiro");
}

async function carregarVigencias(
	supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<Vigencia[]> {
	const { data, error } = await supabase
		.from("preco_vigencia")
		.select("modelo_id, revendedor_id, preco, vigente_de")
		.is("deleted_at", null);
	if (error) throw new Error(error.message);
	return (data ?? []).map(v => ({
		modeloId: v.modelo_id as string,
		revendedorId: (v.revendedor_id as string | null) ?? null,
		preco: Number(v.preco ?? 0),
		vigenteDe: v.vigente_de as string,
	}));
}

/* ------------------------------------------------------- um movimento só --- */

const schemaMovimento = z
	.object({
		revendedorId: zUuid,
		modeloId: zUuid,
		tipo: z.enum(TIPOS_MOVIMENTO),
		quantidade: zQuantidade,
		data: zDataISO,
		motivo: zTextoOmitivel(300),
		observacao: zTextoOmitivel(500),
	})
	.refine(v => !exigeMotivo(v.tipo) || Boolean(v.motivo), {
		message: "Perda e ajuste precisam de motivo",
		path: ["motivo"],
	})
	// A VENDA nasce da conferência, como a diferença entre o esperado e o
	// contado. Lançada à mão, ela produziria um saldo que não bate com
	// contagem nenhuma e um acerto sem origem.
	.refine(v => v.tipo !== "VENDA", {
		message: "Venda não se lança à mão: ela sai da conferência",
		path: ["tipo"],
	});

export interface MovimentoInput {
	revendedorId: string;
	modeloId: string;
	tipo: TipoMovimento;
	quantidade: number;
	data?: string;
	motivo?: string;
	observacao?: string;
}

/**
 * Lança um movimento no livro.
 *
 * O preço é lido da vigência **na data do movimento** e gravado junto: é o
 * snapshot que faz um reajuste de amanhã não reescrever o acerto de hoje.
 */
export async function lancarMovimento(input: MovimentoInput) {
	const dados = validar(
		schemaMovimento,
		{ ...input, data: input.data ?? hojeISO() },
		"Não foi possível lançar o movimento",
	);

	const supabase = await createClient();
	const [vigencias, revendedorRes] = await Promise.all([
		carregarVigencias(supabase),
		supabase
			.from("revendedor")
			.select("comissao_fixa, comissao_pct")
			.eq("revendedor_id", dados.revendedorId)
			.single(),
	]);
	if (revendedorRes.error) throw new Error(revendedorRes.error.message);

	const preco = precoVigente(vigencias, dados.modeloId, dados.revendedorId, dados.data);

	const { error } = await supabase.from("loja_movimento").insert({
		revendedor_id: dados.revendedorId,
		modelo_id: dados.modeloId,
		tipo: dados.tipo,
		delta: deltaDoTipo(dados.tipo, dados.quantidade),
		data: dados.data,
		preco_unitario: preco,
		comissao_pct: revendedorRes.data?.comissao_pct ?? null,
		comissao_fixa: revendedorRes.data?.comissao_fixa ?? null,
		motivo: dados.motivo ?? null,
		observacao: dados.observacao ?? null,
	});
	if (error) throw new Error(error.message);

	revalidar(dados.revendedorId);
}

/** Vários modelos de uma vez — é como um envio ou uma retirada acontecem. */
const schemaLote = z.object({
	revendedorId: zUuid,
	tipo: z.enum(["ENVIO", "REPOSICAO", "RETIRADA"]),
	data: zDataISO,
	itens: z
		.array(z.object({ modeloId: zUuid, quantidade: zQuantidade }))
		.min(1, "Escolha ao menos um produto")
		.max(300, "Produtos demais num lançamento só"),
	observacao: zTextoOmitivel(500),
});

export async function lancarLote(input: {
	revendedorId: string;
	tipo: "ENVIO" | "REPOSICAO" | "RETIRADA";
	data?: string;
	itens: { modeloId: string; quantidade: number }[];
	observacao?: string;
}) {
	const dados = validar(
		schemaLote,
		{ ...input, data: input.data ?? hojeISO() },
		"Não foi possível lançar",
	);

	const supabase = await createClient();
	const [vigencias, revendedorRes] = await Promise.all([
		carregarVigencias(supabase),
		supabase
			.from("revendedor")
			.select("comissao_fixa, comissao_pct")
			.eq("revendedor_id", dados.revendedorId)
			.single(),
	]);
	if (revendedorRes.error) throw new Error(revendedorRes.error.message);

	const linhas = dados.itens.map(i => ({
		revendedor_id: dados.revendedorId,
		modelo_id: i.modeloId,
		tipo: dados.tipo,
		delta: deltaDoTipo(dados.tipo, i.quantidade),
		data: dados.data,
		preco_unitario: precoVigente(vigencias, i.modeloId, dados.revendedorId, dados.data),
		comissao_pct: revendedorRes.data?.comissao_pct ?? null,
		comissao_fixa: revendedorRes.data?.comissao_fixa ?? null,
		observacao: dados.observacao ?? null,
	}));

	const { error } = await supabase.from("loja_movimento").insert(linhas);
	if (error) throw new Error(error.message);

	revalidar(dados.revendedorId);
}

/* ---------------------------------------------------------- conferência --- */

const schemaConferencia = z.object({
	revendedorId: zUuid,
	data: zDataISO,
	tipo: z.enum(["INICIAL", "PRESENCIAL", "REMOTA"]),
	observacao: zTextoOmitivel(1000),
	pixRecebido: zValor.nullable().optional(),
	linhas: z
		.array(
			z.object({
				modeloId: zUuid,
				qtdContada: z.number().int().min(0).max(100_000),
				qtdPerda: z.number().int().min(0).max(100_000),
				motivoPerda: zTextoOmitivel(300),
			}),
		)
		.min(1, "Conte ao menos um produto")
		.max(500, "Produtos demais numa conferência"),
});

export interface ConferenciaInput {
	revendedorId: string;
	data?: string;
	tipo?: "INICIAL" | "PRESENCIAL" | "REMOTA";
	observacao?: string;
	/** Só faz sentido quando os clientes pagam a você. */
	pixRecebido?: number | null;
	linhas: {
		modeloId: string;
		qtdContada: number;
		qtdPerda: number;
		motivoPerda?: string;
	}[];
}

export interface ConferenciaFechada {
	conferenciaId: string;
	totalVendido: number;
	valorBruto: number;
	valorDoAcerto: number;
	vocePaga: boolean;
}

/**
 * Fecha uma conferência: conta a prateleira, descobre o que foi vendido,
 * lança os movimentos e gera o acerto.
 *
 * **O saldo esperado é recalculado aqui**, do livro, na data da visita. O que
 * o cliente mandou é só o que foi contado e o que quebrou — nunca o esperado
 * e nunca o preço. Senão bastaria um POST para inventar uma venda.
 */
export async function fecharConferencia(
	input: ConferenciaInput,
): Promise<ConferenciaFechada> {
	const dados = validar(
		schemaConferencia,
		{
			...input,
			data: input.data ?? hojeISO(),
			tipo: input.tipo ?? "PRESENCIAL",
		},
		"Não foi possível fechar a conferência",
	);

	const supabase = await createClient();

	const [movimentosRes, revendedorRes, vigencias] = await Promise.all([
		supabase
			.from("loja_movimento")
			.select("modelo_id, delta")
			.eq("revendedor_id", dados.revendedorId)
			.lte("data", dados.data)
			.is("deleted_at", null),
		supabase
			.from("revendedor")
			.select(
				"modelo_acerto, comissao_fixa, comissao_pct, valor_minimo_padrao, quem_recebe, frequencia_visita_dias",
			)
			.eq("revendedor_id", dados.revendedorId)
			.single(),
		carregarVigencias(supabase),
	]);
	if (movimentosRes.error) throw new Error(movimentosRes.error.message);
	if (revendedorRes.error) throw new Error(revendedorRes.error.message);

	const esperados = new Map<string, number>();
	for (const m of movimentosRes.data ?? []) {
		const id = m.modelo_id as string;
		esperados.set(id, (esperados.get(id) ?? 0) + Number(m.delta ?? 0));
	}

	/**
	 * A INICIAL declara o que já estava na prateleira, e por isso só vale
	 * numa loja sem nenhum movimento. Passá-la pela regra normal daria
	 * `vendidos = 0 − contado` e ela nunca fecharia.
	 */
	if (dados.tipo === "INICIAL") {
		if ((movimentosRes.data ?? []).length > 0) {
			throw new Error(
				"Esta loja já tem movimentações: o saldo de partida já existe. Faça uma conferência normal.",
			);
		}
		return fecharSaldoInicial(supabase, dados, vigencias);
	}

	const contagem: LinhaContagem[] = dados.linhas.map(l => ({
		modeloId: l.modeloId,
		saldoEsperado: esperados.get(l.modeloId) ?? 0,
		qtdContada: l.qtdContada,
		qtdPerda: l.qtdPerda,
		motivoPerda: l.motivoPerda ?? null,
		precoUnitario: precoVigente(vigencias, l.modeloId, dados.revendedorId, dados.data),
	}));

	const resultado = conferirContagem(contagem);
	if (!resultado.podeFechar) {
		const primeiro = resultado.problemas[0];
		throw new Error(
			primeiro?.problema === "VENDIDOS_NEGATIVOS"
				? "Contagem maior do que o esperado em algum produto. Revise antes de fechar: falta lançar um envio, ou uma devolução entrou duas vezes."
				: "Revise a contagem: há perda sem motivo ou quantidade inválida.",
		);
	}

	const rev = revendedorRes.data!;
	const { data: conferencia, error: erroConferencia } = await supabase
		.from("conferencia")
		.insert({
			revendedor_id: dados.revendedorId,
			data: dados.data,
			tipo: dados.tipo,
			status: "FECHADA",
			observacao: dados.observacao ?? null,
			pix_recebido: dados.pixRecebido ?? null,
		})
		.select("conferencia_id")
		.single();
	if (erroConferencia) throw new Error(erroConferencia.message);
	const conferenciaId = conferencia!.conferencia_id as string;

	const { error: erroItens } = await supabase.from("conferencia_item").insert(
		resultado.linhas.map(l => ({
			conferencia_id: conferenciaId,
			modelo_id: l.modeloId,
			saldo_esperado: l.saldoEsperado,
			qtd_contada: l.qtdContada,
			qtd_perda: l.qtdPerda,
			motivo_perda: l.motivoPerda ?? null,
			qtd_vendida: Math.max(0, l.qtdVendida),
			preco_unitario: l.precoUnitario ?? null,
			comissao_pct: rev.comissao_pct ?? null,
			comissao_fixa: rev.comissao_fixa ?? null,
			valor_total: arredondar(l.valorTotal, 2),
		})),
	);
	if (erroItens) throw new Error(erroItens.message);

	const movimentos = movimentosDaConferencia(resultado);
	if (movimentos.length > 0) {
		const { error: erroMov } = await supabase.from("loja_movimento").insert(
			movimentos.map(m => ({
				revendedor_id: dados.revendedorId,
				modelo_id: m.modeloId,
				tipo: m.tipo,
				delta: m.delta,
				data: dados.data,
				preco_unitario: m.precoUnitario ?? null,
				comissao_pct: rev.comissao_pct ?? null,
				comissao_fixa: rev.comissao_fixa ?? null,
				motivo: m.motivo ?? null,
				conferencia_id: conferenciaId,
			})),
		);
		if (erroMov) throw new Error(erroMov.message);
	}

	// O saldo que sobrou do acerto anterior entra neste.
	const { data: pendentes } = await supabase
		.from("acerto")
		.select("comissao_calculada, valor_liquido, valor_a_receber, quem_recebe")
		.eq("revendedor_id", dados.revendedorId)
		.eq("status", "PENDENTE")
		.is("deleted_at", null);

	const saldoAnterior = (pendentes ?? []).reduce((soma, a) => {
		const valor =
			a.quem_recebe === "EMPRESA"
				? ((a.comissao_calculada as number | null) ?? 0)
				: (((a.valor_liquido ?? a.valor_a_receber) as number | null) ?? 0);
		return soma + valor;
	}, 0);

	const quemRecebe = ((rev.quem_recebe as string | null) ?? "EMPRESA") as QuemRecebe;
	const acerto = montarAcerto(
		resultado.linhas.map(l => ({
			modeloId: l.modeloId,
			qtdVendida: Math.max(0, l.qtdVendida),
			precoUnitario: l.precoUnitario ?? 0,
		})),
		{
			modeloAcerto: (rev.modelo_acerto as "COMISSAO" | "VALOR_MINIMO") ?? "COMISSAO",
			comissaoFixa: Number(rev.comissao_fixa ?? 0),
			comissaoPct: Number(rev.comissao_pct ?? 0),
			valorMinimoUnit: rev.valor_minimo_padrao as number | null,
		},
		quemRecebe,
		saldoAnterior,
	);

	const { error: erroAcerto } = await supabase.from("acerto").insert({
		revendedor_id: dados.revendedorId,
		conferencia_id: conferenciaId,
		envio_id: null,
		modelo_acerto: rev.modelo_acerto,
		quem_recebe: quemRecebe,
		valor_bruto: acerto.valorBruto,
		comissao_calculada: acerto.comissao,
		valor_liquido: acerto.valorLiquido,
		valor_a_receber: acerto.vocePaga ? null : acerto.valorDoAcerto,
		saldo_anterior: acerto.saldoAnterior,
		status: "PENDENTE",
		data_conferencia: dados.data,
	});
	if (erroAcerto) throw new Error(erroAcerto.message);

	// A visita seguinte sai da frequência da loja, a partir desta.
	const proxima = proximaVisitaSugerida(
		dados.data,
		(rev.frequencia_visita_dias as number | null) ?? null,
	);
	if (proxima) {
		await supabase
			.from("revendedor")
			.update({ proxima_visita: proxima })
			.eq("revendedor_id", dados.revendedorId);
	}

	revalidar(dados.revendedorId);

	return {
		conferenciaId,
		totalVendido: resultado.totalVendido,
		valorBruto: acerto.valorBruto,
		valorDoAcerto: acerto.valorDoAcerto,
		vocePaga: acerto.vocePaga,
	};
}

/**
 * Fecha a conferência inicial: declara o saldo de partida e nada mais.
 *
 * Não gera acerto. Nada foi vendido — as peças já estavam lá quando o
 * sistema entrou, e cobrar por elas seria inventar uma venda.
 */
async function fecharSaldoInicial(
	supabase: Awaited<ReturnType<typeof createClient>>,
	dados: {
		revendedorId: string;
		data: string;
		observacao?: string | null;
		linhas: { modeloId: string; qtdContada: number }[];
	},
	vigencias: Vigencia[],
): Promise<ConferenciaFechada> {
	const resultado = conferirSaldoInicial(
		dados.linhas.map(l => ({
			modeloId: l.modeloId,
			saldoEsperado: 0,
			qtdContada: l.qtdContada,
			qtdPerda: 0,
			precoUnitario: precoVigente(vigencias, l.modeloId, dados.revendedorId, dados.data),
		})),
	);

	if (!resultado.podeFechar) {
		throw new Error("Informe ao menos um produto com quantidade para declarar o saldo inicial.");
	}

	const { data: conferencia, error: erroConferencia } = await supabase
		.from("conferencia")
		.insert({
			revendedor_id: dados.revendedorId,
			data: dados.data,
			tipo: "INICIAL",
			status: "FECHADA",
			observacao: dados.observacao ?? null,
		})
		.select("conferencia_id")
		.single();
	if (erroConferencia) throw new Error(erroConferencia.message);
	const conferenciaId = conferencia!.conferencia_id as string;

	const { error: erroItens } = await supabase.from("conferencia_item").insert(
		resultado.linhas.map(l => ({
			conferencia_id: conferenciaId,
			modelo_id: l.modeloId,
			saldo_esperado: 0,
			qtd_contada: l.qtdContada,
			qtd_perda: 0,
			qtd_vendida: 0,
			preco_unitario: l.precoUnitario ?? null,
			valor_total: 0,
		})),
	);
	if (erroItens) throw new Error(erroItens.message);

	const { error: erroMov } = await supabase.from("loja_movimento").insert(
		movimentosDoSaldoInicial(resultado).map(m => ({
			revendedor_id: dados.revendedorId,
			modelo_id: m.modeloId,
			tipo: m.tipo,
			delta: m.delta,
			data: dados.data,
			preco_unitario: m.precoUnitario ?? null,
			conferencia_id: conferenciaId,
		})),
	);
	if (erroMov) throw new Error(erroMov.message);

	revalidar(dados.revendedorId);

	return {
		conferenciaId,
		totalVendido: 0,
		valorBruto: 0,
		valorDoAcerto: 0,
		vocePaga: false,
	};
}

/* ------------------------------------------------------- preço e agenda --- */

const schemaVigencia = z.object({
	modeloId: zUuid,
	revendedorId: zUuid.nullable(),
	preco: zValor,
	vigenteDe: zDataISO,
	observacao: zTextoOmitivel(300),
});

export async function definirPreco(input: {
	modeloId: string;
	revendedorId: string | null;
	preco: number;
	vigenteDe?: string;
	observacao?: string;
}) {
	const dados = validar(
		schemaVigencia,
		{ ...input, vigenteDe: input.vigenteDe ?? hojeISO() },
		"Não foi possível salvar o preço",
	);

	const supabase = await createClient();
	const { error } = await supabase.from("preco_vigencia").upsert(
		{
			modelo_id: dados.modeloId,
			revendedor_id: dados.revendedorId,
			preco: dados.preco,
			vigente_de: dados.vigenteDe,
			observacao: dados.observacao ?? null,
		},
		{
			onConflict: dados.revendedorId
				? "modelo_id,revendedor_id,vigente_de"
				: "modelo_id,vigente_de",
		},
	);
	if (error) throw new Error(error.message);

	if (dados.revendedorId) revalidar(dados.revendedorId);
	else revalidatePath("/revendedores");
}

const schemaAgenda = z.object({
	revendedorId: zUuid,
	proximaVisita: zDataISO.nullable(),
	frequenciaDias: z.number().int().positive().max(365).nullable(),
});

export async function salvarAgendaDaLoja(input: {
	revendedorId: string;
	proximaVisita: string | null;
	frequenciaDias: number | null;
}) {
	const dados = validar(schemaAgenda, input, "Não foi possível salvar a agenda");
	const supabase = await createClient();
	const { error } = await supabase
		.from("revendedor")
		.update({
			proxima_visita: dados.proximaVisita,
			frequencia_visita_dias: dados.frequenciaDias,
		})
		.eq("revendedor_id", dados.revendedorId);
	if (error) throw new Error(error.message);
	revalidar(dados.revendedorId);
}
