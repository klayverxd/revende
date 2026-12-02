import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { buscarEstoqueCalculado } from "@/lib/queries/estoque";
import { carregarLojasPorVisita, type LojaNaLista } from "@/lib/queries/consignado";
import { Badge, Card, PageHeading, Stat } from "@/components/ui";
import { fmtBRL, fmtData, fmtQtd } from "@/lib/format";
import { ROTULO_MOVIMENTO, type TipoMovimento } from "@/modules/consignado";
import BarChart8Months, { type MonthBar } from "./BarChart8Months";
import PeriodoSelector from "./PeriodoSelector";
import TopRevendedoresTable from "./TopRevendedoresTable";

const PERIODOS = [7, 30, 90] as const;

/**
 * As lojas com visita vencida, para o card de alertas.
 *
 * O alerta era "envio aberto há mais de 7 dias" — e depois da conversão da
 * migration 030 todo envio antigo ficou aberto para sempre, então ele
 * repetia as mesmas lojas indefinidamente. Erro engolido: sem a 029 não há
 * agenda, e o painel inteiro não pode cair por causa de um alerta.
 */
async function lojasAtrasadas(): Promise<LojaNaLista[]> {
	try {
		const lojas = await carregarLojasPorVisita();
		return lojas.filter(l => l.ativo && l.situacao === "ATRASADA");
	} catch {
		return [];
	}
}

function toDayStart(days: number) {
	const d = new Date();
	d.setHours(0, 0, 0, 0);
	d.setDate(d.getDate() - days + 1);
	return d;
}

