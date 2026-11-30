"use client";

import { useMemo, useState } from "react";
import {
	Badge,
	Card,
	DataTable,
	Input,
	RowActionsMenu,
	SegmentedControl,
	type ColunaTabela,
} from "@/components/ui";
import { fmtData } from "@/lib/format";

export interface EnvioRow {
	envio_id: string;
	revendedor_id: string;
	revendedor_nome: string;
	data_envio: string;
	total_itens: number;
	total_unidades: number;
	total_restante: number;
	status: "ABERTO" | "CONFERIDO" | "ENCERRADO";
}

type Filtro = "TODOS" | "COM_ITENS" | "AG_PAGAMENTO" | "ENCERRADO";

interface Props {
	readonly envios: EnvioRow[];
}

function getSituacao(e: EnvioRow): "com_itens" | "ag_pagamento" | "encerrado" {
	if (e.total_restante > 0) return "com_itens";
	if (e.status === "ENCERRADO") return "encerrado";
	return "ag_pagamento";
}

const COLUNAS: ColunaTabela<EnvioRow>[] = [
	{
		id: "revendedor",
		cabecalho: "Revendedor",
		ordenarPor: e => e.revendedor_nome,
		celula: e => <span className="font-medium text-ink">{e.revendedor_nome}</span>,
	},
	{
		id: "data",
		cabecalho: "Data",
		larguraClasse: "w-28",
		ordenarPor: e => e.data_envio,
		celula: e => <span className="text-ink/75 tabular-nums">{fmtData(e.data_envio)}</span>,
	},
	{
		id: "itens",
		cabecalho: "Itens",
		alinhamento: "direita",
		soDesktop: true,
		ordenarPor: e => e.total_unidades,
		celula: e => (
			<span className="text-ink/75">
				{e.total_itens} prod. · {e.total_unidades} un.
			</span>
		),
	},
	{
		id: "situacao",
		cabecalho: "Situação",
		ordenarPor: e => getSituacao(e),
		celula: e => {
			const situacao = getSituacao(e);
			if (situacao === "com_itens") {
				return <Badge variant="warning">{e.total_restante} un. com revendedor</Badge>;
			}
			if (situacao === "ag_pagamento") {
				return <Badge variant="info">Aguardando pagamento</Badge>;
			}
			return <Badge variant="success">Encerrado</Badge>;
		},
	},
	{
		id: "acoes",
		cabecalho: <span className="sr-only">Ações</span>,
		alinhamento: "direita",
		larguraClasse: "w-12",
		celula: e => {
			const situacao = getSituacao(e);
			return (
				<RowActionsMenu
					label={`Envio ${e.envio_id.slice(0, 8)}`}
					actions={[
						{ label: "Ver detalhes", href: `/envios/${e.envio_id}` },
						...(e.total_restante > 0
							? [{ label: "Conferir", href: `/conferencias/revendedor/${e.revendedor_id}` }]
							: []),
						...(situacao === "com_itens"
							? []
							: [
									{ label: "Registrar devolução", href: `/envios/${e.envio_id}/devolucao` },
									{ label: "Ver acerto", href: `/financeiro` },
								]),
					]}
				/>
			);
		},
	},
];

export default function EnviosTable({ envios }: Props) {
	const [filtro, setFiltro] = useState<Filtro>("TODOS");
	const [search, setSearch] = useState("");

	const filtered = useMemo(() => {
		let result = envios;
		if (filtro === "COM_ITENS") result = envios.filter(e => e.total_restante > 0);
		else if (filtro === "AG_PAGAMENTO") result = envios.filter(e => e.total_restante === 0 && e.status !== "ENCERRADO");
		else if (filtro === "ENCERRADO") result = envios.filter(e => e.status === "ENCERRADO");
		if (search.trim()) {
			const term = search.toLowerCase();
			result = result.filter(e => e.revendedor_nome.toLowerCase().includes(term));
		}
		return result;
	}, [envios, filtro, search]);

	const counts = useMemo(() => ({
		com_itens: envios.filter(e => e.total_restante > 0).length,
		ag_pagamento: envios.filter(e => e.total_restante === 0 && e.status !== "ENCERRADO").length,
		encerrado: envios.filter(e => e.status === "ENCERRADO").length,
	}), [envios]);

	const abas: { value: Filtro; label: string }[] = [
		{ value: "TODOS", label: `Todos (${envios.length})` },
		{ value: "COM_ITENS", label: `Com itens (${counts.com_itens})` },
		{ value: "AG_PAGAMENTO", label: `Ag. pagamento (${counts.ag_pagamento})` },
		{ value: "ENCERRADO", label: `Encerrados (${counts.encerrado})` },
	];

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-center gap-3">
				<div className="-mx-4 min-w-0 max-w-full overflow-x-auto overscroll-x-contain px-4 sm:mx-0 sm:px-0">
					<SegmentedControl
						label="Filtrar envios por situação"
						options={abas}
						value={filtro}
						onChange={setFiltro}
					/>
				</div>
				<Input
					type="search"
					aria-label="Buscar por revendedor"
					placeholder="Buscar por revendedor..."
					value={search}
					onChange={e => setSearch(e.target.value)}
					className="w-full sm:w-56"
				/>
			</div>

			<Card>
				<DataTable
					titulo="Envios para revendedores"
					colunas={COLUNAS}
					linhas={filtered}
					chave={e => e.envio_id}
					vazio="Nenhum envio encontrado. Registre o primeiro envio para uma loja."
				/>
			</Card>
		</div>
	);
}
