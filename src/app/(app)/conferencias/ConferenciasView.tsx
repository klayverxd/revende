"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, ClipboardCheck, Copy, TriangleAlert, Wallet } from "lucide-react";
import {
	Badge,
	Button,
	Card,
	DataTable,
	EmptyState,
	Input,
	Modal,
	SegmentedControl,
	useToast,
	type ColunaTabela,
} from "@/components/ui";
import { fmtBRL, fmtData } from "@/lib/format";
import { registrarRecebimento } from "../financeiro/actions";
import { buscarDetalheConferencia } from "./actions";

export interface RevendedorConferencia {
	revendedor_id: string;
	revendedor_nome: string;
	modelo_acerto: "COMISSAO" | "VALOR_MINIMO";
	num_envios: number;
	total_itens: number;
	total_restante: number;
	dias_mais_antigo: number;
	envios: Array<{ envio_id: string; data_envio: string; num_itens: number }>;
}

export interface AcertoPendenteCard {
	revendedor_id: string;
	revendedor_nome: string;
	modelo_acerto: "COMISSAO" | "VALOR_MINIMO";
	total_pendente: number;
	mais_antigo: string;
	acertos: Array<{
		acerto_id: string;
		envio_id: string;
		valor_calculado: number;
		valor_a_receber: number | null;
		valor_liquido: number | null;
		comissao_calculada: number | null;
		created_at: string;
	}>;
}

export interface AcertoHistoricoRow {
	acerto_id: string;
	envio_id: string | null;
	data_recebimento: string | null;
	revendedor_nome: string;
	modelo_acerto: "COMISSAO" | "VALOR_MINIMO";
	valor: number;
	observacao: string | null;
}

interface Props {
	readonly revendedoresComEnvios: RevendedorConferencia[];
	readonly pendentes: AcertoPendenteCard[];
	readonly historico: AcertoHistoricoRow[];
}

/**
 * Moeda do relatório copiado para a loja: compacta e sem espaço, de propósito.
 * Não é formatação de tela — por isso não usa `fmtBRL`.
 */
