/**
 * Os dois avisos do card: alguém foi marcado num comentário, ou recebeu o
 * card. Montam o texto com `@/modules/aviso/aviso` e entregam a `avisar`.
 *
 * Nunca lançam: são chamados DEPOIS de o comentário ou o card já estarem
 * salvos.
 */
import type { createClient } from "@/lib/supabase/server";
import type { PessoaDoWorkspace } from "@/lib/queries/pessoas";
import {
	avisoDeMencao,
	avisoDeResponsavel,
	destinatarios,
	type CardDoAviso,
} from "@/modules/aviso/aviso";
import { avisar } from "./enviar";

type Supabase = Awaited<ReturnType<typeof createClient>>;

async function lerCard(supabase: Supabase, pedidoId: string): Promise<CardDoAviso | null> {
	const { data, error } = await supabase
		.from("pedido")
		.select("numero_pedido, titulo")
		.eq("pedido_id", pedidoId)
		.maybeSingle();
	if (error || !data) {
		if (error) console.error("[avisos] não leu o card:", error.message);
		return null;
	}
	return {
		pedidoId,
		numero: data.numero_pedido as string,
		titulo: (data.titulo as string | null) ?? null,
	};
}

function quemFez(pessoas: readonly PessoaDoWorkspace[]) {
	const eu = pessoas.find(p => p.eu);
	return { id: eu?.id ?? null, nome: eu?.nome ?? "Alguém" };
}

export async function avisarMencoes(
	supabase: Supabase,
	{
		pedidoId,
		comentarioId,
		texto,
		mencoes,
		pessoas,
	}: {
		readonly pedidoId: string;
		readonly comentarioId: string | null;
		readonly texto: string;
		readonly mencoes: readonly string[];
		readonly pessoas: readonly PessoaDoWorkspace[];
	}
): Promise<void> {
	try {
		const autor = quemFez(pessoas);
		const para = destinatarios({ autorId: autor.id, candidatos: mencoes, pessoas });
		if (para.length === 0) return;

		const card = await lerCard(supabase, pedidoId);
		if (!card) return;

		const texto_ = avisoDeMencao({ autor: autor.nome, card, texto });
		await avisar(
			supabase,
			para.map(destinatarioId => ({
				...texto_,
				destinatarioId,
				tipo: "MENCAO" as const,
				pedidoId,
				comentarioId,
			}))
		);
	} catch (e) {
		console.error("[avisos] menção:", e instanceof Error ? e.message : e);
	}
}

export async function avisarResponsavel(
	supabase: Supabase,
	{
		pedidoId,
		responsavelId,
		pessoas,
	}: {
		readonly pedidoId: string;
		readonly responsavelId: string;
		readonly pessoas: readonly PessoaDoWorkspace[];
	}
): Promise<void> {
	try {
		const autor = quemFez(pessoas);
		const [para] = destinatarios({ autorId: autor.id, candidatos: [responsavelId], pessoas });
		if (!para) return;

		const card = await lerCard(supabase, pedidoId);
		if (!card) return;

		await avisar(supabase, [
			{
				...avisoDeResponsavel({ autor: autor.nome, card }),
				destinatarioId: para,
				tipo: "RESPONSAVEL",
				pedidoId,
			},
		]);
	} catch (e) {
		console.error("[avisos] responsável:", e instanceof Error ? e.message : e);
	}
}
