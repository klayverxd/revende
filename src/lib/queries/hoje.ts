/**
 * A tela "Hoje" — o que fazer agora.
 *
 * Puramente derivada: nenhuma tabela nova. Junta o que hoje exige abrir 5
 * telas diferentes (esteira, lojas, estoque) numa lista só, ordenada por
 * urgência.
 *
 * A seção do consignado era "conferências vencidas", montada de `envio` em
 * aberto. Depois da conversão da migration 030 aqueles envios continuam
 * abertos para sempre — a seção listava as mesmas lojas todo dia, para uma
 * conferência que já tinha sido feita. Agora é a agenda de visitas, que é o
 * que o modelo novo acompanha.
 */
import { hojeISO } from "@/lib/format";
import { buscarCardsEsteira, type CardEsteira } from "@/lib/queries/esteira";
import { buscarEstoqueCalculado } from "@/lib/queries/estoque";
import { carregarLojasPorVisita } from "@/lib/queries/consignado";
import {
	STATUS_A_ENTREGAR,
	situacaoPrazo,
} from "@/modules/pedido/status";
import type { EstoqueCalculadoRow } from "@/modules/estoque/calcular";

export interface VisitaAtrasada {
	revendedorId: string;
	nome: string;
	/** A data que passou. */
	proximaVisita: string;
	diasDeAtraso: number;
	/** Peças paradas na prateleira dela. */
	pecas: number;
}

export interface PainelHoje {
	hoje: string;
	atrasados: CardEsteira[];
	paraHoje: CardEsteira[];
	aImprimir: CardEsteira[];
	acabamento: CardEsteira[];
	aEntregar: CardEsteira[];
	visitasAtrasadas: VisitaAtrasada[];
	estoqueCritico: EstoqueCalculadoRow[];
	/** Verdadeiro quando não há nada pendente em nenhuma seção. */
	tudoEmDia: boolean;
}

/**
 * As lojas com visita vencida.
 *
 * Engole o erro de propósito: sem a migration 029 não há agenda, e a tela
 * "Hoje" não pode cair por causa de uma seção que é um extra.
 */
async function visitasVencidas(): Promise<VisitaAtrasada[]> {
	try {
		const lojas = await carregarLojasPorVisita();
		return lojas
			.filter(l => l.ativo && l.situacao === "ATRASADA" && l.proximaVisita)
			.map(l => ({
				revendedorId: l.revendedorId,
				nome: l.nome,
				proximaVisita: l.proximaVisita as string,
				diasDeAtraso: l.diasDeAtraso,
				pecas: l.pecas,
			}));
	} catch {
		return [];
	}
}

export async function buscarPainelHoje(): Promise<PainelHoje> {
	const hoje = hojeISO();

	const [cards, estoque, visitasAtrasadas] = await Promise.all([
		buscarCardsEsteira({ limiteFinalizados: 0 }),
		buscarEstoqueCalculado(),
		visitasVencidas(),
	]);

	const ativos = cards.filter(
		c => c.status !== "ENTREGUE" && c.status !== "CANCELADO"
	);

	const porPrazo = (c: CardEsteira) =>
		situacaoPrazo(c.data_prazo, hoje, {
			prazoConcluido: c.prazo_concluido,
			status: c.status,
		});

	// Atraso vem primeiro na tela, e dentro dele o mais antigo primeiro.
	const atrasados = ativos
		.filter(c => porPrazo(c) === "ATRASADO")
		.sort((a, b) => (a.data_prazo ?? "").localeCompare(b.data_prazo ?? ""));

	const paraHoje = ativos.filter(c => porPrazo(c) === "HOJE");

	// Ideia e orçamento não são trabalho ainda: ficam fora das filas de fazer.
	const emFila = ativos.filter(
		c => c.status !== "IDEIA" && c.status !== "ORCAMENTO"
	);

	const ordenarPorPrazo = (a: CardEsteira, b: CardEsteira) => {
		// Sem prazo vai para o fim, não para o começo.
		const pa = a.data_prazo ?? "9999-12-31";
		const pb = b.data_prazo ?? "9999-12-31";
		return pa.localeCompare(pb);
	};

	const aImprimir = emFila
		.filter(
			c =>
				c.status === "NOVO" ||
				c.status === "EM_MODELAGEM" ||
				c.status === "AGUARDANDO_IMPRESSAO" ||
				c.status === "IMPRIMINDO"
		)
		.sort(ordenarPorPrazo);

	const acabamento = emFila
		.filter(c => c.status === "EM_ACABAMENTO" || c.status === "MIDIA")
		.sort(ordenarPorPrazo);

	const aEntregar = emFila
		.filter(c => STATUS_A_ENTREGAR.includes(c.status))
		.sort(ordenarPorPrazo);

	const estoqueCritico = estoque
		.filter(e => e.status === "SEM_ESTOQUE" || e.status === "REPOR")
		.sort((a, b) => a.disponivel - b.disponivel)
		.slice(0, 8);

	return {
		hoje,
		atrasados,
		paraHoje,
		aImprimir,
		acabamento,
		aEntregar,
		visitasAtrasadas,
		estoqueCritico,
		tudoEmDia:
			atrasados.length === 0 &&
			paraHoje.length === 0 &&
			aImprimir.length === 0 &&
			acabamento.length === 0 &&
			aEntregar.length === 0 &&
			visitasAtrasadas.length === 0 &&
			estoqueCritico.length === 0,
	};
}
