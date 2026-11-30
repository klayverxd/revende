import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, PageHeading } from "@/components/ui";
import { buttonClasses } from "@/components/ui/button-classes";
import { fmtBRL, fmtData, fmtQtd } from "@/lib/format";

interface Props {
	params: Promise<{ id: string }>;
}

const PRECO_ORIGEM_LABEL: Record<string, string> = {
	MODELO: "Preço do modelo",
	REVENDEDOR: "Preço do revendedor",
	MANUAL: "Manual",
};

const CANAL_LABEL: Record<string, string> = {
	PRESENCIAL: "Presencial",
	WHATSAPP: "WhatsApp",
	FEIRA: "Feira",
	EVENTO: "Evento",
	INSTAGRAM: "Instagram",
	OUTRO: "Outro",
};

const PAGAMENTO_LABEL: Record<string, string> = {
	PIX: "PIX",
	DINHEIRO: "Dinheiro",
	CARTAO: "Cartão",
	OUTRO: "Outro",
};

/** Um dado da ficha da venda: rótulo pequeno, valor embaixo. */
function Ficha({
	rotulo,
	children,
	nota,
}: Readonly<{ rotulo: string; children: React.ReactNode; nota?: React.ReactNode }>) {
	return (
		<Card>
			<p className="text-xs text-mid-gray">{rotulo}</p>
			<p className="mt-1 text-sm font-medium text-ink">{children}</p>
			{nota && <p className="mt-1 text-xs text-mid-gray">{nota}</p>}
		</Card>
	);
}

export default async function VendaDiretaDetalhePage({ params }: Props) {
	const { id } = await params;
	const supabase = await createClient();

	const { data: venda, error: vendaError } = await supabase
		.from("venda_direta")
		.select(
			"venda_id, data_venda, canal, forma_pagamento, desconto, valor_total, observacao, cliente_nome, cliente_contato"
		)
		.eq("venda_id", id)
		.is("deleted_at", null)
		.single();

	if (vendaError || !venda) notFound();

	const { data: itensRaw, error: itensError } = await supabase
		.from("venda_direta_item")
		.select(
			"item_id, quantidade, preco_unitario, preco_origem, subtotal, modelo:modelo_id(nome, codigo)"
		)
		.eq("venda_id", id)
		.is("deleted_at", null);

	if (itensError) throw new Error(itensError.message);

	const itens = (itensRaw ?? []).map(i => {
		const modelo = i.modelo as unknown as {
			nome: string;
			codigo: string | null;
		} | null;
		return {
			item_id: i.item_id as string,
			nome: modelo?.nome ?? "Produto",
			codigo: modelo?.codigo ?? null,
			quantidade: (i.quantidade as number | null) ?? 0,
			preco_unitario: (i.preco_unitario as number | null) ?? 0,
			preco_origem: (i.preco_origem as string | null) ?? "MODELO",
			subtotal: (i.subtotal as number | null) ?? 0,
		};
	});

	const desconto = (venda.desconto as number | null) ?? 0;
	const valorTotal = (venda.valor_total as number | null) ?? 0;

	return (
		<div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
			<PageHeading
				titulo="Detalhes da venda"
				descricao={`Venda #${(venda.venda_id as string).slice(0, 8)} em ${fmtData(
					venda.data_venda as string
				)}`}
				acao={
					<Link href="/venda-direta" className={buttonClasses({ variant: "outline" })}>
						<ArrowLeft aria-hidden />
						Voltar
					</Link>
				}
			/>

			<div className="grid grid-cols-1 gap-3 md:grid-cols-2">
				<Ficha rotulo="Canal">
					{CANAL_LABEL[venda.canal as string] ?? (venda.canal as string)}
				</Ficha>
				<Ficha rotulo="Pagamento">
					{PAGAMENTO_LABEL[venda.forma_pagamento as string] ??
						(venda.forma_pagamento as string)}
				</Ficha>
				<Ficha
					rotulo="Cliente"
					nota={(venda.cliente_contato as string | null) ?? undefined}
				>
					{(venda.cliente_nome as string | null) ?? "Não informado"}
				</Ficha>
				<Ficha rotulo="Observação">
					<span className="font-normal whitespace-pre-wrap">
						{(venda.observacao as string | null) ?? "Sem observações"}
					</span>
				</Ficha>
			</div>

			{/* Tabela à mão: a página é Server Component e o DataTable recebe funções de célula */}
			<Card>
				<div className="-mx-4 overflow-x-auto overscroll-x-contain sm:-mx-5">
					<table className="w-full text-sm">
						<caption className="sr-only">Itens desta venda</caption>
						<thead>
							<tr className="border-b border-hairline text-xs text-mid-gray">
								<th scope="col" className="py-2 pr-2 pl-4 text-left font-medium sm:pl-5">
									Produto
								</th>
								<th scope="col" className="px-2 py-2 text-right font-medium">
									Qtd
								</th>
								<th scope="col" className="px-2 py-2 text-right font-medium">
									Preço un.
								</th>
								<th scope="col" className="hidden px-2 py-2 text-left font-medium sm:table-cell">
									Origem
								</th>
								<th scope="col" className="py-2 pr-4 pl-2 text-right font-medium sm:pr-5">
									Subtotal
								</th>
							</tr>
						</thead>
						<tbody>
							{itens.map(item => (
								<tr key={item.item_id} className="border-b border-hairline last:border-0">
									<td className="py-2.5 pr-2 pl-4 align-top sm:pl-5">
										<span className="font-medium text-ink">{item.nome}</span>
										<span className="block font-mono text-xs text-mid-gray">
											{item.codigo ?? "—"}
										</span>
									</td>
									<td className="px-2 py-2.5 text-right align-top text-ink tabular-nums">
										{fmtQtd(item.quantidade)}
									</td>
									<td className="px-2 py-2.5 text-right align-top text-ink tabular-nums">
										{fmtBRL(item.preco_unitario)}
									</td>
									<td className="hidden px-2 py-2.5 align-top text-mid-gray sm:table-cell">
										{PRECO_ORIGEM_LABEL[item.preco_origem] ?? item.preco_origem}
									</td>
									<td className="py-2.5 pr-4 pl-2 text-right align-top font-medium text-ink tabular-nums sm:pr-5">
										{fmtBRL(item.subtotal)}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</Card>

			<Card className="ml-auto w-full md:w-90">
				<dl className="flex flex-col gap-2 text-sm">
					<div className="flex items-center justify-between">
						<dt className="text-mid-gray">Desconto</dt>
						<dd className="font-medium text-ink tabular-nums">{fmtBRL(desconto)}</dd>
					</div>
					<div className="flex items-center justify-between border-t border-hairline pt-2">
						<dt className="font-medium text-ink">Total</dt>
						<dd className="font-semibold text-ink tabular-nums">{fmtBRL(valorTotal)}</dd>
					</div>
				</dl>
			</Card>
		</div>
	);
}