function fmtR(v: number): string {
	if (Number.isInteger(v)) return `R$${v}`;
	return `R$${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

type DetalheItem = Awaited<ReturnType<typeof buscarDetalheConferencia>>[number]["itens"][number];

function linhaItem(item: DetalheItem): string {
	const valor = item.modelo_acerto === "COMISSAO"
		? (item.valor_total_venda ?? 0)
		: (item.valor_a_receber ?? 0);
	if (valor <= 0) return `* ${item.modelo_nome} — ${item.qtd_vendida} un. — (sem preço)`;
	const precoUnit = item.qtd_vendida > 1 ? Number((valor / item.qtd_vendida).toFixed(2)) : null;
	const detalhe = precoUnit === null
		? `${item.qtd_vendida} un.`
		: `${item.qtd_vendida} un. × ${fmtR(precoUnit)}`;
	return `* ${item.modelo_nome} — ${detalhe} = ${fmtR(valor)}`;
}

function linhasEnvio(
	envio: Awaited<ReturnType<typeof buscarDetalheConferencia>>[number],
	idx: number,
	total: number
): string[] {
	const header = total > 1 ? [`📦 Envio ${idx + 1} (enviado em ${fmtData(envio.data_envio)}):`] : [];
	let subtotal = 0;
	let temSemPreco = false;
	const itensLinhas = envio.itens.map(item => {
		const valor = item.modelo_acerto === "COMISSAO"
			? (item.valor_total_venda ?? 0)
			: (item.valor_a_receber ?? 0);
		if (valor > 0) subtotal += valor;
		else temSemPreco = true;
		return linhaItem(item);
	});
	const aviso = temSemPreco ? ["⚠️ Itens sem preço não foram contabilizados"] : [];
	const sub = total > 1 ? [`Subtotal: ${fmtR(subtotal)}`] : [];
	return [...header, ...itensLinhas, ...aviso, ...sub];
}

function buildRelatorio(
	card: AcertoPendenteCard,
	detalhes: Awaited<ReturnType<typeof buscarDetalheConferencia>>
): string {
	const totalComissao = card.acertos.reduce((s, a) => s + (a.comissao_calculada ?? 0), 0);
	const totalBruto = card.total_pendente + totalComissao;
	const enviosComItens = detalhes.filter(e => e.itens.length > 0);
	const totalUnidades = enviosComItens.reduce(
		(s, e) => s + e.itens.reduce((si, i) => si + i.qtd_vendida, 0),
		0
	);

	const blocos = enviosComItens.flatMap((envio, ei) => {
		const bloco = linhasEnvio(envio, ei, enviosComItens.length);
		return ei < enviosComItens.length - 1 ? [...bloco, ""] : bloco;
	});

	const totais = card.modelo_acerto === "COMISSAO"
		? [
			`📦 Total de unidades: ${totalUnidades} un.`,
			`💰 Total vendido: ${fmtR(totalBruto)}`,
			`📌 Comissão de ${totalBruto > 0 ? Math.round((totalComissao / totalBruto) * 100) : 0}%: ${fmtR(totalComissao)}`,
			`💵 Valor a receber: ${fmtR(card.total_pendente)}`,
		]
		: [
			`📦 Total de unidades: ${totalUnidades} un.`,
			`💰 Total a receber: ${fmtR(card.total_pendente)}`,
		];

	return [
		`Resumo das vendas — ${card.revendedor_nome}:`,
		"",
		...blocos,
		"",
		...totais,
	].join("\n");
}

const COLUNAS_HISTORICO: ColunaTabela<AcertoHistoricoRow>[] = [
	{
		id: "data",
		cabecalho: "Data",
		celula: row => fmtData(row.data_recebimento),
		ordenarPor: row => row.data_recebimento,
		larguraClasse: "w-28",
	},
	{
		id: "revendedor",
		cabecalho: "Revendedor",
		celula: row =>
			row.envio_id ? (
				<Link
					href={`/envios/${row.envio_id}`}
					className="font-medium text-primary hover:underline"
				>
					{row.revendedor_nome}
				</Link>
			) : (
				<span className="font-medium text-ink">{row.revendedor_nome}</span>
			),
		ordenarPor: row => row.revendedor_nome,
	},
	{
		id: "tipo",
		cabecalho: "Tipo",
		soDesktop: true,
		celula: row => (
			<span className="text-ink/75">
				{row.modelo_acerto === "COMISSAO" ? "% Comissão" : "V. por produto"}
			</span>
		),
		ordenarPor: row => row.modelo_acerto,
	},
	{
		id: "valor",
		cabecalho: "Valor",
		alinhamento: "direita",
		celula: row => <span className="font-semibold text-ink">{fmtBRL(row.valor)}</span>,
		ordenarPor: row => row.valor,
	},
	{
		id: "observacao",
		cabecalho: "Observação",
		soDesktop: true,
		celula: row => <span className="text-ink/75">{row.observacao ?? "—"}</span>,
	},
];

type Tab = "CONFERIR" | "PENDENTES" | "HISTORICO";

export default function ConferenciasView({
	revendedoresComEnvios,
	pendentes,
	historico,
}: Props) {
	const { showToast } = useToast();
	const [tab, setTab] = useState<Tab>("CONFERIR");
	const [receberOpen, setReceberOpen] = useState(false);
	const [selectedCard, setSelectedCard] = useState<AcertoPendenteCard | null>(null);
	const [valorRecebido, setValorRecebido] = useState("0");
	const [observacao, setObservacao] = useState("");
	const [saving, setSaving] = useState(false);
	const [copiandoId, setCopiandoId] = useState<string | null>(null);

	const primeiroAcerto = useMemo(
		() => selectedCard?.acertos[0] ?? null,
		[selectedCard]
	);

	const revsComEnviosSet = useMemo(
		() => new Set(revendedoresComEnvios.map(r => r.revendedor_id)),
		[revendedoresComEnvios]
	);

	async function copiarRelatorio(card: AcertoPendenteCard) {
		setCopiandoId(card.revendedor_id);
		try {
			const envioIds = card.acertos.map(a => a.envio_id);
			const detalhes = await buscarDetalheConferencia(envioIds);
			await navigator.clipboard.writeText(buildRelatorio(card, detalhes));
			showToast("Relatório copiado!", "success");
		} catch {
			showToast("Erro ao gerar relatório", "error");
		} finally {
			setCopiandoId(null);
		}
	}

	function abrirRecebimento(card: AcertoPendenteCard) {
		setSelectedCard(card);
		setValorRecebido(String(card.total_pendente.toFixed(2)));
		setObservacao("");
		setReceberOpen(true);
	}

	async function confirmarRecebimento() {
		if (!primeiroAcerto) return;
		const valor = Number.parseFloat(valorRecebido.replace(",", "."));
		if (!Number.isFinite(valor) || valor < 0) {
			showToast("Valor recebido invalido", "error");
			return;
		}
		setSaving(true);
		try {
			for (const a of selectedCard?.acertos ?? []) {
				const proporcao =
					selectedCard && selectedCard.total_pendente > 0
						? a.valor_calculado / selectedCard.total_pendente
						: 0;
				const valorRateado = Number((valor * proporcao).toFixed(2));
				await registrarRecebimento(a.acerto_id, valorRateado, observacao);
			}
			showToast("Recebimento registrado", "success");
			setReceberOpen(false);
		} catch (err) {
			showToast(
				err instanceof Error ? err.message : "Erro ao registrar recebimento",
				"error"
			);
		} finally {
			setSaving(false);
		}
	}

	const abas: { value: Tab; label: string }[] = [
		{
			value: "CONFERIR",
			label: revendedoresComEnvios.length > 0
				? `Conferir (${revendedoresComEnvios.length})`
				: "Conferir",
		},
		{
			value: "PENDENTES",
			label: pendentes.length > 0
				? `Pendentes (${pendentes.length})`
				: "Pendentes",
		},
		{ value: "HISTORICO", label: "Histórico" },
	];

	return (
		<>
			<SegmentedControl
				label="Seção das conferências"
				options={abas}
				value={tab}
				onChange={setTab}
				className="w-full sm:w-auto"
			/>

			{tab === "CONFERIR" && (
				<div className="grid grid-cols-1 gap-3 md:grid-cols-2">
					{revendedoresComEnvios.length === 0 && (
						<EmptyState
							className="md:col-span-2"
							icone={<ClipboardCheck />}
							titulo="Nenhum envio em aberto"
							descricao="Quando houver peça em consignação numa loja, a conferência aparece aqui."
						/>
					)}
					{revendedoresComEnvios.map(r => (
						<Link
							key={r.revendedor_id}
							href={`/conferencias/revendedor/${r.revendedor_id}`}
							className="flex flex-col gap-2 rounded-card border border-hairline bg-paper p-4 shadow-card transition-colors hover:bg-surface-alt sm:p-5"
						>
							<div className="flex items-start justify-between gap-2">
								<div className="min-w-0">
									<p className="truncate text-sm font-semibold text-ink">
										{r.revendedor_nome}
									</p>
									<p className="mt-0.5 text-xs text-mid-gray">
										{r.num_envios === 1 ? "1 envio" : `${r.num_envios} envios`}
										{" · "}
										<span className="font-medium text-ink">{r.total_restante} un. para conferir</span>
									</p>
								</div>
								<Badge variant={r.dias_mais_antigo > 30 ? "danger" : "warning"}>
									{r.dias_mais_antigo} dias
								</Badge>
							</div>
							<div className="flex flex-wrap items-center justify-between gap-2">
								<div className="flex flex-wrap gap-1">
									{r.envios.map(e => (
										<Badge key={e.envio_id} variant="info">
											{fmtData(e.data_envio)}
										</Badge>
									))}
								</div>
								<Badge variant={r.modelo_acerto === "VALOR_MINIMO" ? "success" : "neutral"}>
									{r.modelo_acerto === "VALOR_MINIMO" ? "Valor mínimo" : "Comissão"}
								</Badge>
							</div>
						</Link>
					))}
				</div>
			)}

			{tab === "PENDENTES" && (
				<div className="grid grid-cols-1 gap-3 md:grid-cols-2">
					{pendentes.length === 0 && (
						<EmptyState
							className="md:col-span-2"
							icone={<Wallet />}
							titulo="Nenhum acerto pendente"
							descricao="Conferências finalizadas com valor a receber aparecem aqui."
						/>
					)}
					{pendentes.map(card => {
						const totalComissao = card.acertos.reduce(
							(s, a) => s + (a.comissao_calculada ?? 0),
							0
						);
						const totalBruto = card.total_pendente + totalComissao;

						return (
							<Card key={card.revendedor_id} className="flex flex-col gap-3">
								<div className="flex items-start justify-between gap-2">
									<div className="min-w-0">
										<p className="truncate text-sm font-semibold text-ink">
											{card.revendedor_nome}
										</p>
										<p className="mt-0.5 text-xs text-mid-gray">
											{card.acertos.length} acerto{card.acertos.length !== 1 ? "s" : ""}{" "}
											· desde {fmtData(card.mais_antigo)}
										</p>
									</div>
									<Badge variant={card.modelo_acerto === "COMISSAO" ? "info" : "success"}>
										{card.modelo_acerto === "COMISSAO" ? "% Comissão" : "Valor por produto"}
									</Badge>
								</div>

								<dl className="divide-y divide-hairline rounded-nested bg-canvas text-xs">
									{card.modelo_acerto === "COMISSAO" ? (
										<>
											{card.acertos.length > 1 && card.acertos.map((a, i) => {
												const brutoAcerto = (a.valor_liquido ?? 0) + (a.comissao_calculada ?? 0);
												return (
													<div key={a.acerto_id} className="flex items-start justify-between gap-2 px-3 py-2">
														<dt className="shrink-0">
															<Link href={`/envios/${a.envio_id}`} className="text-primary hover:underline">
																Envio {i + 1}
															</Link>
														</dt>
														<dd className="flex flex-col items-end gap-0.5 text-right tabular-nums">
															<span className="text-ink/75">{fmtBRL(brutoAcerto)}</span>
															<span className="text-mid-gray">− {fmtBRL(a.comissao_calculada ?? 0)} com.</span>
															<span className="font-medium text-ink">{fmtBRL(a.valor_liquido ?? 0)}</span>
														</dd>
													</div>
												);
											})}
											<div className="flex justify-between gap-2 px-3 py-2">
												<dt className="text-ink/70">{card.acertos.length > 1 ? "Total vendas" : "Total de vendas"}</dt>
												<dd className="font-medium text-ink tabular-nums">{fmtBRL(totalBruto)}</dd>
											</div>
											<div className="flex justify-between gap-2 px-3 py-2">
												<dt className="text-ink/70">Comissão</dt>
												<dd className="text-ink tabular-nums">− {fmtBRL(totalComissao)}</dd>
											</div>
											<div className="flex justify-between gap-2 px-3 py-2 text-sm font-semibold">
												<dt className="text-ink">Líquido a receber</dt>
												<dd className="text-ink tabular-nums">{fmtBRL(card.total_pendente)}</dd>
											</div>
										</>
									) : (
										<>
											{card.acertos.length > 1 && card.acertos.map((a, i) => (
												<div key={a.acerto_id} className="flex items-center justify-between gap-2 px-3 py-2">
													<dt className="shrink-0">
														<Link href={`/envios/${a.envio_id}`} className="text-primary hover:underline">
															Envio {i + 1}
														</Link>
													</dt>
													<dd className="font-medium text-ink tabular-nums">{fmtBRL(a.valor_calculado)}</dd>
												</div>
											))}
											<div className="flex justify-between gap-2 px-3 py-2 text-sm font-semibold">
												<dt className="text-ink">A receber</dt>
												<dd className="text-ink tabular-nums">{fmtBRL(card.total_pendente)}</dd>
											</div>
										</>
									)}
								</dl>

								{/* Link único quando só um acerto */}
								{card.acertos.length === 1 && card.acertos[0].envio_id && (
									<Link
										href={`/envios/${card.acertos[0].envio_id}`}
										className="inline-flex w-fit items-center gap-1 text-xs text-primary hover:underline"
									>
										Ver envio
										<ChevronRight aria-hidden className="size-3.5" />
									</Link>
								)}

								{revsComEnviosSet.has(card.revendedor_id) && (
									<Link
										href={`/conferencias/revendedor/${card.revendedor_id}`}
										className="flex items-center gap-2 rounded-nested bg-canvas px-3 py-2 text-xs text-ink transition-colors hover:bg-surface-alt"
									>
										<TriangleAlert aria-hidden className="size-4 shrink-0 text-warning" />
										<span className="font-medium">Há itens em aberto para conferir</span>
										<ChevronRight aria-hidden className="ml-auto size-4 shrink-0 text-mid-gray" />
									</Link>
								)}

								<div className="flex flex-wrap gap-2">
									<Button
										size="sm"
										variant="outline"
										loading={copiandoId === card.revendedor_id}
										onClick={() => copiarRelatorio(card)}
									>
										<Copy aria-hidden />
										Copiar relatório
									</Button>
									<Button size="sm" onClick={() => abrirRecebimento(card)}>
										Registrar recebimento
									</Button>
								</div>
							</Card>
						);
					})}
				</div>
			)}

			{tab === "HISTORICO" && (
				<Card>
					<DataTable
						titulo="Histórico de recebimentos"
						colunas={COLUNAS_HISTORICO}
						linhas={historico}
						chave={row => row.acerto_id}
						vazio="Sem recebimentos no histórico. Registre um na aba de pendentes."
					/>
				</Card>
			)}

			<Modal
				open={receberOpen}
				onClose={() => setReceberOpen(false)}
				title="Registrar recebimento"
				footer={
					<>
						<Button variant="outline" onClick={() => setReceberOpen(false)}>
							Cancelar
						</Button>
						<Button loading={saving} onClick={confirmarRecebimento}>
							Confirmar recebimento
						</Button>
					</>
				}
			>
				{selectedCard && (
					<div className="flex flex-col gap-3">
						<p className="text-sm text-ink/75">
							Revendedor: <strong className="text-ink">{selectedCard.revendedor_nome}</strong>
						</p>
						<p className="text-sm text-ink/75">
							Acertos vinculados: {selectedCard.acertos.length}
						</p>
						{selectedCard.modelo_acerto === "VALOR_MINIMO" ? (
							<>
								<p className="text-sm text-ink/75">
									Valor calculado:{" "}
									<strong className="text-ink tabular-nums">{fmtBRL(selectedCard.total_pendente)}</strong>
								</p>
								<Input
									label="Valor recebido"
									type="number"
									step="0.01"
									min={0}
									value={valorRecebido}
									onChange={e => setValorRecebido(e.target.value)}
									onBlur={e => {
										const n = Number.parseFloat(e.target.value);
										if (!Number.isFinite(n) || n < 0) setValorRecebido("0");
									}}
								/>
							</>
						) : (
							<>
								<p className="text-sm text-ink/75">
									Valor liquido:{" "}
									<strong className="text-ink tabular-nums">
										{fmtBRL(selectedCard.acertos.reduce((a, c) => a + (c.valor_liquido ?? 0), 0))}
									</strong>
								</p>
								<p className="text-sm text-ink/75">
									Comissao calculada:{" "}
									<strong className="text-ink tabular-nums">
										{fmtBRL(selectedCard.acertos.reduce((a, c) => a + (c.comissao_calculada ?? 0), 0))}
									</strong>
								</p>
							</>
						)}
						<div className="flex flex-col gap-1.5">
							<label htmlFor="obs-recebimento" className="text-sm font-medium text-ink">
								Observação
							</label>
							<textarea
								id="obs-recebimento"
								rows={3}
								value={observacao}
								onChange={e => setObservacao(e.target.value)}
								className="w-full rounded-control border border-transparent bg-canvas px-3 py-2 text-base text-ink outline-none transition-[background-color,border-color,box-shadow] duration-150 placeholder:text-ink/60 focus:border-hairline focus:bg-paper focus:ring-[3px] focus:ring-primary-ring sm:text-sm"
							/>
						</div>
					</div>
				)}
			</Modal>
		</>
	);
}