function monthKey(date: Date) {
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export default async function DashboardPage({
	searchParams,
}: {
	searchParams?: Promise<{ period?: string }>;
}) {
	const params = (await searchParams) ?? {};
	const periodo = PERIODOS.includes(Number(params.period) as 7 | 30 | 90)
		? Number(params.period)
		: 30;
	const startDate = toDayStart(periodo).toISOString().slice(0, 10);
	const monthStart = new Date();
	monthStart.setDate(1);
	monthStart.setHours(0, 0, 0, 0);

	const supabase = await createClient();

	const [
		{ data: vendasMes },
		{ data: acertosMes },
		{ data: vendasPeriodo },
		{ data: acertosPendentes },
		{ data: acertosRecebidosPeriodo },
		{ data: revendedores },
		visitasAtrasadas,
		estoque,
		{ data: vendasDiretas8m },
		{ data: acertos8m },
		{ data: producoesTimeline },
		{ data: vendasTimeline },
		{ data: acertosTimeline },
		{ data: movimentosTimeline },
	] = await Promise.all([
		supabase
			.from("venda_direta")
			.select("valor_total")
			.gte("data_venda", monthStart.toISOString().slice(0, 10))
			.is("deleted_at", null),
		supabase
			.from("acerto")
			.select("valor_repassado")
			.eq("status", "RECEBIDO")
			.gte("data_recebimento", monthStart.toISOString().slice(0, 10))
			.is("deleted_at", null),
		supabase
			.from("venda_direta")
			.select("valor_total")
			.gte("data_venda", startDate)
			.is("deleted_at", null),
		supabase
			.from("acerto")
			.select("modelo_acerto, valor_a_receber, valor_liquido")
			.eq("status", "PENDENTE")
			.is("deleted_at", null),
		supabase
			.from("acerto")
			.select("revendedor_id, valor_repassado")
			.eq("status", "RECEBIDO")
			.gte("data_recebimento", startDate)
			.is("deleted_at", null),
		supabase
			.from("revendedor")
			.select("revendedor_id, nome")
			.is("deleted_at", null),
		lojasAtrasadas(),
		buscarEstoqueCalculado(),
		supabase
			.from("venda_direta")
			.select("data_venda, valor_total")
			.gte(
				"data_venda",
				new Date(new Date().getFullYear(), new Date().getMonth() - 7, 1)
					.toISOString()
					.slice(0, 10)
			)
			.is("deleted_at", null),
		supabase
			.from("acerto")
			.select("data_recebimento, valor_repassado")
			.eq("status", "RECEBIDO")
			.gte(
				"data_recebimento",
				new Date(new Date().getFullYear(), new Date().getMonth() - 7, 1)
					.toISOString()
					.slice(0, 10)
			)
			.is("deleted_at", null),
		supabase
			.from("producao")
			.select("data_producao, quantidade, modelo:modelo_id(nome)")
			.order("data_producao", { ascending: false })
			.limit(10),
		supabase
			.from("venda_direta")
			.select("data_venda, valor_total")
			.order("data_venda", { ascending: false })
			.limit(10),
		supabase
			.from("acerto")
			.select(
				"data_recebimento, valor_repassado, revendedor:revendedor_id(nome)"
			)
			.eq("status", "RECEBIDO")
			.is("deleted_at", null)
			.order("data_recebimento", { ascending: false })
			.limit(10),
		supabase
			.from("loja_movimento")
			.select("data, tipo, delta, revendedor:revendedor_id(nome)")
			.is("deleted_at", null)
			.order("data", { ascending: false })
			.limit(10),
	]);

	const faturamentoMesVendasDiretas = (vendasMes ?? []).reduce(
		(acc, v) => acc + ((v.valor_total as number | null) ?? 0),
		0
	);
	const faturamentoMesAcertos = (acertosMes ?? []).reduce(
		(acc, a) => acc + ((a.valor_repassado as number | null) ?? 0),
		0
	);
	const faturamentoMes = faturamentoMesVendasDiretas + faturamentoMesAcertos;
	const totalPendente = (acertosPendentes ?? []).reduce((acc, a) => {
		const tipo = a.modelo_acerto as string;
		return (
			acc +
			(tipo === "COMISSAO"
				? ((a.valor_liquido as number | null) ?? 0)
				: ((a.valor_a_receber as number | null) ?? 0))
		);
	}, 0);
	const ticketMedio =
		(vendasPeriodo ?? []).length > 0
			? (vendasPeriodo ?? []).reduce(
					(acc, v) => acc + ((v.valor_total as number | null) ?? 0),
					0
				) / (vendasPeriodo ?? []).length
			: 0;

	const produtosSemEstoque = estoque.filter(e => e.disponivel <= 0).length;
	const alertasEstoque = estoque
		.filter(e => e.estoque_minimo > 0 && e.disponivel <= e.estoque_minimo)
		.slice(0, 5)
		.map(e => ({
			nome: e.nome,
			minimo: e.estoque_minimo,
			disponivel: e.disponivel,
		}));

	const totalEmConsignacao = estoque.reduce((acc, e) => acc + e.em_consignacao, 0);

	const revMap = new Map<string, string>();
	for (const r of revendedores ?? [])
		revMap.set(r.revendedor_id as string, r.nome as string);
	const topMap = new Map<string, number>();
	for (const a of acertosRecebidosPeriodo ?? []) {
		const id = a.revendedor_id as string;
		const val = (a.valor_repassado as number | null) ?? 0;
		topMap.set(id, (topMap.get(id) ?? 0) + val);
	}
	const topRevendedores = Array.from(topMap.entries())
		.map(([id, total]) => ({
			revendedor_id: id,
			nome: revMap.get(id) ?? "Revendedor",
			total,
		}))
		.sort((a, b) => b.total - a.total)
		.slice(0, 5);

	const monthMap = new Map<string, number>();
	for (let i = 7; i >= 0; i--) {
		const d = new Date();
		d.setMonth(d.getMonth() - i);
		monthMap.set(monthKey(d), 0);
	}
	for (const v of vendasDiretas8m ?? []) {
		const d = new Date(v.data_venda as string);
		const k = monthKey(d);
		if (monthMap.has(k))
			monthMap.set(
				k,
				(monthMap.get(k) ?? 0) + ((v.valor_total as number | null) ?? 0)
			);
	}
	for (const a of acertos8m ?? []) {
		const dRaw = a.data_recebimento as string | null;
		if (!dRaw) continue;
		const d = new Date(dRaw);
		const k = monthKey(d);
		if (monthMap.has(k)) {
			monthMap.set(
				k,
				(monthMap.get(k) ?? 0) + ((a.valor_repassado as number | null) ?? 0)
			);
		}
	}
	const chartData: MonthBar[] = Array.from(monthMap.entries()).map(
		([k, receita]) => {
			const [y, m] = k.split("-");
			const date = new Date(Number(y), Number(m) - 1, 1);
			return {
				mes: date.toLocaleDateString("pt-BR", { month: "short" }),
				receita,
			};
		}
	);

	const timeline: Array<{ data: string; texto: string }> = [
		...(producoesTimeline ?? []).map(p => ({
			data: p.data_producao as string,
			texto: `Produção registrada: ${(p.quantidade as number | null) ?? 0} un`,
		})),
		...(vendasTimeline ?? []).map(v => ({
			data: v.data_venda as string,
			texto: `Venda direta: ${fmtBRL((v.valor_total as number | null) ?? 0)}`,
		})),
		...(acertosTimeline ?? []).map(a => ({
			data:
				(a.data_recebimento as string | null) ??
				new Date().toISOString().slice(0, 10),
			texto: `Acerto recebido: ${fmtBRL((a.valor_repassado as number | null) ?? 0)}`,
		})),
		...(movimentosTimeline ?? []).map(m => {
			const loja =
				(m.revendedor as unknown as { nome: string } | null)?.nome ?? "Loja";
			const qtd = Math.abs(Number(m.delta ?? 0));
			return {
				data: m.data as string,
				texto: `${ROTULO_MOVIMENTO[m.tipo as TipoMovimento]} · ${loja}: ${qtd} un.`,
			};
		}),
	]
		.sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime())
		.slice(0, 10);

	return (
		<div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
			<PageHeading
				titulo="Visão geral"
				descricao="Resumo do mês e do consignado, com o que precisa de atenção hoje."
				acao={<PeriodoSelector periodo={periodo} />}
			/>

			{/* Uma coluna no celular: "R$ 12.345,67" em text-2xl não cabe em meia tela de 360px */}
			<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
				<Card>
					<Stat rotulo="Faturamento do mês" valor={fmtBRL(faturamentoMes)} />
				</Card>
				<Card>
					<Stat rotulo="Total pendente" valor={fmtBRL(totalPendente)} />
				</Card>
				<Card>
					<Stat rotulo="Produtos sem estoque" valor={fmtQtd(produtosSemEstoque)} />
				</Card>
				<Card>
					<Stat rotulo="Ticket médio" valor={fmtBRL(ticketMedio)} nota={`${periodo} dias`} />
				</Card>
				<Card>
					<Stat
						rotulo="Em consignação"
						valor={fmtQtd(totalEmConsignacao)}
						nota="unidades nas lojas"
					/>
				</Card>
			</div>

			<div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
				<Card title="Receita dos últimos 8 meses" className="xl:col-span-2">
					<BarChart8Months data={chartData} />
				</Card>

				<Card title="Alertas">
					<div className="flex flex-col gap-2">
						{alertasEstoque.map(a => (
							<Link
								key={a.nome}
								href="/estoque"
								className="flex items-center gap-2 rounded-nested bg-canvas px-3 py-2 text-sm text-ink transition-colors hover:bg-primary-soft"
							>
								<span aria-hidden className="size-1.5 shrink-0 rounded-full bg-danger" />
								Estoque baixo: {a.nome} ({a.disponivel}/{a.minimo})
							</Link>
						))}
						{visitasAtrasadas.map(v => (
							<Link
								key={v.revendedorId}
								href={`/revendedores/${v.revendedorId}/conferir`}
								className="flex items-center gap-2 rounded-nested bg-canvas px-3 py-2 text-sm text-ink transition-colors hover:bg-primary-soft"
							>
								<span aria-hidden className="size-1.5 shrink-0 rounded-full bg-warning" />
								Visita atrasada há {v.diasDeAtraso}{" "}
								{v.diasDeAtraso === 1 ? "dia" : "dias"}: {v.nome}
							</Link>
						))}
						{alertasEstoque.length === 0 && visitasAtrasadas.length === 0 && (
							<p className="flex items-center gap-2 rounded-nested bg-canvas px-3 py-2 text-sm text-ink">
								<span aria-hidden className="size-1.5 shrink-0 rounded-full bg-success" />
								Sem alertas críticos no momento.
							</p>
						)}
					</div>
				</Card>
			</div>

			<div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
				<Card
					title={`Top 5 revendedores (${periodo} dias)`}
					action={<Badge variant="info">Por acertos recebidos</Badge>}
				>
					<TopRevendedoresTable linhas={topRevendedores} />
				</Card>

				<Card title="Últimos 10 eventos">
					{timeline.length === 0 ? (
						<p className="rounded-nested bg-canvas px-4 py-8 text-center text-sm text-ink/75">
							Nada lançado ainda. Produções, vendas, movimentações das lojas e acertos aparecem aqui.
						</p>
					) : (
						<ul className="flex flex-col gap-2">
							{timeline.map((ev, idx) => (
								<li
									key={`${ev.data}-${idx}`}
									className="rounded-nested bg-canvas px-3 py-2"
								>
									<p className="text-xs text-ink/70">{fmtData(ev.data)}</p>
									<p className="text-sm text-ink">{ev.texto}</p>
								</li>
							))}
						</ul>
					)}
				</Card>
			</div>
		</div>
	);
}
