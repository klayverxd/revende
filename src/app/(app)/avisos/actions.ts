"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { validar, zTextoOpcional, zUuid } from "@/lib/validacao";

/**
 * O sininho e os aparelhos.
 *
 * A RLS da 038 faz o trabalho pesado: `notificacao` só devolve o que é de
 * quem pergunta, e `push_inscricao` só os aparelhos dela. Nada aqui filtra
 * por usuário à mão — e por isso nada aqui consegue errar o filtro.
 */

export interface AvisoNaLista {
	readonly id: string;
	readonly titulo: string;
	readonly corpo: string | null;
	readonly url: string;
	readonly lido: boolean;
	readonly criadoEm: string;
}

export interface Avisos {
	/** `false` sem a migration 038 — o sininho some em vez de mostrar erro. */
	readonly disponivel: boolean;
	readonly naoLidos: number;
	readonly avisos: AvisoNaLista[];
}

const QUANTOS = 30;

export async function carregarAvisos(): Promise<Avisos> {
	const supabase = await createClient();
	const [lista, contagem] = await Promise.all([
		supabase
			.from("notificacao")
			.select("notificacao_id, titulo, corpo, url, lida_em, created_at")
			.order("created_at", { ascending: false })
			.limit(QUANTOS),
		supabase
			.from("notificacao")
			.select("notificacao_id", { count: "exact", head: true })
			.is("lida_em", null),
	]);

	if (lista.error || contagem.error) {
		return { disponivel: false, naoLidos: 0, avisos: [] };
	}

	return {
		disponivel: true,
		naoLidos: contagem.count ?? 0,
		avisos: (lista.data ?? []).map(a => ({
			id: a.notificacao_id as string,
			titulo: a.titulo as string,
			corpo: (a.corpo as string | null) ?? null,
			url: a.url as string,
			lido: a.lida_em !== null,
			criadoEm: a.created_at as string,
		})),
	};
}

export async function marcarAvisoLido(id: string) {
	const dados = validar(z.object({ id: zUuid }), { id }, "Aviso inválido");
	const supabase = await createClient();
	const { error } = await supabase
		.from("notificacao")
		.update({ lida_em: new Date().toISOString() })
		.eq("notificacao_id", dados.id)
		.is("lida_em", null);
	if (error) throw new Error("Não foi possível marcar como lido");
}

export async function marcarTodosLidos() {
	const supabase = await createClient();
	const { error } = await supabase
		.from("notificacao")
		.update({ lida_em: new Date().toISOString() })
		.is("lida_em", null);
	if (error) throw new Error("Não foi possível marcar como lidos");
}

/**
 * Os avisos deste card como lidos — quem abriu o card já viu o que havia
 * nele. Falha em silêncio: é arrumação, não pode derrubar a página.
 */
export async function marcarAvisosDoCard(pedidoId: string) {
	const dados = validar(z.object({ pedidoId: zUuid }), { pedidoId }, "Card inválido");
	const supabase = await createClient();
	await supabase
		.from("notificacao")
		.update({ lida_em: new Date().toISOString() })
		.eq("pedido_id", dados.pedidoId)
		.is("lida_em", null);
}

/** Chave do aparelho: base64url, do jeito que `subscription.toJSON()` devolve. */
const zChave = z
	.string()
	.min(8)
	.max(200)
	.regex(/^[A-Za-z0-9_-]+=*$/, "Chave inválida");

const inscricaoSchema = z.object({
	// Só o serviço de push do navegador fala com esse endereço, sempre por HTTPS.
	endpoint: z
		.url({ protocol: /^https$/, error: "Endereço inválido" })
		.max(2000, "Endereço inválido"),
	p256dh: zChave,
	auth: zChave,
	aparelho: zTextoOpcional(80),
});

export async function inscreverAparelho(input: z.input<typeof inscricaoSchema>) {
	const dados = validar(inscricaoSchema, input, "Não foi possível ativar os avisos");
	const supabase = await createClient();
	const { error } = await supabase.rpc("registrar_inscricao", {
		p_endpoint: dados.endpoint,
		p_p256dh: dados.p256dh,
		p_auth: dados.auth,
		p_aparelho: dados.aparelho ?? null,
	});
	if (error) throw new Error("Não foi possível ativar os avisos neste aparelho");
}

export async function removerAparelho(endpoint: string) {
	const dados = validar(
		z.object({ endpoint: z.string().min(1).max(2000) }),
		{ endpoint },
		"Endereço inválido"
	);
	const supabase = await createClient();
	const { error } = await supabase.from("push_inscricao").delete().eq("endpoint", dados.endpoint);
	if (error) throw new Error("Não foi possível desligar os avisos neste aparelho");
}
