import { createClient } from "@/lib/supabase/server";
import { carregarOuPedirMigration } from "@/lib/queries/erro";
import { carregarEstadoDaLoja } from "@/lib/queries/consignado";
import { buscarEstoque } from "@/app/(app)/estoque/actions";
import { MigrationPendente } from "@/components/ui";
import SaldoDaLojaView from "./SaldoDaLojaView";
import type { ProdutoParaMover } from "./ModalMovimento";

interface PageProps {
	readonly params: Promise<{ id: string }>;
}

/**
 * A página da loja no modelo novo: saldo por produto, valor parado, agenda de
 * visita e a linha do tempo das movimentações.
 *
 * Depende da migration 029. Até ela rodar, a tela diz qual arquivo falta em
 * vez de cair no `error.tsx` com um código.
 */
export default async function SaldoDaLojaPage({ params }: PageProps) {
	const { id } = await params;
	const hoje = new Date().toISOString().slice(0, 10);

	const supabase = await createClient();
	const [{ data: revendedor }, estado, estoque, { data: modelos }] = await Promise.all([
		supabase
			.from("revendedor")
			.select("nome")
			.eq("revendedor_id", id)
			.single(),
		carregarOuPedirMigration(() => carregarEstadoDaLoja(id)),
		buscarEstoque(),
		supabase
			.from("modelo")
			.select("modelo_id, nome, codigo")
			.eq("ativo", true)
			.is("deleted_at", null)
			.order("nome"),
	]);

	if (!estado.pronto) {
		return (
			<MigrationPendente
				arquivo="supabase/migrations/029_consignado_livro.sql"
				oQueCria="o livro de movimentações por loja, as conferências e o preço com data de vigência"
				detalhe={estado.detalhe}
				conferencia="supabase/consultas/conferir_consignado.sql"
			/>
		);
	}

	const disponivelPorModelo = new Map<string, number>();
	for (const linha of estoque) disponivelPorModelo.set(linha.modelo_id, linha.disponivel);

	const produtosEmCasa: ProdutoParaMover[] = (modelos ?? []).map(m => ({
		modeloId: m.modelo_id as string,
		nome: m.nome as string,
		codigo: (m.codigo as string | null) ?? null,
		disponivel: disponivelPorModelo.get(m.modelo_id as string) ?? 0,
	}));

	return (
		<SaldoDaLojaView
			revendedorId={id}
			nomeLoja={(revendedor?.nome as string | undefined) ?? "esta loja"}
			saldos={estado.dados.saldos}
			parado={estado.dados.parado}
			linhaDoTempo={estado.dados.linhaDoTempo}
			ultimaConferencia={estado.dados.ultimaConferencia}
			proximaVisita={estado.dados.proximaVisita}
			situacaoVisita={estado.dados.situacaoVisita}
			saldoEmAberto={estado.dados.saldoEmAberto}
			temConferenciaInicial={estado.dados.temConferenciaInicial}
			comissaoFixa={estado.dados.comissaoFixa}
			produtosEmCasa={produtosEmCasa}
			hoje={hoje}
		/>
	);
}
