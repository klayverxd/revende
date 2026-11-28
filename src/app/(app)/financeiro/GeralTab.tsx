import { Card, Stat } from "@/components/ui";
import { fmtBRL } from "@/lib/format";
import type { GraficoMes } from "./actions";

interface Props {
	readonly data: {
		receitaPedidos: number;
		custoPedidos: number;
		lucroPedidos: number;
		receitaAcertos: number;
		acertosPendentes: number;
		totalPendenteAcertos: number;
		receitaTotal: number;
		custoTotal: number;
		grafico: GraficoMes[];
	};
}

/** Dinheiro negativo é o único caso de vermelho num número desta tela. */
function valorComSinal(v: number) {
	return v < 0 ? <span className="text-danger">{fmtBRL(v)}</span> : fmtBRL(v);
}

export default function GeralTab({ data }: Props) {
	const {
		receitaPedidos,
		custoPedidos,
		lucroPedidos,
		receitaAcertos,
		acertosPendentes,
		totalPendenteAcertos,
		receitaTotal,
		custoTotal,
		grafico,
	} = data;

	const lucroTotal = receitaTotal - custoTotal;
	const maxBar = Math.max(...grafico.map(g => g.pedidos + g.acertos), 1);

	return (
		<div className="flex flex-col gap-4">
			{/* KPIs principais — uma coluna no celular, senão o valor em text-2xl estoura 360px */}
			<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
				<Card>
					<Stat
						rotulo="Receita total (mês)"
						valor={fmtBRL(receitaTotal)}
						nota="pedidos + acertos"
					/>
				</Card>
				<Card>
					<Stat rotulo="Custos (mês)" valor={fmtBRL(custoTotal)} />
				</Card>
				<Card>
					<Stat rotulo="Lucro estimado (mês)" valor={valorComSinal(lucroTotal)} />
				</Card>
				<Card>
					<Stat
						rotulo="Acertos pendentes"
						valor={fmtBRL(totalPendenteAcertos)}
						nota={`${acertosPendentes} acerto${acertosPendentes !== 1 ? "s" : ""}`}
					/>
				</Card>
			</div>

			{/* Detalhes por fonte */}
			<div className="grid grid-cols-1 gap-3 md:grid-cols-2">
				<Card title="Pedidos este mês">
					<dl className="flex flex-col gap-2 text-sm">
						<div className="flex justify-between gap-3">
							<dt className="text-mid-gray">Receita</dt>
							<dd className="font-medium text-ink tabular-nums">{fmtBRL(receitaPedidos)}</dd>
						</div>
						<div className="flex justify-between gap-3">
							<dt className="text-mid-gray">Custos</dt>
							<dd className="font-medium text-ink tabular-nums">{fmtBRL(custoPedidos)}</dd>
						</div>
						<div className="mt-1 flex justify-between gap-3 border-t border-hairline pt-2 font-semibold">
							<dt className="text-ink">Lucro</dt>
							<dd className="text-ink tabular-nums">{valorComSinal(lucroPedidos)}</dd>
						</div>
					</dl>
				</Card>

				<Card title="Comissão este mês">
					<dl className="flex flex-col gap-2 text-sm">
						<div className="flex justify-between gap-3">
							<dt className="text-mid-gray">Acertos recebidos</dt>
							<dd className="font-medium text-ink tabular-nums">{fmtBRL(receitaAcertos)}</dd>
						</div>
						<div className="mt-1 flex justify-between gap-3 border-t border-hairline pt-2">
							<dt className="flex items-center gap-1.5 text-mid-gray">
								{acertosPendentes > 0 && (
									<span aria-hidden className="size-1.5 shrink-0 rounded-full bg-warning" />
								)}
								Ainda pendente
							</dt>
							<dd className="font-medium text-ink tabular-nums">
								{fmtBRL(totalPendenteAcertos)}
							</dd>
						</div>
					</dl>
				</Card>
			</div>

			{/* Gráfico últimos 6 meses */}
			<Card title="Receita — últimos 6 meses">
				<div className="flex flex-col gap-2.5">
					{grafico.map(g => {
						const total = g.pedidos + g.acertos;
						const pctPedidos = maxBar > 0 ? (g.pedidos / maxBar) * 100 : 0;
						const pctAcertos = maxBar > 0 ? (g.acertos / maxBar) * 100 : 0;
						return (
							<div key={g.label} className="flex items-center gap-3">
								<span className="w-12 shrink-0 text-right text-xs text-mid-gray">{g.label}</span>
								<div className="flex min-w-0 flex-1 flex-col gap-0.5">
									{pctPedidos > 0 && (
										<div
											className="h-2 rounded-sm bg-primary"
											style={{ width: `${pctPedidos}%` }}
											title={`Pedidos: ${fmtBRL(g.pedidos)}`}
										/>
									)}
									{pctAcertos > 0 && (
										<div
											className="h-2 rounded-sm bg-neutral-400"
											style={{ width: `${pctAcertos}%` }}
											title={`Acertos: ${fmtBRL(g.acertos)}`}
										/>
									)}
									{pctPedidos === 0 && pctAcertos === 0 && (
										<div className="h-2 w-full rounded-sm bg-canvas" />
									)}
								</div>
								<span className="w-24 shrink-0 text-right text-xs font-medium text-ink tabular-nums">
									{total > 0 ? fmtBRL(total) : "—"}
								</span>
							</div>
						);
					})}
				</div>

				<div className="mt-4 flex items-center gap-4 border-t border-hairline pt-3 text-xs text-mid-gray">
					<span className="flex items-center gap-1.5">
						<span aria-hidden className="inline-block h-2 w-3 rounded-sm bg-primary" />
						Pedidos
					</span>
					<span className="flex items-center gap-1.5">
						<span aria-hidden className="inline-block h-2 w-3 rounded-sm bg-neutral-400" />
						Acertos
					</span>
				</div>
			</Card>
		</div>
	);
}
