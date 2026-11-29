import { createClient } from "@/lib/supabase/server";
import { exigirSemErro } from "./erro";
import { gerarPixCopiaECola } from "@/modules/pix/brcode";
import { divergenciaDePix, type DivergenciaPix, type QuemRecebe } from "@/modules/consignado";

/**
 * O relatório que o lojista recebe depois da conferência.
 *
 * Tudo vem dos SNAPSHOTS gravados em `conferencia_item`, nunca recalculado:
 * um reajuste de preço feito amanhã não pode mudar o relatório de hoje, que
 * o parceiro já recebeu no WhatsApp.
 */

export interface ItemDoRelatorio {
	readonly modeloId: string;
	readonly nome: string;
	readonly codigo: string | null;
	readonly saldoEsperado: number;
	readonly qtdContada: number;
	readonly qtdVendida: number;
	readonly qtdPerda: number;
	readonly precoUnitario: number | null;
	readonly valorTotal: number;
}

export interface MovimentoDoPeriodo {
	readonly tipo: string;
	readonly modeloNome: string;
	readonly quantidade: number;
	readonly data: string;
}

export interface FotoDaVisita {
	readonly fotoId: string;
	readonly caminho: string;
	/** Assinada na hora: o bucket é privado e não tem URL permanente. */
	readonly url: string | null;
	readonly descricao: string | null;
}

export interface RelatorioDeConferencia {
	readonly conferenciaId: string;
	readonly revendedorId: string;
	readonly nomeLoja: string;
	readonly telefone: string | null;
	readonly data: string;
	readonly tipo: string;
	readonly observacao: string | null;
	readonly itens: readonly ItemDoRelatorio[];
	readonly movimentosDoPeriodo: readonly MovimentoDoPeriodo[];
	readonly fotos: readonly FotoDaVisita[];
	readonly valorBruto: number;
	readonly comissao: number;
	readonly valorLiquido: number;
	readonly valorDoAcerto: number;
	readonly saldoAnterior: number;
	readonly total: number;
	readonly vocePaga: boolean;
	readonly quemRecebe: QuemRecebe;
	readonly acertoId: string | null;
	readonly acertoStatus: string | null;
	/** Nulo quando ninguém informou os Pix do período. */
	readonly divergenciaPix: DivergenciaPix | null;
	/** Pronto para colar no app do banco; nulo sem chave Pix cadastrada. */
	readonly pixCopiaECola: string | null;
}

