import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Badge, Card, PageHeading, Stat } from "@/components/ui";
import { buttonClasses } from "@/components/ui/button-classes";
import { fmtBRL, fmtData } from "@/lib/format";
import EditarEnvioButton from "./EditarEnvioButton";
import ItensEnvioTable from "./ItensEnvioTable";

interface Props {
	params: Promise<{ id: string }>;
}

function situacaoVariant(restante: number, status: string) {
	if (restante > 0) return "warning" as const;
	if (status === "ENCERRADO") return "success" as const;
	return "info" as const;
}

function situacaoLabel(restante: number, status: string) {
	if (restante > 0) return `${restante} un. com revendedor`;
	if (status === "ENCERRADO") return "Encerrado";
	return "Aguardando pagamento";
}

export default async function EnvioDetalhePage({ params }: Readonly<Props>) {
	const { id } = await params;
	const supabase = await createClient();

	const { data: envio, error: envioError } = await supabase
		.from("envio")
		.select(
			"envio_id, revendedor_id, data_envio, status, observacao, revendedor:revendedor_id(nome, telefone)"
		)
		.eq("envio_id", id)
		.is("deleted_at", null)
		.single();

	if (envioError || !envio) notFound();

	const { data: revendedoresRaw } = await supabase
		.from("revendedor")
		.select("revendedor_id, nome")
		.is("deleted_at", null)
		.eq("ativo", true)
		.order("nome");

	const revendedores = (revendedoresRaw ?? []).map(r => ({
		revendedor_id: r.revendedor_id as string,
		nome: r.nome as string,
	}));

	const { data: itensRaw } = await supabase
		.from("envio_item")
		.select(
			"envio_item_id, qtd_enviada, qtd_vendida, qtd_devolvida, preco_unitario, valor_minimo_unit, modelo_acerto, modelo:modelo_id(nome, codigo)"
		)
		.eq("envio_id", id)
		.is("deleted_at", null);

	const { data: acertoRaw } = await supabase
		.from("acerto")
		.select(
			"acerto_id, modelo_acerto, comissao_calculada, valor_liquido, valor_a_receber, valor_repassado, status, data_recebimento, observacao"
		)
		.eq("envio_id", id)
		.is("deleted_at", null)
		.maybeSingle();

	const revendedor = envio.revendedor as unknown as {
		nome: string;
		telefone: string | null;
	} | null;

	const revendedorId = envio.revendedor_id as string;

	const itens = (itensRaw ?? []).map(i => {
		const modelo = i.modelo as unknown as {
			nome: string;
			codigo: string | null;
		} | null;
		const qtdEnviada = (i.qtd_enviada as number) ?? 0;
		const qtdVendida = (i.qtd_vendida as number | null) ?? 0;
		const qtdDevolvida = (i.qtd_devolvida as number | null) ?? 0;
		const emConsignacao = qtdEnviada - qtdVendida - qtdDevolvida;
		return {
			envio_item_id: i.envio_item_id as string,
			nome: modelo?.nome ?? "Produto",
			codigo: modelo?.codigo ?? null,
			modelo_acerto: (i.modelo_acerto as string | null) ?? "COMISSAO",
			qtd_enviada: qtdEnviada,
			qtd_vendida: qtdVendida,
			qtd_devolvida: qtdDevolvida,
			em_consignacao: emConsignacao,
			preco_unitario: (i.preco_unitario as number | null) ?? null,
			valor_minimo_unit: (i.valor_minimo_unit as number | null) ?? null,
		};
	});

	const statusEnvio = envio.status as string;
	const totalEnviado = itens.reduce((s, i) => s + i.qtd_enviada, 0);
	const totalVendido = itens.reduce((s, i) => s + i.qtd_vendida, 0);
	const totalDevolvido = itens.reduce((s, i) => s + i.qtd_devolvida, 0);
	const totalConsignado = itens.reduce((s, i) => s + i.em_consignacao, 0);

	return (
		<div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
			<PageHeading
				titulo="Detalhes do envio"
				descricao={`Envio de ${fmtData(envio.data_envio as string)} para ${revendedor?.nome ?? "Revendedor"}`}
				acao={
					<Link href="/envios" className={buttonClasses({ variant: "outline" })}>
						<ArrowLeft aria-hidden />
						Voltar
					</Link>
				}
			/>

			{/* Resumo do envio */}
			<Card>
				<div className="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-4">
					<Stat
						className="min-w-0"
						rotulo="Revendedor"
						valor={
							<span className="block truncate text-base">
								{revendedor?.nome ?? "—"}
							</span>
						}
						nota={revendedor?.telefone ?? undefined}
					/>
					<Stat
						rotulo="Data do envio"
						valor={
							<span className="text-base">{fmtData(envio.data_envio as string)}</span>
						}
					/>
					<div>
						<p className="text-sm font-medium text-mid-gray">Situação</p>
						<p className="mt-1.5">
							<Badge variant={situacaoVariant(totalConsignado, statusEnvio)}>
								{situacaoLabel(totalConsignado, statusEnvio)}
							</Badge>
						</p>
					</div>
					<Stat
						rotulo="Itens no envio"
						valor={itens.length}
						nota={`${totalEnviado} un. enviadas`}
					/>
				</div>
			</Card>

			{/* Itens */}
			<Card title="Itens">
				<ItensEnvioTable
					itens={itens}
					rotuloPreco={
						itens.length > 0 && itens[0].modelo_acerto === "VALOR_MINIMO"
							? "Vlr. mín. unit."
							: "Preço unit."
					}
					totalEnviado={totalEnviado}
					totalVendido={totalVendido}
					totalDevolvido={totalDevolvido}
					totalConsignado={totalConsignado}
				/>
			</Card>

			{/* Acerto */}
			{acertoRaw && (
				<Card title="Acerto financeiro">
					<div className="flex flex-col gap-4">
						<div className="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-4">
							{acertoRaw.modelo_acerto === "COMISSAO" ? (
								<>
									<Stat
										rotulo="Valor total da venda"
										valor={
											<span className="text-base">
												{fmtBRL(
													((acertoRaw.valor_liquido as number) ?? 0) +
														((acertoRaw.comissao_calculada as number) ?? 0)
												)}
											</span>
										}
									/>
									<Stat
										rotulo="Comissão do revendedor"
										valor={
											<span className="text-base">
												{fmtBRL((acertoRaw.comissao_calculada as number | null) ?? 0)}
											</span>
										}
									/>
									<Stat
										rotulo="Valor líquido"
										valor={
											<span className="text-base">
												{fmtBRL((acertoRaw.valor_liquido as number | null) ?? 0)}
											</span>
										}
									/>
								</>
							) : (
								<Stat
									rotulo="Valor a receber"
									valor={
										<span className="text-base">
											{fmtBRL((acertoRaw.valor_a_receber as number | null) ?? 0)}
										</span>
									}
								/>
							)}
							{acertoRaw.valor_repassado != null && (
								<Stat
									rotulo="Valor repassado"
									valor={
										<span className="text-base">
											{fmtBRL(acertoRaw.valor_repassado as number)}
										</span>
									}
								/>
							)}
							<div>
								<p className="text-sm font-medium text-mid-gray">Status do acerto</p>
								<p className="mt-1.5">
									<Badge variant={acertoRaw.status === "RECEBIDO" ? "success" : "warning"}>
										{acertoRaw.status as string}
									</Badge>
								</p>
							</div>
							{acertoRaw.data_recebimento && (
								<Stat
									rotulo="Recebido em"
									valor={
										<span className="text-base">
											{fmtData(acertoRaw.data_recebimento as string)}
										</span>
									}
								/>
							)}
						</div>
						{acertoRaw.observacao && (
							<p className="border-t border-hairline pt-3 text-sm text-ink/75">
								{acertoRaw.observacao as string}
							</p>
						)}
					</div>
				</Card>
			)}

			{/* Observação do envio */}
			{envio.observacao && (
				<Card title="Observação">
					<p className="text-sm text-ink/75">{envio.observacao as string}</p>
				</Card>
			)}

			{/* Ações */}
			<div className="flex flex-wrap gap-2">
				{totalConsignado > 0 && (
					<Link
						href={`/conferencias/revendedor/${revendedorId}`}
						className={buttonClasses()}
					>
						Conferir envio
					</Link>
				)}
				{totalConsignado > 0 && (
					<EditarEnvioButton
						envioId={id}
						dataAtual={envio.data_envio as string}
						observacaoAtual={(envio.observacao as string | null) ?? ""}
						revendedorAtualId={revendedorId}
						revendedores={revendedores}
					/>
				)}
				{/*
				  * Devolver exige ter o que devolver. A condição estava
				  * invertida (`=== 0`): o botão aparecia justamente quando a
				  * loja já tinha entregado tudo, e sumia enquanto havia peça
				  * na prateleira — o único momento em que ele serve.
				  */}
				{totalConsignado > 0 && (
					<Link
						href={`/envios/${id}/devolucao`}
						className={buttonClasses({ variant: "outline" })}
					>
						Registrar devolução
					</Link>
				)}
			</div>
		</div>
	);
}
