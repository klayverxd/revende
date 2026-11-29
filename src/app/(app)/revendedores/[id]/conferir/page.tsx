import { createClient } from "@/lib/supabase/server";
import { carregarOuPedirMigration } from "@/lib/queries/erro";
import { carregarParaContagem } from "@/lib/queries/consignado";
import { MigrationPendente } from "@/components/ui";
import TelaDeContagem from "./TelaDeContagem";

interface PageProps {
	readonly params: Promise<{ id: string }>;
	readonly searchParams: Promise<{ tipo?: string; data?: string }>;
}

export default async function ConferirPage({ params, searchParams }: PageProps) {
	const { id } = await params;
	const { tipo, data } = await searchParams;
	const dataVisita = /^\d{4}-\d{2}-\d{2}$/.test(data ?? "")
		? data!
		: new Date().toISOString().slice(0, 10);

	const supabase = await createClient();

	/**
	 * A conferência INICIAL declara o saldo de partida, e por isso só existe
	 * onde o livro está vazio. Loja convertida pela migration 030 já tem
	 * marco zero — a sequência de envios reproduz o saldo inteiro, e uma
	 * inicial por cima somaria tudo duas vezes.
	 */
	const [{ data: revendedor }, { count }] = await Promise.all([
		supabase.from("revendedor").select("nome, quem_recebe").eq("revendedor_id", id).single(),
		supabase
			.from("loja_movimento")
			.select("movimento_id", { count: "exact", head: true })
			.eq("revendedor_id", id)
			.is("deleted_at", null),
	]);

	const ehPrimeira = (count ?? 0) === 0;
	const linhas = await carregarOuPedirMigration(() =>
		carregarParaContagem(id, dataVisita, ehPrimeira),
	);

	if (!linhas.pronto) {
		return (
			<MigrationPendente
				arquivo="supabase/migrations/029_consignado_livro.sql"
				oQueCria="o livro de movimentações por loja, as conferências e o preço com data de vigência"
				detalhe={linhas.detalhe}
				conferencia="supabase/consultas/conferir_consignado.sql"
			/>
		);
	}

	return (
		<TelaDeContagem
			revendedorId={id}
			nomeLoja={(revendedor?.nome as string | undefined) ?? "esta loja"}
			linhas={linhas.dados}
			data={dataVisita}
			tipoInicial={tipo === "REMOTA" ? "REMOTA" : ehPrimeira ? "INICIAL" : "PRESENCIAL"}
			ehPrimeira={ehPrimeira}
			recebeDoCliente={(revendedor?.quem_recebe as string | undefined) !== "LOJA"}
		/>
	);
}
