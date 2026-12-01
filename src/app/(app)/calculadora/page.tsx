import Link from "next/link";
import { Settings2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { carregarConfigCalculadora, carregarPadroes } from "@/lib/queries/calculadora";
import { buttonClasses } from "@/components/ui/button-classes";
import { COLUNAS_ESTEIRA } from "@/modules/pedido/status";
import CalculadoraView, {
	type EquipamentoAtivo,
	type MateriaPrimaAtiva,
	type ModeloOption,
	type CustoExtraAtivo,
} from "./CalculadoraView";
import type { ItemContexto, PedidoOption } from "./DestinoPedido";

/**
 * As colunas em que faz sentido um pedido NASCER de um cálculo.
 *
 * Um cálculo quase sempre vem antes da confirmação — o cliente perguntou, e
 * a resposta é o orçamento. "A fazer" existe para quando já está fechado. O
 * resto da esteira (imprimindo, acabamento, entregue) é estado de quem já
 * está trabalhando, e nenhum pedido nasce ali.
 */
const COLUNAS_DE_ENTRADA = ["ideias", "orcamento", "a-fazer"];
const COLUNA_PADRAO = "orcamento";

/**
 * O item que mandou para cá, quando se chega pelo card (`?item=`).
 *
 * Carrega em consulta própria, e devolve `null` em qualquer tropeço: um link
 * velho, um item apagado ou a migration `034` ausente não podem derrubar a
 * calculadora, que é usada o dia todo sem nenhum pedido no meio.
 */
async function carregarItemContexto(
	supabase: Awaited<ReturnType<typeof createClient>>,
	itemId: string | undefined
): Promise<ItemContexto | null> {
	if (!itemId) return null;

	const { data } = await supabase
		.from("pedido_item")
		.select(
			"item_id, pedido_id, descricao_custom, quantidade, pedido:pedido_id(numero_pedido)"
		)
		.eq("item_id", itemId)
		.is("deleted_at", null)
		.maybeSingle();

	if (!data) return null;
	/*
	 * O embed de uma FK devolve UM registro, mas os tipos gerados dizem
	 * lista — PostgREST não distingue o lado da relação no schema. Normalizo
	 * aqui em vez de confiar no formato de um ou de outro.
	 */
	const bruto = data.pedido as unknown;
	const pedido = (Array.isArray(bruto) ? bruto[0] : bruto) as
		| { numero_pedido: string }
		| null
		| undefined;

	return {
		itemId: data.item_id as string,
		pedidoId: data.pedido_id as string,
		numeroPedido: pedido?.numero_pedido ?? "o pedido",
		descricao: (data.descricao_custom as string | null) ?? "Item sem descrição",
		quantidade: (data.quantidade as number | null) ?? 1,
	};
}

export default async function CalculadoraPage({
	searchParams,
}: {
	searchParams: Promise<{ item?: string }>;
}) {
	const supabase = await createClient();
	const { item: itemParam } = await searchParams;

	const [
		{ data: energia },
		{ data: equipamentos },
		{ data: materias },
		{ data: modelos },
		{ data: custosExtras },
		config,
		padroes,
	] = await Promise.all([
		supabase
			.from("config_energia")
			.select("preco_kwh, pct_falhas")
			.order("updated_at", { ascending: false })
			.limit(1)
			.maybeSingle(),
		supabase
			.from("config_equipamento")
			.select("equipamento_id, nome, potencia_watts, depreciacao_hora")
			.eq("ativa", true)
			.is("deleted_at", null)
			.order("nome"),
		supabase
			.from("config_materia_prima")
			.select("materia_prima_id, nome, preco_por_unidade, unidade_medida")
			.eq("ativo", true)
			.is("deleted_at", null)
			.order("nome"),
		supabase
			.from("modelo")
			.select("modelo_id, nome, codigo")
			.is("deleted_at", null)
			.order("nome"),
		supabase
			.from("config_custo_extra")
			.select("custo_extra_id, nome, valor")
			.eq("ativo", true)
			.is("deleted_at", null)
			.order("nome"),
		carregarConfigCalculadora(),
		carregarPadroes(),
	]);

	/*
	 * Os pedidos que ainda podem receber uma peça. Entregue e cancelado
	 * ficam de fora: acrescentar item num pedido fechado só desarruma o
	 * financeiro de um mês que já foi conferido.
	 */
	const [{ data: pedidosAbertos }, itemContexto] = await Promise.all([
		supabase
			.from("pedido")
			.select("pedido_id, numero_pedido, titulo, cliente_nome")
			.is("deleted_at", null)
			.not("status", "in", '("ENTREGUE","CANCELADO")')
			.order("created_at", { ascending: false })
			.limit(60),
		carregarItemContexto(supabase, itemParam),
	]);

	return (
		<div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
			<header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
				<div className="min-w-0">
					<h1 className="text-2xl font-semibold tracking-tight text-ink">
						Calculadora de custo
					</h1>
					<p className="mt-1 text-sm text-ink/70">
						Tempo e peso do fatiador viram custo por peça e preço em cada canal.
					</p>
				</div>
				<Link href="/calculadora/config" className={buttonClasses({ variant: "outline" })}>
					<Settings2 aria-hidden />
					Configurar custos
				</Link>
			</header>

			<CalculadoraView
				precoKwh={(energia?.preco_kwh as number | null) ?? 0}
				pctFalhasPadrao={(energia?.pct_falhas as number | null) ?? 0.05}
				equipamentos={((equipamentos ?? []) as unknown as EquipamentoAtivo[]).map(e => ({
					...e,
					padrao: e.equipamento_id === padroes.equipamentoId,
				}))}
				materias={((materias ?? []) as unknown as MateriaPrimaAtiva[]).map(m => ({
					...m,
					padrao: m.materia_prima_id === padroes.materiaId,
				}))}
				modelos={(modelos ?? []) as unknown as ModeloOption[]}
				custosExtras={(custosExtras ?? []) as unknown as CustoExtraAtivo[]}
				config={config}
				pedidos={(pedidosAbertos ?? []) as unknown as PedidoOption[]}
				colunas={COLUNAS_ESTEIRA.filter(c => COLUNAS_DE_ENTRADA.includes(c.id)).map(c => ({
					id: c.id,
					titulo: c.titulo,
				}))}
				colunaPadrao={COLUNA_PADRAO}
				itemContexto={itemContexto}
			/>
		</div>
	);
}
