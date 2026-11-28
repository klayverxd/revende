"use client";

import { Card, Stat } from "@/components/ui";
import { fmtBRL, fmtPct, fmtQtd } from "@/lib/format";
import type { CanalPedido } from "./actions";

const CANAL_LABEL: Record<CanalPedido, string> = {
	PRESENCIAL: "Presencial",
	WHATSAPP: "WhatsApp",
	INSTAGRAM: "Instagram",
	SHOPEE: "Shopee",
};

interface Props {
	readonly dashboard: {
		canalCounts: Record<string, number>;
		receitaTotal: number;
		custoTotal: number | null;
		lucroTotal: number | null;
		pedidosMes: number;
		ativos: number;
	};
}

export default function PedidosDashboard({ dashboard }: Props) {
	const { canalCounts, receitaTotal, custoTotal, lucroTotal, pedidosMes, ativos } =
		dashboard;

	const topCanais = Object.entries(canalCounts)
		.sort(([, a], [, b]) => b - a)
		.slice(0, 5);
	const totalCanais = topCanais.reduce((acc, [, n]) => acc + n, 0);
	const totalPedidos = totalCanais;

	const mostrarCustos = custoTotal != null || lucroTotal != null;
	const prejuizo = lucroTotal != null && lucroTotal < 0;

	return (
		<div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_15rem]">
			<Card className="flex flex-col gap-4">
				<div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
					<Stat rotulo="Total de pedidos" valor={fmtQtd(totalPedidos)} />
					<Stat rotulo="Ativos" valor={fmtQtd(ativos)} nota="em produção" />
					<Stat rotulo="Pedidos este mês" valor={fmtQtd(pedidosMes)} />
					<Stat rotulo="Receita este mês" valor={fmtBRL(receitaTotal)} />
				</div>

				{mostrarCustos && (
					<div className="grid grid-cols-2 gap-4 border-t border-hairline pt-4 sm:grid-cols-3">
						<Stat rotulo="Custos este mês" valor={fmtBRL(custoTotal)} />
						<Stat
							rotulo="Lucro este mês"
							valor={
								prejuizo ? (
									<span className="text-danger">{fmtBRL(lucroTotal)}</span>
								) : (
									fmtBRL(lucroTotal)
								)
							}
						/>
						{receitaTotal > 0 && lucroTotal != null && (
							<Stat
								rotulo="Margem este mês"
								valor={
									prejuizo ? (
										<span className="text-danger">{fmtPct(lucroTotal / receitaTotal)}</span>
									) : (
										fmtPct(lucroTotal / receitaTotal)
									)
								}
							/>
						)}
					</div>
				)}
			</Card>

			<Card title="Por canal">
				{topCanais.length === 0 ? (
					<p className="text-sm text-mid-gray">
						Nenhum pedido ainda. Crie o primeiro para ver os canais.
					</p>
				) : (
					<ul className="flex flex-col gap-2.5">
						{topCanais.map(([canal, count]) => {
							const pct = totalCanais > 0 ? Math.round((count / totalCanais) * 100) : 0;
							return (
								<li key={canal} className="flex items-center gap-2">
									<span className="w-16 shrink-0 truncate text-xs text-mid-gray">
										{CANAL_LABEL[canal as CanalPedido] ?? canal}
									</span>
									<span className="h-1.5 flex-1 rounded-full bg-primary-soft">
										<span
											className="block h-1.5 rounded-full bg-primary"
											style={{ width: `${pct}%` }}
										/>
									</span>
									<span className="shrink-0 text-xs font-semibold tabular-nums text-ink">
										{count}
									</span>
								</li>
							);
						})}
					</ul>
				)}
			</Card>
		</div>
	);
}
