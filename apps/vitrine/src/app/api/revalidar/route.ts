import { revalidatePath, revalidateTag } from "next/cache";

import { respostaAoAviso, TAG_DADOS } from "@/dados/revalidar";

/**
 * O sistema avisa que algo do site mudou: a próxima visita já busca do banco.
 * A regra (senha, rota desligada) está em `@/dados/revalidar`.
 */
export const dynamic = "force-dynamic";

export async function POST(pedido: Request): Promise<Response> {
	const status = respostaAoAviso(
		pedido.headers.get("authorization"),
		process.env.VITRINE_REVALIDAR_SEGREDO,
	);
	if (status !== 200) return new Response(null, { status });

	revalidateTag(TAG_DADOS);
	revalidatePath("/", "layout");
	return Response.json({ atualizado: true });
}
