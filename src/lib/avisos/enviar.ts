/**
 * Grava o aviso e manda para os aparelhos de quem foi avisado.
 *
 * Nunca derruba quem chamou. Aviso é consequência de um comentário salvo ou
 * de um card passado adiante — perder o aviso é ruim, perder o comentário
 * por causa dele é inaceitável. Por isso tudo aqui engole erro e deixa só
 * a linha no log, com o prefixo `[avisos]`.
 *
 * Dois tempos:
 *
 *   1. o aviso vai para a tabela `notificacao` ANTES de a tela receber
 *      resposta — é o que o sininho lista, e precisa estar lá quando a
 *      outra pessoa abrir;
 *   2. o envio para os aparelhos fica para DEPOIS da resposta (`after`):
 *      cada aparelho é uma chamada ao serviço de push do Google, da Apple ou
 *      da Mozilla, e quem comentou não precisa esperar por elas.
 *
 * Sem as chaves VAPID na Vercel, o passo 2 não acontece e o aviso fica só
 * no sininho. Ver o README (variáveis de ambiente).
 */
import { after } from "next/server";
import webpush, { WebPushError } from "web-push";
import type { createClient } from "@/lib/supabase/server";
import type { TextoDoAviso, TipoDeAviso } from "@/modules/aviso/aviso";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export interface NovoAviso extends TextoDoAviso {
	readonly destinatarioId: string;
	readonly tipo: TipoDeAviso;
	readonly pedidoId: string | null;
	readonly comentarioId?: string | null;
}

interface Inscricao {
	readonly endpoint: string;
	readonly p256dh: string;
	readonly auth: string;
}

let chavesConfiguradas: boolean | null = null;

function configurarChaves(): boolean {
	if (chavesConfiguradas !== null) return chavesConfiguradas;
	const publica = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
	const privada = process.env.VAPID_PRIVATE_KEY;
	const contato = process.env.VAPID_CONTATO;
	if (!publica || !privada || !contato) {
		console.warn("[avisos] sem as chaves VAPID: o aviso fica só no sininho");
		chavesConfiguradas = false;
		return false;
	}
	try {
		webpush.setVapidDetails(contato, publica, privada);
		chavesConfiguradas = true;
	} catch (e) {
		console.error("[avisos] chaves VAPID inválidas:", e instanceof Error ? e.message : e);
		chavesConfiguradas = false;
	}
	return chavesConfiguradas;
}

export async function avisar(supabase: Supabase, avisos: readonly NovoAviso[]): Promise<void> {
	if (avisos.length === 0) return;

	try {
		/*
		 * O id nasce aqui, e o insert NÃO pede a linha de volta (`.select()`).
		 * O aviso é de outra pessoa, e a RLS só deixa o destinatário lê-lo:
		 * com RETURNING o Postgres recusaria o insert inteiro ("new row
		 * violates row-level security policy"). Há teste de banco provando.
		 */
		const linhas = avisos.map(a => ({ ...a, id: crypto.randomUUID() }));
		const { error } = await supabase.from("notificacao").insert(
			linhas.map(a => ({
				notificacao_id: a.id,
				destinatario_id: a.destinatarioId,
				tipo: a.tipo,
				pedido_id: a.pedidoId,
				comentario_id: a.comentarioId ?? null,
				titulo: a.titulo,
				corpo: a.corpo || null,
				url: a.url,
			}))
		);
		if (error) {
			console.error("[avisos] não gravou o aviso:", error.message);
			return;
		}

		if (!configurarChaves()) return;

		const porPessoa = await Promise.all(
			linhas.map(async a => {
				const { data: inscricoes, error: erroInscricoes } = await supabase.rpc(
					"inscricoes_para_aviso",
					{ p_destinatarios: [a.destinatarioId] }
				);
				if (erroInscricoes) {
					console.error("[avisos] não leu os aparelhos:", erroInscricoes.message);
					return [];
				}
				return ((inscricoes ?? []) as Inscricao[]).map(i => ({
					inscricao: i,
					aviso: a,
					id: a.id,
				}));
			})
		);
		const envios = porPessoa.flat();
		if (envios.length === 0) return;

		after(async () => {
			const mortos: string[] = [];
			await Promise.all(
				envios.map(async ({ inscricao, aviso, id }) => {
					try {
						await webpush.sendNotification(
							{
								endpoint: inscricao.endpoint,
								keys: { p256dh: inscricao.p256dh, auth: inscricao.auth },
							},
							JSON.stringify({
								id,
								titulo: aviso.titulo,
								corpo: aviso.corpo,
								url: aviso.url,
							}),
							// Um dia: aviso de card de ontem que chega amanhã já não ajuda.
							{ TTL: 60 * 60 * 24, urgency: "high" }
						);
					} catch (e) {
						// 404/410: o aparelho desinstalou, limpou os dados ou revogou.
						if (e instanceof WebPushError && (e.statusCode === 404 || e.statusCode === 410)) {
							mortos.push(inscricao.endpoint);
						} else {
							console.error(
								"[avisos] o serviço de push recusou:",
								e instanceof WebPushError ? `${e.statusCode} ${e.body}` : e
							);
						}
					}
				})
			);
			for (const endpoint of mortos) {
				const { error: erroRemover } = await supabase.rpc("remover_inscricao_expirada", {
					p_endpoint: endpoint,
				});
				if (erroRemover) {
					console.error("[avisos] não apagou o aparelho morto:", erroRemover.message);
				}
			}
		});
	} catch (e) {
		console.error("[avisos] falhou:", e instanceof Error ? e.message : e);
	}
}
