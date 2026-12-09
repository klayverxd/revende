import { createClient } from "@/lib/supabase/server";
import { buscarCardsEsteira } from "@/lib/queries/esteira";
import { carregarPessoas } from "@/lib/queries/pessoas";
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

	const [cards, pessoas] = await Promise.all([
		buscarCardsEsteira(),
		// Para mostrar a inicial do responsável no card — o dono incluído.
		carregarPessoas(supabase),
	]);

	const nomesPorUsuario: Record<string, string> = Object.fromEntries(
		pessoas.map(p => [p.id, p.nome])
	);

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
