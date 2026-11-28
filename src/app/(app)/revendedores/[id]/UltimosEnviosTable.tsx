"use client";

import Link from "next/link";
import { Badge, DataTable, type ColunaTabela } from "@/components/ui";
import { buttonClasses } from "@/components/ui/button-classes";
import { fmtData } from "@/lib/format";

export interface UltimoEnvioRow {
	envio_id: string;
	data_envio: string;
	status: string;
	enviado: number;
	vendido: number;
	/** Só faz sentido mostrar o vendido depois da conferência. */
	vendidoVisivel: boolean;
}

interface Props {
	readonly envios: readonly UltimoEnvioRow[];
}

function statusVariant(s: string) {
	if (s === "ABERTO") return "info" as const;
	if (s === "CONFERIDO") return "warning" as const;
	return "success" as const;
}

function statusLabel(s: string) {
	if (s === "ABERTO") return "Aberto";
	if (s === "CONFERIDO") return "Conferido";
	return "Encerrado";
}

const COLUNAS: ColunaTabela<UltimoEnvioRow>[] = [
	{
		id: "data",
		cabecalho: "Data",
		larguraClasse: "w-28",
		ordenarPor: e => e.data_envio,
		celula: e => <span className="text-ink/75 tabular-nums">{fmtData(e.data_envio)}</span>,
	},
	{
		id: "enviado",
		cabecalho: "Itens enviados",
		alinhamento: "direita",
		ordenarPor: e => e.enviado,
		celula: e => <span className="text-ink/75">{e.enviado}</span>,
	},
	{
		id: "vendido",
		cabecalho: "Itens vendidos",
		alinhamento: "direita",
		soDesktop: true,
		ordenarPor: e => (e.vendidoVisivel ? e.vendido : null),
		celula: e => <span className="text-ink/75">{e.vendidoVisivel ? e.vendido : "—"}</span>,
	},
	{
		id: "status",
		cabecalho: "Status",
		ordenarPor: e => e.status,
		celula: e => <Badge variant={statusVariant(e.status)}>{statusLabel(e.status)}</Badge>,
	},
	{
		id: "acoes",
		cabecalho: <span className="sr-only">Ações</span>,
		alinhamento: "direita",
		larguraClasse: "w-20",
		celula: e => (
			<Link
				href={`/envios/${e.envio_id}`}
				className={buttonClasses({ variant: "ghost", size: "sm" })}
			>
				Ver
			</Link>
		),
	},
];

export default function UltimosEnviosTable({ envios }: Props) {
	return (
		<DataTable
			titulo="Últimos envios deste revendedor"
			colunas={COLUNAS}
			linhas={envios}
			chave={e => e.envio_id}
			vazio="Nenhum envio registrado ainda. Registre o primeiro envio para esta loja."
		/>
	);
}
