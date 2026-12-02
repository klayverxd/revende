"use client";

import { DataTable, type ColunaTabela } from "@/components/ui";
import { fmtData } from "@/lib/format";
import { ROTULO_MOVIMENTO, type TipoMovimento } from "@/modules/consignado";

export interface MovimentoRow {
	readonly movimentoId: string;
	readonly tipo: TipoMovimento;
	readonly delta: number;
	readonly data: string;
	readonly modeloNome: string;
	readonly motivo: string | null;
}

interface Props {
	readonly movimentos: readonly MovimentoRow[];
}

/**
 * As últimas linhas do livro, na visão geral da loja.
 *
 * Substituiu "Últimos envios", que lia `envio` e, depois da conversão da
 * migration 030, só sabia falar do passado. A linha completa fica na aba
 * Saldo; aqui são as seis últimas, para a pergunta "o que andou acontecendo".
 */
const COLUNAS: ColunaTabela<MovimentoRow>[] = [
	{
		id: "data",
		cabecalho: "Data",
		larguraClasse: "w-28",
		ordenarPor: m => m.data,
		celula: m => <span className="text-ink/75 tabular-nums">{fmtData(m.data)}</span>,
	},
	{
		id: "tipo",
		cabecalho: "Movimento",
		ordenarPor: m => m.tipo,
		celula: m => (
			<span className="font-medium text-ink">{ROTULO_MOVIMENTO[m.tipo]}</span>
		),
	},
	{
		id: "produto",
		cabecalho: "Produto",
		soDesktop: true,
		ordenarPor: m => m.modeloNome,
		celula: m => (
			<span className="text-ink/75">
				{m.modeloNome}
				{m.motivo && <span className="text-mid-gray"> · {m.motivo}</span>}
			</span>
		),
	},
	{
		id: "qtd",
		cabecalho: "Peças",
		alinhamento: "direita",
		ordenarPor: m => m.delta,
		celula: m => (
			<span className="tabular-nums text-ink/75">
				{m.delta > 0 ? `+${m.delta}` : m.delta}
			</span>
		),
	},
];

export default function UltimasMovimentacoes({ movimentos }: Props) {
	return (
		<DataTable
			titulo="Últimas movimentações desta loja"
			linhas={movimentos}
			colunas={COLUNAS}
			chave={m => m.movimentoId}
			vazio="Nada movimentado ainda. Use Movimentar para enviar as primeiras peças."
		/>
	);
}
