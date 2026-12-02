import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";
import { Badge, Card, EmptyState, Stat } from "@/components/ui";
import { fmtBRL, fmtData } from "@/lib/format";
import AvisoModeloAntigo from "@/components/consignado/AvisoModeloAntigo";
import {
	TabelaAcertos,
	TabelaConsignacao,
	TabelaProdutos,
	type LinhaAcerto,
	type LinhaConsignacao,
	type LinhaProduto,
} from "./HistoricoTabelas";

interface Props {
	readonly params: Promise<{ id: string }>;
}

function pct(num: number, den: number) {
	if (!den) return "—";
	return `${Math.round((num / den) * 100)}%`;
}

export default async function RevendedorHistoricoPage({ params }: Props) {
	const { id } = await params;
	const supabase = await createClient();

	const { data: revendedor } = await supabase
		.from("revendedor")
		.select("revendedor_id, nome, modelo_acerto, comissao_pct, comissao_fixa, ativo")
		.eq("revendedor_id", id)
		.is("deleted_at", null)
		.single();

	if (!revendedor) notFound();

	const [{ data: enviosRaw }, { data: acertosRaw }] = await Promise.all([
		supabase
			.from("envio")
			.select(
				`envio_id, data_envio, status, observacao,
				itens:envio_item(
					envio_item_id, qtd_enviada, qtd_vendida, qtd_devolvida,
					preco_unitario, valor_total_venda, valor_a_receber, modo_valor,
					modelo:modelo_id(codigo, nome)
				)`
			)
			.eq("revendedor_id", id)
			.is("deleted_at", null)
			.order("data_envio", { ascending: false }),
		supabase
			.from("acerto")
			.select(
				"acerto_id, envio_id, status, modelo_acerto, valor_a_receber, valor_liquido, comissao_calculada, valor_repassado, data_recebimento, observacao, created_at"
			)
			.eq("revendedor_id", id)
			.is("deleted_at", null)
			.order("created_at", { ascending: false }),
	]);

	const envios = (enviosRaw ?? []) as unknown as Array<{
		envio_id: string;
		data_envio: string;
		status: string;
		observacao: string | null;
		itens: Array<{
			envio_item_id: string;
			qtd_enviada: number;
			qtd_vendida: number | null;
			qtd_devolvida: number | null;
			preco_unitario: number | null;
			valor_total_venda: number | null;
			valor_a_receber: number | null;
			modo_valor: string | null;
			modelo: { codigo: string; nome: string } | null;
		}>;
	}>;

	const acertos = (acertosRaw ?? []) as Array<{
		acerto_id: string;
		envio_id: string | null;
		status: string;
		modelo_acerto: string;
		valor_a_receber: number | null;
		valor_liquido: number | null;
		comissao_calculada: number | null;
		valor_repassado: number | null;
		data_recebimento: string | null;
		observacao: string | null;
		created_at: string;
	}>;

	const conferidos = envios.filter(e =>
		["CONFERIDO", "ENCERRADO"].includes(e.status)
	);

	function itemRestante(i: { qtd_enviada: number; qtd_vendida: number | null; qtd_devolvida: number | null }) {
		return Math.max(0, (i.qtd_enviada ?? 0) - (i.qtd_vendida ?? 0) - (i.qtd_devolvida ?? 0));
	}

	// Envios com itens ainda em posse do revendedor (ABERTO ou CONFERIDO parcial)
	const comRestante = envios.filter(e =>
		["ABERTO", "CONFERIDO"].includes(e.status) &&
		e.itens.some(i => itemRestante(i) > 0)
	);

	// ── Métricas gerais ──────────────────────────────────────────────────────
	const totalEnviado = envios.reduce(
		(s, e) => s + e.itens.reduce((si, i) => si + (i.qtd_enviada ?? 0), 0), 0
	);
	const totalVendido = envios.reduce(
		(s, e) => s + e.itens.reduce((si, i) => si + (i.qtd_vendida ?? 0), 0), 0
	);
	const totalDevolvido = conferidos.reduce(
		(s, e) => s + e.itens.reduce((si, i) => si + (i.qtd_devolvida ?? 0), 0), 0
	);
	const emConsignacao = comRestante.reduce(
		(s, e) => s + e.itens.reduce((si, i) => si + itemRestante(i), 0), 0
	);
	const totalAcertos = acertos.length;
	const pendentes = acertos.filter(a => a.status === "PENDENTE").length;

	// ── Ranking de produtos ──────────────────────────────────────────────────
	const prodMap = new Map<string, { nome: string; codigo: string; enviado: number; vendido: number }>();
	for (const envio of envios) {
		for (const item of envio.itens) {
			if (!item.modelo) continue;
			const key = item.modelo.codigo;
			const existing = prodMap.get(key) ?? { nome: item.modelo.nome, codigo: item.modelo.codigo, enviado: 0, vendido: 0 };
			existing.enviado += item.qtd_enviada ?? 0;
			if (["CONFERIDO", "ENCERRADO"].includes(envio.status)) {
				existing.vendido += item.qtd_vendida ?? 0;
			}
			prodMap.set(key, existing);
		}
	}
	const ranking = [...prodMap.values()].sort((a, b) => b.vendido - a.vendido);

	// ── Tempo médio de retorno ───────────────────────────────────────────────
	const temposRetorno: number[] = [];
	for (const acerto of acertos) {
		if (!acerto.data_recebimento || !acerto.envio_id) continue;
		const envio = envios.find(e => e.envio_id === acerto.envio_id);
		if (!envio) continue;
		const dEnvio = new Date(`${envio.data_envio.slice(0, 10)}T00:00:00`);
		const dAcerto = new Date(`${acerto.data_recebimento.slice(0, 10)}T00:00:00`);
		const dias = Math.round((dAcerto.getTime() - dEnvio.getTime()) / 86_400_000);
		if (dias >= 0) temposRetorno.push(dias);
	}
	const tempoMedio = temposRetorno.length
		? Math.round(temposRetorno.reduce((s, d) => s + d, 0) / temposRetorno.length)
		: null;

	// ── Último envio / última atividade ─────────────────────────────────────
	const ultimoEnvio = envios[0]?.data_envio ?? null;

	function statusEnvioVariant(s: string) {
		if (s === "ABERTO") return "info" as const;
		if (s === "CONFERIDO") return "warning" as const;
		return "success" as const;
	}
	function statusEnvioLabel(s: string) {
		if (s === "ABERTO") return "Aberto";
		if (s === "CONFERIDO") return "Conferido";
		return "Encerrado";
	}

	// ── Linhas das tabelas (o DataTable é cliente, então vai pronto daqui) ───
	const linhasConsignacao: LinhaConsignacao[] = comRestante.flatMap(envio =>
		envio.itens
			.filter(item => itemRestante(item) > 0)
			.map(item => ({
				envio_item_id: item.envio_item_id,
				envio_id: envio.envio_id,
				data_envio: envio.data_envio,
				produto_nome: item.modelo?.nome ?? null,
				restante: itemRestante(item),
			}))
	);

	const linhasProdutos: LinhaProduto[] = ranking;

	const linhasAcertos: LinhaAcerto[] = acertos.map(acerto => {
		const envio = acerto.envio_id
			? envios.find(e => e.envio_id === acerto.envio_id)
			: null;
		return {
			acerto_id: acerto.acerto_id,
			envio_id: acerto.envio_id,
			data: acerto.data_recebimento ?? acerto.created_at,
			data_envio: envio?.data_envio ?? null,
			modelo_acerto: acerto.modelo_acerto,
			valor:
				acerto.modelo_acerto === "COMISSAO"
					? acerto.valor_liquido
					: acerto.valor_a_receber,
			repassado: acerto.valor_repassado,
			recebido: acerto.status === "RECEBIDO",
		};
	});

	const pendenteValor = acertos
		.filter(a => a.status === "PENDENTE")
		.reduce(
			(s, a) =>
				s +
				(a.modelo_acerto === "COMISSAO"
					? (a.valor_liquido ?? 0)
					: (a.valor_a_receber ?? 0)),
			0
		);
	const recebidoValor = acertos
		.filter(a => a.status === "RECEBIDO")
		.reduce((s, a) => s + (a.valor_repassado ?? 0), 0);
	const totalValor = acertos.reduce(
		(s, a) =>
			s +
			(a.modelo_acerto === "COMISSAO"
				? (a.valor_liquido ?? 0)
				: (a.valor_a_receber ?? 0)),
		0
	);

	return (
		<div className="flex flex-col gap-6">
			<AvisoModeloAntigo>
				Esta aba conta os envios do modelo antigo: o que foi entregue, o que
				girou e os acertos de cada um. O saldo de hoje e a linha do tempo do
				livro ficam na aba Saldo.
			</AvisoModeloAntigo>

			{/* ── Visão geral ── */}
			<Card title="Visão geral">
				<div className="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-4">
					<Kpi rotulo="Total enviado" valor={String(totalEnviado)} nota={ultimoEnvio ? `Último: ${fmtData(ultimoEnvio)}` : undefined} />
					<Kpi rotulo="Total vendido" valor={String(totalVendido)} nota={`Taxa: ${pct(totalVendido, totalEnviado - emConsignacao)}`} />
					<Kpi rotulo="Em consignação" valor={String(emConsignacao)} nota={emConsignacao > 0 ? `${comRestante.length} envio${comRestante.length > 1 ? "s" : ""} com itens` : undefined} />
					<Kpi rotulo="Tempo médio retorno" valor={tempoMedio != null ? `${tempoMedio} dias` : "—"} nota={temposRetorno.length ? `${temposRetorno.length} acerto${temposRetorno.length > 1 ? "s" : ""}` : undefined} />
					<Kpi rotulo="Devolvido" valor={String(totalDevolvido)} />
					<Kpi rotulo="Acertos" valor={String(totalAcertos)} nota={pendentes > 0 ? `${pendentes} pendente${pendentes > 1 ? "s" : ""}` : undefined} />
					<Kpi rotulo="Modelo de acerto" valor={(revendedor as { modelo_acerto: string }).modelo_acerto === "COMISSAO" ? "Comissão" : "Valor mínimo"} />
					<Kpi rotulo="Situação" valor={(revendedor as { ativo: boolean }).ativo ? "Ativo" : "Inativo"} />
				</div>
			</Card>

			{/* ── Estoque em consignação ── */}
			{comRestante.length > 0 && (
				<Card title="Em consignação agora">
					<TabelaConsignacao linhas={linhasConsignacao} />
				</Card>
			)}

			{/* ── Produtos mais vendidos ── */}
			{ranking.length > 0 && (
				<Card title="Produtos">
					<TabelaProdutos linhas={linhasProdutos} />
				</Card>
			)}

			{/* ── Histórico de envios ── */}
			<Card title="Histórico de envios">
				{envios.length === 0 ? (
					<EmptyState
						titulo="Nenhum envio registrado"
						descricao="Esta loja não recebeu envios antes do livro de movimentações."
					/>
				) : (
					<div className="-mx-4 overflow-x-auto overscroll-x-contain sm:-mx-5">
						<table className="w-full text-sm">
							<caption className="sr-only">
								Envios desta loja, agrupados por data, com o resultado de cada item
							</caption>
							<thead>
								<tr className="border-b border-hairline text-xs text-mid-gray">
									<th scope="col" className="py-2 pr-2 pl-4 text-left font-medium sm:pl-5">Produto</th>
									<th scope="col" className="py-2 px-2 text-right font-medium">Env.</th>
									<th scope="col" className="py-2 px-2 text-right font-medium">Vend.</th>
									<th scope="col" className="py-2 px-2 text-right font-medium">Dev.</th>
									<th scope="col" className="py-2 px-2 text-right font-medium">Restam</th>
									<th scope="col" className="py-2 pr-4 pl-2 text-right font-medium sm:pr-5">Valor</th>
								</tr>
							</thead>
							{envios.map(envio => {
									const restante = envio.itens.reduce(
										(s, i) => s + itemRestante(i), 0
									);
									return (
										<tbody key={envio.envio_id}>
											{/* Linha separadora por envio */}
											<tr className="border-t border-hairline bg-canvas">
												<td colSpan={6} className="px-4 py-2 sm:px-5">
													<span className="flex flex-wrap items-center gap-2">
														<span className="text-xs font-semibold text-ink tabular-nums">
															{fmtData(envio.data_envio)}
														</span>
														<Badge variant={statusEnvioVariant(envio.status)}>
															{statusEnvioLabel(envio.status)}
														</Badge>
														{restante > 0 && (
															<span className="text-xs font-medium text-ink/70">
																{restante} un. com revendedor
															</span>
														)}
														<Link
															href={`/envios/${envio.envio_id}`}
															className="ml-auto inline-flex items-center gap-1 text-xs text-accent hover:underline"
														>
															Ver envio
															<ChevronRight aria-hidden className="size-3.5" />
														</Link>
													</span>
												</td>
											</tr>
											{/* Linhas por item */}
											{envio.itens.map(item => {
												const valor = item.valor_total_venda ?? item.valor_a_receber ?? null;
												const rest = itemRestante(item);
												return (
													<tr key={item.envio_item_id} className="border-t border-hairline">
														<td className="py-2.5 pr-2 pl-4 sm:pl-5">
															{item.modelo ? (
																<>
																	<span className="font-medium text-ink uppercase">{item.modelo.nome}</span>
																	<span className="ml-1 font-mono text-xs text-mid-gray">{item.modelo.codigo}</span>
																</>
															) : (
																<span className="text-mid-gray">—</span>
															)}
														</td>
														<td className="px-2 py-2.5 text-right text-ink/70 tabular-nums">{item.qtd_enviada}</td>
														<td className="px-2 py-2.5 text-right font-medium text-ink tabular-nums">
															{(item.qtd_vendida ?? 0) > 0 ? item.qtd_vendida : <span className="text-mid-gray">—</span>}
														</td>
														<td className="px-2 py-2.5 text-right text-ink/70 tabular-nums">
															{(item.qtd_devolvida ?? 0) > 0 ? item.qtd_devolvida : <span className="text-mid-gray">—</span>}
														</td>
														<td className="px-2 py-2.5 text-right tabular-nums">
															{rest > 0
																? <span className="font-semibold text-ink">{rest}</span>
																: <Check aria-label="Tudo conferido" className="ml-auto size-3.5 text-success" />
															}
														</td>
														<td className="py-2.5 pr-4 pl-2 text-right font-medium text-ink tabular-nums sm:pr-5">
															{valor != null ? fmtBRL(valor) : <span className="text-mid-gray">—</span>}
														</td>
													</tr>
												);
											})}
										</tbody>
									);
								})}
						</table>
					</div>
				)}
			</Card>

			{/* ── Financeiro ── */}
			<Card title="Financeiro">
				{acertos.length === 0 ? (
					<EmptyState
						titulo="Nenhum acerto registrado"
						descricao="Os acertos aparecem aqui depois da primeira conferência."
					/>
				) : (
					<div className="flex flex-col gap-5">
						<div className="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-3">
							<Kpi rotulo="Total a receber" valor={fmtBRL(totalValor)} />
							<Kpi rotulo="Pendente" valor={fmtBRL(pendenteValor)} />
							<Kpi rotulo="Recebido" valor={fmtBRL(recebidoValor)} />
						</div>
						<TabelaAcertos linhas={linhasAcertos} />
					</div>
				)}
			</Card>
		</div>
	);
}

function Kpi({
	rotulo,
	valor,
	nota,
}: {
	readonly rotulo: string;
	readonly valor: string;
	readonly nota?: string;
}) {
	return (
		<Stat
			rotulo={rotulo}
			valor={<span className="text-lg sm:text-2xl">{valor}</span>}
			nota={nota}
		/>
	);
}
