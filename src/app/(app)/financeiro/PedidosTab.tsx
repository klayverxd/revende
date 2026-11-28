"use client";

import Link from "next/link";
import { Card, DataTable, Stat, type ColunaTabela } from "@/components/ui";
import { fmtBRL, fmtData, fmtPct } from "@/lib/format";
import type { PedidoFinanceiroRow } from "./actions";

const CANAL_LABEL: Record<string, string> = {
	PRESENCIAL: "Presencial",
	WHATSAPP: "WhatsApp",
	INSTAGRAM: "Instagram",
	SHOPEE: "Shopee",
};

const STATUS_LABEL: Record<string, string> = {
	NOVO: "Novo",
	EM_MODELAGEM: "Em modelagem",
	AGUARDANDO_IMPRESSAO: "Ag. impressão",
	IMPRIMINDO: "Imprimindo",
	EM_ACABAMENTO: "Em acabamento",
	PRONTO: "Pronto",
	ENVIADO: "Enviado",
	ENTREGUE: "Entregue",
};

interface Props {
	readonly data: {
		receitaTotal: number;
		custoTotal: number;
		lucroTotal: number;
		margem: number | null;
		porCanal: Array<{ canal: string; count: number; receita: number }>;
		pedidos: PedidoFinanceiroRow[];
	};
}

/** Dinheiro negativo é o único caso de vermelho num número desta tela. */
function valorComSinal(v: number) {
	return v < 0 ? <span className="text-danger">{fmtBRL(v)}</span> : fmtBRL(v);
}

const COLUNAS: ColunaTabela<PedidoFinanceiroRow>[] = [
	{
		id: "pedido",
		cabecalho: "Pedido",
		ordenarPor: p => p.numero_pedido,
		celula: p => (
			<>
				<Link
					href={`/pedidos/${p.pedido_id}`}
					className="font-medium text-primary hover:underline"
				>
					{p.numero_pedido}
				</Link>
				<span className="mt-0.5 block text-xs text-mid-gray">{fmtData(p.data_pedido)}</span>
			</>
		),
	},
	{
		id: "cliente",
		cabecalho: "Cliente",
		soDesktop: true,
		ordenarPor: p => p.cliente_nome,
		celula: p => p.cliente_nome ?? <span className="text-ink/60">—</span>,
	},
	{
		id: "canal",
		cabecalho: "Canal",
		soDesktop: true,
		ordenarPor: p => CANAL_LABEL[p.canal] ?? p.canal,
		celula: p => <span className="text-mid-gray">{CANAL_LABEL[p.canal] ?? p.canal}</span>,
	},
	{
		id: "status",
		cabecalho: "Status",
		soDesktop: true,
		ordenarPor: p => STATUS_LABEL[p.status] ?? p.status,
		celula: p => <span className="text-mid-gray">{STATUS_LABEL[p.status] ?? p.status}</span>,
	},
	{
		id: "receita",
		cabecalho: "Receita",
		alinhamento: "direita",
		ordenarPor: p => p.receita,
		celula: p => <span className="font-medium text-ink">{fmtBRL(p.receita)}</span>,
	},
	{
		id: "custo",
		cabecalho: "Custo",
		alinhamento: "direita",
		soDesktop: true,
		ordenarPor: p => p.custo,
		celula: p => <span className="text-mid-gray">{fmtBRL(p.custo)}</span>,
	},
	{
		id: "lucro",
		cabecalho: "Lucro",
		alinhamento: "direita",
		ordenarPor: p => p.lucro,
		celula: p => <span className="font-semibold">{valorComSinal(p.lucro)}</span>,
	},
];

export default function PedidosTab({ data }: Props) {
	const { receitaTotal, custoTotal, lucroTotal, margem, porCanal, pedidos } = data;
	const maxReceita = Math.max(...porCanal.map(c => c.receita), 1);

	return (
		<div className="flex flex-col gap-4">
			<div className="grid grid-cols-1 gap-3 xl:grid-cols-3">
				{/* KPIs */}
				{/* Uma coluna no celular: o valor em text-2xl não cabe em meia tela de 360px */}
				<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:col-span-2 xl:grid-cols-4">
					<Card>
						<Stat rotulo="Receita" valor={fmtBRL(receitaTotal)} />
					</Card>
					<Card>
						<Stat rotulo="Custos" valor={fmtBRL(custoTotal)} />
					</Card>
					<Card>
						<Stat rotulo="Lucro" valor={valorComSinal(lucroTotal)} />
					</Card>
					<Card>
						<Stat
							rotulo="Margem"
							valor={
								margem != null && margem < 0 ? (
									<span className="text-danger">{fmtPct(margem)}</span>
								) : (
									fmtPct(margem)
								)
							}
						/>
					</Card>
				</div>

				{/* Receita por canal */}
				{porCanal.length > 0 && (
					<Card title="Por canal">
						<div className="flex flex-col gap-2.5">
							{porCanal.map(c => {
								const pct = maxReceita > 0 ? Math.round((c.receita / maxReceita) * 100) : 0;
								return (
									<div key={c.canal} className="flex items-center gap-2">
										<span className="w-20 shrink-0 truncate text-xs text-mid-gray">
											{CANAL_LABEL[c.canal] ?? c.canal}
										</span>
										<div className="h-1.5 min-w-0 flex-1 rounded-full bg-canvas">
											<div
												className="h-1.5 rounded-full bg-primary"
												style={{ width: `${pct}%` }}
												title={`${CANAL_LABEL[c.canal] ?? c.canal}: ${fmtBRL(c.receita)}`}
											/>
										</div>
										<span className="w-6 shrink-0 text-right text-xs font-medium text-ink tabular-nums">
											{c.count}
										</span>
									</div>
								);
							})}
						</div>
					</Card>
				)}
			</div>

			{/* Tabela de pedidos */}
			<Card>
				<DataTable
					titulo="Pedidos do período, com receita, custo e lucro"
					colunas={COLUNAS}
					linhas={pedidos}
					chave={p => p.pedido_id}
					vazio="Nenhum pedido neste período. Troque o mês acima ou registre um pedido novo."
				/>
			</Card>
		</div>
	);
}
