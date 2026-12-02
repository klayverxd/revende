/**
 * O histórico do card: da linha do banco para a frase que se lê.
 *
 * Domínio puro — o gatilho do banco grava `MUDOU / status / NOVO /
 * IMPRIMINDO`, que é o formato certo para guardar e o errado para ler. A
 * tradução mora aqui, e não dentro do componente, por dois motivos: é
 * testável sem navegador, e no dia em que o histórico aparecer em outro
 * lugar (a tela "Hoje", um relatório) a frase sai igual.
 *
 * A regra de redação é uma só: a frase começa pelo VERBO, porque o nome de
 * quem fez já vem antes dela na tela ("Klayver moveu para Imprimindo").
 */
import { fmtData } from "@/lib/format";
import {
	PAGAMENTO_LABEL,
	PRIORIDADE_LABEL,
	STATUS_LABEL,
	type PedidoStatus,
	type Prioridade,
	type StatusPagamento,
} from "./status";

/**
 * As ações que o banco grava. Tem de ser idêntica à lista do CHECK
 * `pedido_atividade_acao_check` (migration 035) — há teste que confere.
 */
export const ACOES_ATIVIDADE = [
	"CRIOU",
	"MUDOU",
	"ADICIONOU",
	"REMOVEU",
	"ARQUIVOU",
	"RESTAUROU",
] as const;

export type AcaoAtividade = (typeof ACOES_ATIVIDADE)[number];

export interface Atividade {
	atividade_id: string;
	acao: string;
	campo: string | null;
	de: string | null;
	para: string | null;
	alvo: string | null;
	/** Quem fez, já resolvido em nome pela consulta. */
	autor: string | null;
	created_at: string;
}

function rotuloStatus(v: string | null): string {
	if (!v) return "—";
	return STATUS_LABEL[v as PedidoStatus] ?? v;
}

function rotuloPrioridade(v: string | null): string {
	if (!v) return "—";
	return PRIORIDADE_LABEL[v as Prioridade] ?? v;
}

function rotuloPagamento(v: string | null): string {
	if (!v) return "—";
	return PAGAMENTO_LABEL[v as StatusPagamento] ?? v;
}

/**
 * A frase de uma linha do histórico.
 *
 * `nomes` é o mapa `id → nome` da equipe, o mesmo que a esteira usa: o banco
 * guarda o UUID do responsável, e UUID não é frase.
 */
export function frasearAtividade(
	a: Atividade,
	nomes: Record<string, string> = {}
): string {
	if (a.acao === "CRIOU") return "criou o card";
	if (a.acao === "ARQUIVOU") return "arquivou o card";
	if (a.acao === "RESTAUROU") return "tirou o card do arquivo";

	if (a.acao === "ADICIONOU" || a.acao === "REMOVEU") {
		const verbo = a.acao === "ADICIONOU" ? "adicionou" : "removeu";
		const nome = a.alvo?.trim() || "sem nome";

		if (a.campo === "anexo") {
			return `${verbo === "adicionou" ? "anexou" : "removeu o anexo"} ${nome}`;
		}

		// A quantidade entra junto porque o item é dinheiro: "removeu o item
		// Chaveiro" e "removeu o item Chaveiro (20)" não valem o mesmo.
		const qtd = Number(a.para);
		const comQtd = Number.isFinite(qtd) && qtd > 1 ? ` (${qtd})` : "";
		return `${verbo} o item ${nome}${comQtd}`;
	}

	if (a.acao !== "MUDOU") return a.acao.toLowerCase();

	switch (a.campo) {
		case "status":
			// Sem o "de": a coluna de origem quase nunca importa, e a frase
			// curta é a que se lê numa lista de vinte linhas.
			return `moveu para ${rotuloStatus(a.para)}`;

		case "prioridade":
			return a.para === "NORMAL"
				? "tirou a pressa"
				: `marcou como ${rotuloPrioridade(a.para)}`;

		case "responsavel_id": {
			if (!a.para) return "deixou o card sem responsável";
			const nome = nomes[a.para] ?? "outra pessoa";
			return `passou o card para ${nome}`;
		}

		case "data_prazo":
			if (!a.para) return "tirou o prazo";
			return a.de
				? `mudou a entrega de ${fmtData(a.de)} para ${fmtData(a.para)}`
				: `marcou a entrega para ${fmtData(a.para)}`;

		case "prazo_concluido":
			return a.para === "true" ? "deu a entrega por cumprida" : "reabriu o prazo";

		case "status_pagamento":
			return `marcou o pagamento como ${rotuloPagamento(a.para)}`;

		case "titulo":
			return a.para?.trim()
				? `renomeou o card para "${a.para.trim()}"`
				: "tirou o título do card";

		case "descricao_md":
			return "editou a descrição";

		case "capa":
			return a.para ? "trocou a capa" : "mudou a capa";

		default:
			return `mudou ${a.campo ?? "o card"}`;
	}
}

// ─── A linha do tempo ─────────────────────────────────────────────────────

export interface ComentarioDoCard {
	comentario_id: string;
	texto_md: string;
	autor: string | null;
	created_at: string;
}

export type ItemLinhaDoTempo =
	| { tipo: "comentario"; id: string; created_at: string; dado: ComentarioDoCard }
	| { tipo: "atividade"; id: string; created_at: string; dado: Atividade };

/**
 * Comentários e atividade na mesma lista, do mais recente para o mais antigo.
 *
 * Juntos porque é assim que se lê: "mudou para Imprimindo" e o comentário
 * "a primeira placa descolou" contam a mesma história, e separados em dois
 * blocos a pessoa tem de cruzar horários com o olho.
 *
 * Do mais recente primeiro porque a pergunta é sempre "o que aconteceu
 * agora". É o contrário do que o bloco de comentários fazia sozinho, quando
 * ele era uma conversa de três linhas e não uma lista de trinta.
 *
 * O desempate pelo id é o que impede a lista de embaralhar a cada render:
 * o gatilho escreve várias linhas no mesmo UPDATE, com o mesmo `created_at`
 * ao microssegundo.
 */
export function montarLinhaDoTempo(
	comentarios: readonly ComentarioDoCard[],
	atividades: readonly Atividade[]
): ItemLinhaDoTempo[] {
	const itens: ItemLinhaDoTempo[] = [
		...comentarios.map(
			(c): ItemLinhaDoTempo => ({
				tipo: "comentario",
				id: c.comentario_id,
				created_at: c.created_at,
				dado: c,
			})
		),
		...atividades.map(
			(a): ItemLinhaDoTempo => ({
				tipo: "atividade",
				id: a.atividade_id,
				created_at: a.created_at,
				dado: a,
			})
		),
	];

	return itens.sort((a, b) => {
		if (a.created_at !== b.created_at) return a.created_at < b.created_at ? 1 : -1;
		return a.id < b.id ? 1 : -1;
	});
}
