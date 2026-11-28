"use client";

import { DataTable, type ColunaTabela } from "@/components/ui";
import { fmtBRL } from "@/lib/format";

export interface TopRevendedor {
	revendedor_id: string;
	nome: string;
	total: number;
}

const COLUNAS: ColunaTabela<TopRevendedor>[] = [
	{
		id: "nome",
		cabecalho: "Revendedor",
		ordenarPor: r => r.nome,
		celula: r => <span className="font-medium text-ink">{r.nome}</span>,
	},
	{
		id: "total",
		cabecalho: "Total",
		alinhamento: "direita",
		ordenarPor: r => r.total,
		celula: r => <span className="font-semibold text-ink">{fmtBRL(r.total)}</span>,
	},
];

/**
 * A tabela é de cliente porque `DataTable` ordena por coluna; os dados
 * continuam vindo prontos do Server Component.
 */
export default function TopRevendedoresTable({
	linhas,
}: {
	readonly linhas: readonly TopRevendedor[];
}) {
	return (
		<DataTable
			titulo="Revendedores com maior valor recebido no período"
			colunas={COLUNAS}
			linhas={linhas}
			chave={r => r.revendedor_id}
			vazio="Sem acertos recebidos no período. Registre um recebimento no Financeiro para ver o ranking."
		/>
	);
}
