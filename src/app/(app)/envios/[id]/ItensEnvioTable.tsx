"use client";

import { DataTable, type ColunaTabela } from "@/components/ui";
import { fmtBRL } from "@/lib/format";

export interface ItemEnvio {
	envio_item_id: string;
	nome: string;
	codigo: string | null;
	modelo_acerto: string;
	qtd_enviada: number;
	qtd_vendida: number;
	qtd_devolvida: number;
	em_consignacao: number;
	preco_unitario: number | null;
	valor_minimo_unit: number | null;
}

interface Props {
	readonly itens: readonly ItemEnvio[];
	readonly rotuloPreco: string;
	readonly totalEnviado: number;
	readonly totalVendido: number;
	readonly totalDevolvido: number;
	readonly totalConsignado: number;
}

/**
 * Tabela de itens do envio.
 *
 * Vive num arquivo próprio porque `DataTable` é componente de cliente e a
 * página do envio é Server Component — as funções de célula não atravessam
 * essa fronteira.
 */
export default function ItensEnvioTable({
	itens,
	rotuloPreco,
	totalEnviado,
	totalVendido,
	totalDevolvido,
	totalConsignado,
}: Props) {
	const colunas: ColunaTabela<ItemEnvio>[] = [
		{
			id: "produto",
			cabecalho: "Produto",
			ordenarPor: i => i.nome,
			celula: i => (
				<>
					<span className="font-medium text-ink">{i.nome}</span>
					{i.codigo && <span className="block font-mono text-xs text-mid-gray">{i.codigo}</span>}
				</>
			),
		},
		{
			id: "enviado",
			cabecalho: "Enviado",
			alinhamento: "direita",
			ordenarPor: i => i.qtd_enviada,
			celula: i => <span className="text-ink/75">{i.qtd_enviada}</span>,
		},
		{
			id: "vendido",
			cabecalho: "Vendido",
			alinhamento: "direita",
			soDesktop: true,
			ordenarPor: i => i.qtd_vendida,
			celula: i => <span className="text-ink/75">{i.qtd_vendida}</span>,
		},
		{
			id: "devolvido",
			cabecalho: "Devolvido",
			alinhamento: "direita",
			soDesktop: true,
			ordenarPor: i => i.qtd_devolvida,
			celula: i => <span className="text-ink/75">{i.qtd_devolvida}</span>,
		},
		{
			id: "consignacao",
			cabecalho: "Em consignação",
			alinhamento: "direita",
			ordenarPor: i => i.em_consignacao,
			celula: i => <span className="font-semibold text-ink">{i.em_consignacao}</span>,
		},
		{
			id: "preco",
			cabecalho: rotuloPreco,
			alinhamento: "direita",
			soDesktop: true,
			ordenarPor: i =>
				i.modelo_acerto === "VALOR_MINIMO" ? i.valor_minimo_unit : i.preco_unitario,
			celula: i => {
				const preco =
					i.modelo_acerto === "VALOR_MINIMO" ? i.valor_minimo_unit : i.preco_unitario;
				return <span className="text-ink/75">{fmtBRL(preco)}</span>;
			},
		},
	];

	return (
		<DataTable
			titulo="Itens do envio"
			colunas={colunas}
			linhas={itens}
			chave={i => i.envio_item_id}
			vazio="Nenhum item neste envio."
			rodape={() => (
				<>
					<td className="py-2.5 pr-2 pl-4 sm:pl-5">Total</td>
					<td className="py-2.5 pr-2 pl-2 text-right tabular-nums">{totalEnviado}</td>
					<td className="hidden py-2.5 pr-2 pl-2 text-right tabular-nums sm:table-cell">
						{totalVendido}
					</td>
					<td className="hidden py-2.5 pr-2 pl-2 text-right tabular-nums sm:table-cell">
						{totalDevolvido}
					</td>
					<td className="py-2.5 pr-2 pl-2 text-right tabular-nums">{totalConsignado}</td>
					<td className="hidden py-2.5 pr-4 pl-2 sm:table-cell sm:pr-5" />
				</>
			)}
		/>
	);
}
