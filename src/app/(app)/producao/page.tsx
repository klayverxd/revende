import { createClient } from "@/lib/supabase/server";
import { buscarCardsEsteira } from "@/lib/queries/esteira";
import { hojeISO } from "@/lib/format";
import Esteira from "./Esteira";

export const metadata = { title: "Produção · Imprimimos 3D" };

/**
 * A esteira de produção — o kanban que substitui o Trello.
 *
 * As colunas espelham as que já se usavam lá (ideias, orçamento, a fazer,
 * processo manual, mídia, a entregar, concluídos, cancelados), mas cada card
 * carrega o que o Trello não carregava: valor, custo e lucro.
 */
interface Props {
	/** `?q=` é a busca, que volta do card junto com quem a digitou. */
	readonly searchParams: Promise<{ q?: string | string[] }>;
}

export default async function ProducaoPage({ searchParams }: Props) {
	const { q } = await searchParams;
	const supabase = await createClient();

	const [cards, { data: membros }, { data: auth }] = await Promise.all([
		buscarCardsEsteira(),
		// Para mostrar a inicial do responsável no card. `membro_equipe` guarda o
		// e-mail do convite, que é o que existe sem uma tabela de perfil.
		supabase.from("membro_equipe").select("membro_id, email_convidado"),
		supabase.auth.getUser(),
	]);

	const nomesPorUsuario: Record<string, string> = {};

	/**
	 * VOCÊ MESMO entra na lista primeiro.
	 *
	 * `membro_equipe` guarda só quem foi CONVIDADO — o dono do workspace nunca
	 * está lá. Como a lista de responsáveis saía dessa tabela, quem usa o
	 * sistema não conseguia atribuir um card a si próprio, que é o caso mais
	 * comum de todos.
	 */
	if (auth?.user) {
		const email = auth.user.email ?? "";
		nomesPorUsuario[auth.user.id] = email.split("@")[0] || "eu";
	}

	for (const m of membros ?? []) {
		const id = m.membro_id as string | null;
		if (!id) continue;
		const email = (m.email_convidado as string | null) ?? "";
		nomesPorUsuario[id] = email.split("@")[0] || email;
	}

	const hoje = hojeISO();
	const ativos = cards.filter(
		c => c.status !== "ENTREGUE" && c.status !== "CANCELADO"
	).length;

	return (
		<Esteira
			cards={cards}
			hoje={hoje}
			nomesPorUsuario={nomesPorUsuario}
			descricao={
				ativos === 0
					? "Nada em andamento. Anote uma ideia para começar."
					: `${ativos} ${ativos === 1 ? "pedido" : "pedidos"} em andamento — arraste os cards entre as colunas.`
			}
			buscaInicial={typeof q === "string" ? q : ""}
		/>
	);
}
