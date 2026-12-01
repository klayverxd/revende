import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * O snapshot de um cálculo de custo — gravar e ler.
 *
 * Mora aqui, e não dentro de uma Server Action, porque **dois caminhos
 * diferentes gravam o mesmo snapshot**: salvar o custo num produto do
 * catálogo e mandar o custo para um item de pedido. A regra do arquivo
 * `"use server"` é que ele só exporta função async, então o pedaço comum
 * precisava de casa própria — e `lib/queries` é a casa do I/O.
 */

export interface MateriaInput {
	materia_prima_id: string;
	quantidade: number;
}

export interface CalculoSnapshot {
	equipamento_id: string;
	tempo_impressao_min: number;
	materias_primas: MateriaInput[];
	pct_falhas: number;
	custo_energia: number;
	custo_materias_primas: number;
	custo_depreciacao: number;
	custo_falhas: number;
	custo_mao_de_obra: number;
	custo_insumos: number;
	custo_embalagem: number;
	custo_modelagem: number;
	custo_extra: number;
	custo_total: number;
	quantidade: number;
	num_placas: number;
	custo_unitario: number;
	custo_extra_id?: string | null;
}

/** As quatro parcelas que só existem como coluna a partir da migration 028. */
const PARCELAS_028 = [
	"custo_mao_de_obra",
	"custo_insumos",
	"custo_embalagem",
	"custo_modelagem",
] as const;

/**
 * Grava o snapshot e devolve o `calculo_id`.
 *
 * `modeloId` nulo é o caso novo: o cálculo de uma peça que não está no
 * catálogo e não vai estar. Quem vai encontrá-lo depois é o
 * `pedido_item.calculo_id`, porque a tela de produto filtra por
 * `salvo_em_modelo_id` e nunca veria um snapshot sem dono.
 *
 * **Nunca derruba quem chamou.** O snapshot é o rastro, não o resultado: se
 * ele falhar, o produto ainda foi salvo e o item ainda recebeu o custo.
 * Devolve `null` e a tela segue — perder a explicação é ruim, perder a venda
 * é pior.
 */
export async function gravarSnapshotCalculo(
	supabase: SupabaseClient,
	calculo: CalculoSnapshot,
	modeloId: string | null = null
): Promise<string | null> {
	const linha = {
		...calculo,
		// Sem impressora escolhida o campo chega vazio, e string vazia não é
		// UUID: a FK recusa a linha inteira e o rastro se perde por causa de
		// um campo opcional.
		equipamento_id: calculo.equipamento_id || null,
		salvo_em_modelo_id: modeloId,
	};

	const { data, error } = await supabase
		.from("calculo_custo")
		.insert(linha)
		.select("calculo_id")
		.single();

	if (!error) return (data?.calculo_id as string) ?? null;

	/**
	 * Antes da 028 as parcelas de acabamento não existem como coluna e o
	 * insert inteiro falha. Grava o que o banco aceita: perder o detalhe do
	 * acabamento é melhor do que perder o snapshot.
	 */
	const semAcabamento: Record<string, unknown> = { ...linha };
	for (const parcela of PARCELAS_028) delete semAcabamento[parcela];

	const { data: segunda } = await supabase
		.from("calculo_custo")
		.insert(semAcabamento)
		.select("calculo_id")
		.single();

	return (segunda?.calculo_id as string) ?? null;
}

/** As parcelas de um cálculo, para a tela mostrar como o custo foi feito. */
export interface RastroCalculo {
	calculo_id: string;
	created_at: string;
	tempo_impressao_min: number | null;
	quantidade: number | null;
	num_placas: number | null;
	custo_unitario: number | null;
	custo_energia: number | null;
	custo_materias_primas: number | null;
	custo_depreciacao: number | null;
	custo_falhas: number | null;
	custo_insumos: number | null;
	custo_extra: number | null;
}

/**
 * Lê os cálculos de um pedido, por item.
 *
 * Consulta SEPARADA, e que falha em silêncio, de propósito. Pedir
 * `calculo_id` dentro do `select` grande do card faria o PostgREST derrubar
 * a consulta inteira enquanto a migration `034` não estivesse aplicada — e
 * o card é a tela mais usada do sistema. Assim, sem a migration o item fica
 * sem o rastro e todo o resto continua de pé. É a mesma saída da capa na
 * esteira.
 */
export async function lerRastroDoPedido(
	supabase: SupabaseClient,
	pedidoId: string
): Promise<Map<string, RastroCalculo>> {
	const vazio = new Map<string, RastroCalculo>();

	const { data, error } = await supabase
		.from("pedido_item")
		.select(
			`item_id, calculo:calculo_id(calculo_id, created_at, tempo_impressao_min,
			 quantidade, num_placas, custo_unitario, custo_energia,
			 custo_materias_primas, custo_depreciacao, custo_falhas, custo_insumos,
			 custo_extra)`
		)
		.eq("pedido_id", pedidoId)
		.not("calculo_id", "is", null);

	if (error || !data) return vazio;

	/*
	 * O embed de uma FK devolve UM registro, mas os tipos gerados dizem lista:
	 * PostgREST não distingue o lado da relação no schema. Normalizo aqui em
	 * vez de apostar num formato.
	 */
	for (const bruto of data as unknown[]) {
		const linha = bruto as { item_id: string; calculo: unknown };
		const calculo = (Array.isArray(linha.calculo) ? linha.calculo[0] : linha.calculo) as
			| RastroCalculo
			| null
			| undefined;
		if (calculo) vazio.set(linha.item_id, calculo);
	}
	return vazio;
}