export async function carregarRelatorio(
	conferenciaId: string,
): Promise<RelatorioDeConferencia | null> {
	const supabase = await createClient();

	const { data: conferencia, error } = await supabase
		.from("conferencia")
		.select(
			"conferencia_id, revendedor_id, data, tipo, observacao, pix_recebido, revendedor:revendedor_id(nome, telefone)",
		)
		.eq("conferencia_id", conferenciaId)
		.is("deleted_at", null)
		.maybeSingle();
	exigirSemErro(error, "Conferência");
	if (!conferencia) return null;

	const revendedorId = conferencia.revendedor_id as string;
	const data = conferencia.data as string;

	const [itensRes, acertoRes, fotosRes, pixRes, anteriorRes] = await Promise.all([
		supabase
			.from("conferencia_item")
			.select(
				"modelo_id, saldo_esperado, qtd_contada, qtd_vendida, qtd_perda, preco_unitario, valor_total, modelo:modelo_id(nome, codigo)",
			)
			.eq("conferencia_id", conferenciaId),
		supabase
			.from("acerto")
			.select(
				"acerto_id, status, quem_recebe, valor_bruto, comissao_calculada, valor_liquido, valor_a_receber, saldo_anterior",
			)
			.eq("conferencia_id", conferenciaId)
			.is("deleted_at", null)
			.maybeSingle(),
		supabase
			.from("conferencia_foto")
			.select("foto_id, caminho, descricao")
			.eq("conferencia_id", conferenciaId)
			.order("ordem"),
		supabase.from("config_pix").select("chave, nome_beneficiario, cidade").maybeSingle(),
		// A conferência anterior marca o início do período que este relatório
		// cobre: é dela até esta que os envios e retiradas contam.
		supabase
			.from("conferencia")
			.select("data")
			.eq("revendedor_id", revendedorId)
			.eq("status", "FECHADA")
			.lt("data", data)
			.is("deleted_at", null)
			.order("data", { ascending: false })
			.limit(1)
			.maybeSingle(),
	]);
	exigirSemErro(itensRes.error, "Itens da conferência");

	const desde = (anteriorRes.data?.data as string | undefined) ?? "1900-01-01";
	const { data: movimentos } = await supabase
		.from("loja_movimento")
		.select("tipo, delta, data, modelo:modelo_id(nome)")
		.eq("revendedor_id", revendedorId)
		.gt("data", desde)
		.lte("data", data)
		.in("tipo", ["ENVIO", "REPOSICAO", "RETIRADA"])
		.is("deleted_at", null)
		.order("data");

	/**
	 * Junção to-one do Supabase às vezes chega como array de um elemento, e o
	 * tipo gerado nem sempre reflete isso — daí o `unknown` no meio.
	 */
	const umDe = <T,>(v: unknown): T | null => {
		if (v == null) return null;
		return (Array.isArray(v) ? (v[0] ?? null) : v) as T | null;
	};

	const itens: ItemDoRelatorio[] = (itensRes.data ?? []).map(i => {
		const m = umDe<{ nome: string; codigo: string | null }>(i.modelo);
		return {
			modeloId: i.modelo_id as string,
			nome: m?.nome ?? "Produto removido",
			codigo: m?.codigo ?? null,
			saldoEsperado: Number(i.saldo_esperado ?? 0),
			qtdContada: Number(i.qtd_contada ?? 0),
			qtdVendida: Number(i.qtd_vendida ?? 0),
			qtdPerda: Number(i.qtd_perda ?? 0),
			precoUnitario: (i.preco_unitario as number | null) ?? null,
			valorTotal: Number(i.valor_total ?? 0),
		};
	});
	itens.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

	const acerto = acertoRes.data;
	const quemRecebe = ((acerto?.quem_recebe as string | null) ?? "EMPRESA") as QuemRecebe;
	const vocePaga = quemRecebe === "EMPRESA";
	const comissao = Number(acerto?.comissao_calculada ?? 0);
	const valorLiquido = Number(acerto?.valor_liquido ?? acerto?.valor_a_receber ?? 0);
	const valorDoAcerto = vocePaga ? comissao : valorLiquido;
	const saldoAnterior = Number(acerto?.saldo_anterior ?? 0);

	// Assina as fotos na hora: o bucket é privado e a URL expira.
	const fotos: FotoDaVisita[] = [];
	for (const f of fotosRes.data ?? []) {
		const { data: assinada } = await supabase.storage
			.from("consignado")
			.createSignedUrl(f.caminho as string, 60 * 60);
		fotos.push({
			fotoId: f.foto_id as string,
			caminho: f.caminho as string,
			url: assinada?.signedUrl ?? null,
			descricao: (f.descricao as string | null) ?? null,
		});
	}

	const loja = umDe<{ nome: string; telefone: string | null }>(conferencia.revendedor);
	const total = valorDoAcerto + saldoAnterior;
	const pix = pixRes.data;

	return {
		conferenciaId,
		revendedorId,
		nomeLoja: loja?.nome ?? "Loja",
		telefone: loja?.telefone ?? null,
		data,
		tipo: conferencia.tipo as string,
		observacao: (conferencia.observacao as string | null) ?? null,
		itens,
		movimentosDoPeriodo: (movimentos ?? []).map(m => ({
			tipo: m.tipo as string,
			modeloNome: umDe<{ nome: string }>(m.modelo)?.nome ?? "Produto removido",
			quantidade: Math.abs(Number(m.delta ?? 0)),
			data: m.data as string,
		})),
		fotos,
		valorBruto: Number(acerto?.valor_bruto ?? 0),
		comissao,
		valorLiquido,
		valorDoAcerto,
		saldoAnterior,
		total,
		vocePaga,
		quemRecebe,
		acertoId: (acerto?.acerto_id as string | null) ?? null,
		acertoStatus: (acerto?.status as string | null) ?? null,
		/**
		 * Só no modo EMPRESA: a comparação pergunta "vendeu tanto, entrou
		 * tanto?". No modo LOJA o dinheiro nunca passou por você, e a conta
		 * não quer dizer nada.
		 */
		divergenciaPix:
			vocePaga && conferencia.pix_recebido != null
				? divergenciaDePix(Number(acerto?.valor_bruto ?? 0), [
						Number(conferencia.pix_recebido),
					])
				: null,
		/**
		 * O Pix só faz sentido quando a LOJA paga você: um código para você
		 * pagar a si mesmo não serve a ninguém.
		 */
		pixCopiaECola:
			!vocePaga && total > 0 && pix?.chave
				? gerarPixCopiaECola({
						chave: pix.chave as string,
						nome: pix.nome_beneficiario as string,
						cidade: pix.cidade as string,
						valor: total,
						referencia: conferenciaId.replaceAll("-", "").slice(0, 20),
					})
				: null,
	};
}
