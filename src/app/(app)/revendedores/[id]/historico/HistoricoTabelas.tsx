"use client";

import Link from "next/link";
import { Badge, DataTable, type ColunaTabela } from "@/components/ui";
import { fmtBRL, fmtData } from "@/lib/format";

function pct(num: number, den: number) {
	if (!den) return "—";
	return `${Math.round((num / den) * 100)}%`;
}

// ── Em consignação agora ────────────────────────────────────────────────────

export interface LinhaConsignacao {
	envio_item_id: string;
	envio_id: string;
	data_envio: string;
	produto_nome: string | null;
	restante: number;
}

const COLUNAS_CONSIGNACAO: ColunaTabela<LinhaConsignacao>[] = [
	{
		id: "envio",
		cabecalho: "Envio",
		larguraClasse: "w-28",
		ordenarPor: l => l.data_envio,
		celula: l => (
			<span className="text-xs whitespace-nowrap text-mid-gray tabular-nums">
				{fmtData(l.data_envio)}
			</span>
		),
	},
	{
		id: "produto",
		cabecalho: "Produto",
		ordenarPor: l => l.produto_nome,
		celula: l =>
			l.produto_nome ? (
				<span className="font-medium text-ink uppercase">{l.produto_nome}</span>
			) : (
				<span className="text-mid-gray">—</span>
			),
	},
	{
		id: "restante",
		cabecalho: "Restante",
		alinhamento: "direita",
		ordenarPor: l => l.restante,
		celula: l => <span className="font-semibold text-ink">{l.restante}</span>,
	},
	{
		id: "acoes",
		cabecalho: <span className="sr-only">Ações</span>,
		alinhamento: "direita",
		larguraClasse: "w-16",
		celula: l => (
			<Link href={`/envios/${l.envio_id}`} className="text-xs text-primary hover:underline">
				Abrir
			</Link>
		),
	},
];

export function TabelaConsignacao({ linhas }: Readonly<{ linhas: LinhaConsignacao[] }>) {
	return (
		<DataTable
			titulo="Itens ainda em consignação com este revendedor"
			colunas={COLUNAS_CONSIGNACAO}
			linhas={linhas}
			chave={l => l.envio_item_id}
			vazio="Nada em consignação com esta loja agora."
		/>
	);
}

// ── Ranking de produtos ─────────────────────────────────────────────────────

export interface LinhaProduto {
	codigo: string;
	nome: string;
	enviado: number;
	vendido: number;
}

const COLUNAS_PRODUTOS: ColunaTabela<LinhaProduto>[] = [
	{
		id: "produto",
		cabecalho: "Produto",
		ordenarPor: p => p.nome,
		celula: p => (
			<>
				<span className="font-medium text-ink uppercase">{p.nome}</span>
				<span className="ml-1 font-mono text-xs text-mid-gray">{p.codigo}</span>
			</>
		),
	},
	{
		id: "enviado",
		cabecalho: "Enviado",
		alinhamento: "direita",
		ordenarPor: p => p.enviado,
		celula: p => <span className="text-ink/75">{p.enviado}</span>,
	},
	{
		id: "vendido",
		cabecalho: "Vendido",
		alinhamento: "direita",
		ordenarPor: p => p.vendido,
		celula: p => <span className="text-ink/75">{p.vendido}</span>,
	},
	{
		id: "taxa",
		cabecalho: "Taxa",
		alinhamento: "direita",
		ordenarPor: p => (p.enviado ? p.vendido / p.enviado : -1),
		celula: p => <span className="font-medium text-ink">{pct(p.vendido, p.enviado)}</span>,
	},
];

export function TabelaProdutos({ linhas }: Readonly<{ linhas: LinhaProduto[] }>) {
	return (
		<DataTable
			titulo="Produtos enviados para este revendedor"
			colunas={COLUNAS_PRODUTOS}
			linhas={linhas}
			chave={p => p.codigo}
			vazio="Nenhum produto enviado para esta loja ainda."
		/>
	);
}

// ── Acertos ─────────────────────────────────────────────────────────────────

export interface LinhaAcerto {
	acerto_id: string;
	envio_id: string | null;
	data: string;
	data_envio: string | null;
	modelo_acerto: string;
	valor: number | null;
	repassado: number | null;
	recebido: boolean;
}

const COLUNAS_ACERTOS: ColunaTabela<LinhaAcerto>[] = [
	{
		id: "data",
		cabecalho: "Data",
		larguraClasse: "w-28",
		ordenarPor: a => a.data,
		celula: a => (
			<span className="whitespace-nowrap text-ink/75 tabular-nums">{fmtData(a.data)}</span>
		),
	},
	{
		id: "modelo",
		cabecalho: "Modelo",
		soDesktop: true,
		ordenarPor: a => a.modelo_acerto,
		celula: a => (
			<span className="text-xs text-mid-gray">
				{a.modelo_acerto === "COMISSAO" ? "Comissão" : "Valor mínimo"}
			</span>
		),
	},
	{
		id: "valor",
		cabecalho: "Valor",
		alinhamento: "direita",
		ordenarPor: a => a.valor,
		celula: a => <span className="font-medium text-ink">{fmtBRL(a.valor)}</span>,
	},
	{
		id: "repassado",
		cabecalho: "Repassado",
		alinhamento: "direita",
		soDesktop: true,
		ordenarPor: a => a.repassado,
		celula: a => <span className="text-ink/75">{fmtBRL(a.repassado)}</span>,
	},
	{
		id: "status",
		cabecalho: "Status",
		ordenarPor: a => (a.recebido ? 1 : 0),
		celula: a => (
			<Badge variant={a.recebido ? "success" : "warning"}>
				{a.recebido ? "Recebido" : "Pendente"}
			</Badge>
		),
	},
	{
		id: "envio",
		cabecalho: "Envio",
		soDesktop: true,
		larguraClasse: "w-24",
		celula: a =>
			a.data_envio && a.envio_id ? (
				<Link href={`/envios/${a.envio_id}`} className="text-xs text-primary hover:underline">
					{fmtData(a.data_envio)}
				</Link>
			) : (
				<span className="text-xs text-mid-gray">—</span>
			),
	},
];

export function TabelaAcertos({ linhas }: Readonly<{ linhas: LinhaAcerto[] }>) {
	return (
		<DataTable
			titulo="Acertos deste revendedor"
			colunas={COLUNAS_ACERTOS}
			linhas={linhas}
			chave={a => a.acerto_id}
			vazio="Nenhum acerto registrado."
		/>
	);
}
