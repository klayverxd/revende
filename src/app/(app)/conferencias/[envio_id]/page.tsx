import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

interface PageProps {
	params: Promise<{ envio_id: string }>;
}

/**
 * O caminho antigo "conferir este envio" leva à loja.
 *
 * O formulário por envio saiu em 2026-12-02: conferir virou uma contagem da
 * loja inteira, independente de qual envio trouxe cada peça. Quem chegar
 * aqui por um link guardado cai na tela de contagem da loja certa.
 */
export default async function ConferenciaDetalhePage({ params }: PageProps) {
	const { envio_id } = await params;
	const supabase = await createClient();

	const { data: envio } = await supabase
		.from("envio")
		.select("revendedor_id")
		.eq("envio_id", envio_id)
		.is("deleted_at", null)
		.single();

	if (!envio) notFound();

	redirect(`/revendedores/${envio.revendedor_id as string}/conferir`);
}
