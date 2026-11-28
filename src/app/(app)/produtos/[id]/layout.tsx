import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import ProdutoTabs from "./ProdutoTabs";

interface Props {
	readonly children: React.ReactNode;
	readonly params: Promise<{ id: string }>;
}

export default async function ProdutoLayout({ children, params }: Props) {
	const { id } = await params;
	const supabase = await createClient();

	const { data: modelo } = await supabase
		.from("modelo")
		.select("modelo_id, codigo, nome")
		.eq("modelo_id", id)
		.is("deleted_at", null)
		.single();

	if (!modelo) notFound();

	return (
		<div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
			<header className="min-w-0">
				<p className="mb-0.5 font-mono text-xs text-ink/60">{modelo.codigo}</p>
				<h1 className="text-2xl font-semibold tracking-tight text-ink">{modelo.nome}</h1>
			</header>
			<ProdutoTabs modeloId={id} />
			{children}
		</div>
	);
}
