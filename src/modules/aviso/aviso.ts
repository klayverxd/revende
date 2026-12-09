/**
 * O aviso: quem recebe e o que ele diz.
 *
 * O mesmo texto vai para o sininho e para a notificação do aparelho, e é
 * gravado pronto (snapshot): se o card mudar de título amanhã, o aviso
 * continua dizendo o que aconteceu quando aconteceu.
 *
 * Puro e sem custo nenhum no texto — o aviso aparece na tela bloqueada do
 * celular, e tela bloqueada é lida por quem estiver do lado.
 */

/** Espelha o CHECK `notificacao_tipo_check` (migration 038); há teste que confere. */
export const TIPOS_DE_AVISO = ["MENCAO", "RESPONSAVEL"] as const;
export type TipoDeAviso = (typeof TIPOS_DE_AVISO)[number];

/** O texto do aviso. `url` é sempre um caminho do próprio sistema. */
export interface TextoDoAviso {
	readonly titulo: string;
	readonly corpo: string;
	readonly url: string;
}

/** O card de que o aviso fala. */
export interface CardDoAviso {
	readonly pedidoId: string;
	readonly numero: string;
	readonly titulo: string | null;
}

export function urlDoCard(pedidoId: string): string {
	return `/producao/${pedidoId}`;
}

/**
 * Quem deve ser avisado: sem repetir, só quem é do workspace e nunca quem
 * fez a ação.
 *
 * Marcar a si mesmo ("@klayver lembrar de comprar argola") é anotação, não
 * aviso — tocar o próprio celular por isso seria barulho. E um id que não é
 * do workspace não recebe nada, mesmo que chegue até aqui: o banco também
 * recusa, mas a regra mora primeiro no código, onde tem teste.
 */
export function destinatarios({
	autorId,
	candidatos,
	pessoas,
}: {
	readonly autorId: string | null;
	readonly candidatos: readonly (string | null | undefined)[];
	readonly pessoas: readonly { readonly id: string }[];
}): string[] {
	const doWorkspace = new Set(pessoas.map(p => p.id));
	const saida: string[] = [];
	for (const id of candidatos) {
		if (!id || id === autorId || !doWorkspace.has(id) || saida.includes(id)) continue;
		saida.push(id);
	}
	return saida;
}

/**
 * O começo do comentário, em texto corrido.
 *
 * A notificação não mostra Markdown: "**urgente**" chegaria com os
 * asteriscos. Tira a marcação, junta as linhas e corta numa palavra inteira.
 */
export function trechoDoComentario(texto: string, maximo = 100): string {
	const corrido = texto
		.replaceAll(/```[\s\S]*?```/g, " ")
		.replaceAll(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
		.replaceAll(/\[([^\]]*)\]\([^)]*\)/g, "$1")
		.replaceAll(/^\s{0,3}(?:#{1,6}|>|[-*+]|\d+[.)])\s+/gm, "")
		.replaceAll(/\[[ xX]\]\s*/g, "")
		.replaceAll(/[*_~`]/g, "")
		.replaceAll(/\s+/g, " ")
		.trim();

	if (corrido.length <= maximo) return corrido;
	const corte = corrido.slice(0, maximo);
	const espaco = corte.lastIndexOf(" ");
	const inteiro = espaco > maximo * 0.6 ? corte.slice(0, espaco) : corte;
	return `${inteiro.replace(/[\s.,;:!?-]+$/, "")}…`;
}

function nomeDoCard(card: CardDoAviso): string | null {
	return card.titulo?.trim() || null;
}

/** "klayver marcou você em PED-2026-0042". */
export function avisoDeMencao({
	autor,
	card,
	texto,
}: {
	readonly autor: string;
	readonly card: CardDoAviso;
	readonly texto: string;
}): TextoDoAviso {
	const trecho = trechoDoComentario(texto);
	const titulo = nomeDoCard(card);
	const citacao = trecho ? `“${trecho}”` : "";
	return {
		titulo: `${autor} marcou você em ${card.numero}`,
		corpo: [titulo, citacao].filter(Boolean).join(": "),
		url: urlDoCard(card.pedidoId),
	};
}

/** "klayver passou um card para você". */
export function avisoDeResponsavel({
	autor,
	card,
}: {
	readonly autor: string;
	readonly card: CardDoAviso;
}): TextoDoAviso {
	const titulo = nomeDoCard(card);
	return {
		titulo: `${autor} passou um card para você`,
		corpo: titulo ? `${card.numero} · ${titulo}` : card.numero,
		url: urlDoCard(card.pedidoId),
	};
}

/**
 * Há quanto tempo, do jeito que se fala: "agora", "há 5 min", "há 3 h",
 * "ontem", "há 4 dias" — e a data, depois de uma semana.
 *
 * No sininho a pergunta é "isso é de agora ou é velho?", e "10/12 14:32"
 * obriga a fazer a conta de cabeça.
 */
export function quandoFoi(iso: string, agora: Date = new Date()): string {
	const quando = new Date(iso);
	const minutos = Math.floor((agora.getTime() - quando.getTime()) / 60_000);
	if (!Number.isFinite(minutos)) return "";
	if (minutos < 1) return "agora";
	if (minutos < 60) return `há ${minutos} min`;
	const horas = Math.floor(minutos / 60);
	if (horas < 24) return `há ${horas} h`;
	const dias = Math.floor(horas / 24);
	if (dias === 1) return "ontem";
	if (dias < 7) return `há ${dias} dias`;
	return quando.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}
