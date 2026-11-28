"use client";

import { useMemo, useState } from "react";
import {
	Card,
	DataTable,
	EmptyState,
	RowActionsMenu,
	SegmentedControl,
	Select,
	type ColunaTabela,
} from "@/components/ui";
import { buttonClasses } from "@/components/ui/button-classes";
import { fmtBRL, fmtData, fmtQtd } from "@/lib/format";
import Link from "next/link";
import { Plus } from "lucide-react";

export interface VendaDiretaRow {
	venda_id: string;
	data_venda: string;
	total_itens: number;
	canal: "PRESENCIAL" | "WHATSAPP" | "FEIRA" | "EVENTO" | "INSTAGRAM" | "OUTRO";
	forma_pagamento: "PIX" | "DINHEIRO" | "CARTAO" | "OUTRO";
	valor_total: number;
	cliente_nome: string | null;
}

interface Props {
	readonly vendas: VendaDiretaRow[];
}

type Periodo = "HOJE" | "SEMANA" | "MES";
type CanalFiltro = "TODOS" | VendaDiretaRow["canal"];

const PERIODOS: readonly { value: Periodo; label: string }[] = [
	{ value: "HOJE", label: "Hoje" },
	{ value: "SEMANA", label: "Semana" },
	{ value: "MES", label: "Mês" },
];

const CANAL_LABEL: Record<VendaDiretaRow["canal"], string> = {
	PRESENCIAL: "Presencial",
	WHATSAPP: "WhatsApp",
	FEIRA: "Feira",
	EVENTO: "Evento",
	INSTAGRAM: "Instagram",
	OUTRO: "Outro",
};

const PAGAMENTO_LABEL: Record<VendaDiretaRow["forma_pagamento"], string> = {
	PIX: "PIX",
	DINHEIRO: "Dinheiro",
	CARTAO: "Cartão",
	OUTRO: "Outro",
};

const CANAL_OPTIONS = [
	{ value: "TODOS", label: "Todos os canais" },
	...(Object.keys(CANAL_LABEL) as VendaDiretaRow["canal"][]).map(c => ({
		value: c,
		label: CANAL_LABEL[c],
	})),
];

function isNoPeriodo(dataVenda: string, periodo: Periodo) {
	const hoje = new Date();
	const d = new Date(`${dataVenda}T00:00:00`);
	const diffDias = Math.floor(
		(hoje.getTime() - d.getTime()) / (1000 * 60 * 60 * 24)
	);
	if (periodo === "HOJE") return diffDias === 0;
	if (periodo === "SEMANA") return diffDias <= 7;
	return diffDias <= 31;
}

export default function VendaDiretaTable({ vendas }: Props) {
	const [periodo, setPeriodo] = useState<Periodo>("MES");
	const [canal, setCanal] = useState<CanalFiltro>("TODOS");

	const filtered = useMemo(() => {
		return vendas.filter(v => {
			if (!isNoPeriodo(v.data_venda, periodo)) return false;
			if (canal !== "TODOS" && v.canal !== canal) return false;
			return true;
		});
	}, [vendas, periodo, canal]);

	const colunas: ColunaTabela<VendaDiretaRow>[] = useMemo(
		() => [
			{
				id: "data",
				cabecalho: "Data",
				ordenarPor: v => v.data_venda,
				celula: v => <span className="tabular-nums">{fmtData(v.data_venda)}</span>,
			},
			{
				id: "itens",
				cabecalho: "Itens",
				alinhamento: "direita",
				soDesktop: true,
				ordenarPor: v => v.total_itens,
				celula: v => fmtQtd(v.total_itens),
			},
			{
				id: "cliente",
				cabecalho: "Cliente",
				soDesktop: true,
				ordenarPor: v => v.cliente_nome,
				celula: v => v.cliente_nome ?? "—",
			},
			{
				id: "canal",
				cabecalho: "Canal",
				ordenarPor: v => CANAL_LABEL[v.canal],
				celula: v => CANAL_LABEL[v.canal],
			},
			{
				id: "pagamento",
				cabecalho: "Pagamento",
				soDesktop: true,
				ordenarPor: v => PAGAMENTO_LABEL[v.forma_pagamento],
				celula: v => PAGAMENTO_LABEL[v.forma_pagamento],
			},
			{
				id: "valor",
				cabecalho: "Valor",
				alinhamento: "direita",
				ordenarPor: v => v.valor_total,
				celula: v => <span className="font-semibold text-ink">{fmtBRL(v.valor_total)}</span>,
			},
			{
				id: "acoes",
				cabecalho: <span className="sr-only">Ações</span>,
				alinhamento: "direita",
				larguraClasse: "w-12",
				celula: v => (
					<RowActionsMenu
						label={`Venda de ${fmtData(v.data_venda)}`}
						actions={[
							{
								label: "Ver detalhes",
								href: `/venda-direta/${v.venda_id}`,
							},
						]}
					/>
				),
			},
		],
		[]
	);

	const total = filtered.reduce((acc, v) => acc + v.valor_total, 0);

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-center gap-3">
				<SegmentedControl
					label="Período"
					options={PERIODOS}
					value={periodo}
					onChange={setPeriodo}
				/>
				<Select
					aria-label="Filtrar por canal"
					options={CANAL_OPTIONS}
					value={canal}
					onChange={e => setCanal(e.target.value as CanalFiltro)}
					className="w-48"
				/>
			</div>

			<Card>
				<DataTable
					titulo="Vendas diretas do período"
					colunas={colunas}
					linhas={filtered}
					chave={v => v.venda_id}
					vazio={
						<EmptyState
							titulo="Nenhuma venda neste filtro"
							descricao="Troque o período ou o canal — ou registre a primeira venda direta."
							acao={
								<Link href="/venda-direta/nova" className={buttonClasses()}>
									<Plus aria-hidden />
									Nova venda
								</Link>
							}
						/>
					}
				/>
			</Card>

			{filtered.length > 0 && (
				<p className="text-sm text-ink/70">
					{filtered.length} venda{filtered.length !== 1 ? "s" : ""} &bull; Total:{" "}
					<span className="font-semibold text-ink tabular-nums">{fmtBRL(total)}</span>
				</p>
			)}
		</div>
	);
}
