"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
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
import { LABEL } from "@/components/ui/field-classes";
import { fmtBRL, fmtData, fmtDataHora } from "@/lib/format";
import { registrarRecebimento } from "./actions";
import type { AcertoPendenteCard, AcertoHistoricoRow } from "./actions";
import { mensagemDeErro } from "@/lib/mensagem-erro";

export type { AcertoPendenteCard, AcertoHistoricoRow };

interface Props {
	readonly pendentes: AcertoPendenteCard[];
	readonly historico: AcertoHistoricoRow[];
}

type Aba = "PENDENTES" | "HISTORICO";

const ABAS = [
	{ value: "PENDENTES", label: "Pendentes" },
	{ value: "HISTORICO", label: "Histórico" },
] as const;

/**
 * Mesma pele dos campos de `field-classes`, sem a altura fixa — num textarea
 * a altura vem das linhas.
 */
const AREA_TEXTO = [
	"w-full rounded-control border border-transparent bg-canvas px-3 py-2 text-ink",
	"text-base sm:text-sm placeholder:text-ink/60",
	"outline-none transition-[background-color,border-color,box-shadow] duration-150",
	"focus:border-hairline focus:bg-paper focus:ring-[3px] focus:ring-primary-ring",
].join(" ");

const MODELO_LABEL: Record<string, string> = {
	COMISSAO: "% Comissão",
	VALOR_MINIMO: "Valor por produto",
};

const COLUNAS_HISTORICO: ColunaTabela<AcertoHistoricoRow>[] = [
	{
		id: "data",
		cabecalho: "Data",
		ordenarPor: r => r.data_recebimento,
		celula: r => <span className="text-ink">{fmtData(r.data_recebimento)}</span>,
	},
	{
		id: "revendedor",
		cabecalho: "Revendedor",
		ordenarPor: r => r.revendedor_nome,
		celula: r =>
			r.envio_id ? (
				<Link
					href={`/envios/${r.envio_id}`}
					className="font-medium text-accent hover:underline"
				>
					{r.revendedor_nome}
				</Link>
			) : (
				<span className="font-medium text-ink">{r.revendedor_nome}</span>
			),
	},
	{
		id: "tipo",
		cabecalho: "Tipo",
		soDesktop: true,
		ordenarPor: r => r.modelo_acerto,
		celula: r => (
			<span className="text-mid-gray">{MODELO_LABEL[r.modelo_acerto] ?? r.modelo_acerto}</span>
		),
	},
	{
		id: "valor",
		cabecalho: "Valor",
		alinhamento: "direita",
		ordenarPor: r => r.valor,
		celula: r => <span className="font-semibold text-ink">{fmtBRL(r.valor)}</span>,
	},
	{
		id: "observacao",
		cabecalho: "Observação",
		soDesktop: true,
		celula: r => <span className="text-mid-gray">{r.observacao ?? "—"}</span>,
	},
];

export default function FinanceiroView({ pendentes, historico }: Props) {
	const { showToast } = useToast();
	const [tab, setTab] = useState<Aba>("PENDENTES");
	const [receberOpen, setReceberOpen] = useState(false);
	const [selectedCard, setSelectedCard] = useState<AcertoPendenteCard | null>(
		null
	);
	const [valorRecebido, setValorRecebido] = useState("0");
	const [observacao, setObservacao] = useState("");
	const [saving, setSaving] = useState(false);

	const badgeVariant = (tipo: "COMISSAO" | "VALOR_MINIMO") =>
		tipo === "COMISSAO" ? ("info" as const) : ("neutral" as const);

	const primeiroAcerto = useMemo(
		() => selectedCard?.acertos[0] ?? null,
		[selectedCard]
	);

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
			showToast("Valor recebido inválido", "error");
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
				mensagemDeErro(err, "Erro ao registrar recebimento"),
				"error"
			);
		} finally {
			setSaving(false);
		}
	}

	return (
		<div className="flex flex-col gap-4">
			<SegmentedControl
				label="Situação dos acertos"
				options={ABAS}
				value={tab}
				onChange={setTab}
			/>

			{tab === "PENDENTES" ? (
				<>
					{pendentes.length === 0 ? (
						<EmptyState
							titulo="Nenhum acerto pendente"
							descricao="Quando uma loja tiver a conferência fechada, o acerto aparece aqui para você registrar o recebimento."
						/>
					) : (
						<div className="grid grid-cols-1 gap-3 md:grid-cols-2">
							{pendentes.map(card => {
								const totalComissao = card.acertos.reduce(
									(s, a) => s + (a.comissao_calculada ?? 0),
									0
								);
								const totalBruto = card.total_pendente + totalComissao;

								return (
									<Card key={card.revendedor_id} className="flex flex-col gap-3">
										{/* Cabeçalho */}
										<div className="flex items-start justify-between gap-2">
											<div className="min-w-0">
												<p className="text-sm font-semibold text-ink">
													{card.revendedor_nome}
												</p>
												<p className="text-xs text-mid-gray">
													{card.acertos.length} acerto{card.acertos.length !== 1 ? "s" : ""}{" "}
													· desde {fmtDataHora(card.mais_antigo)}
												</p>
											</div>
											<Badge variant={badgeVariant(card.modelo_acerto)}>
												{MODELO_LABEL[card.modelo_acerto]}
											</Badge>
										</div>

										{/* Composição do valor */}
										<dl className="divide-y divide-hairline rounded-nested bg-canvas text-xs">
											{card.modelo_acerto === "COMISSAO" ? (
												<>
													{/* Por acerto, quando há mais de um */}
													{card.acertos.length > 1 &&
														card.acertos.map((a, i) => {
															const brutoAcerto =
																(a.valor_liquido ?? 0) + (a.comissao_calculada ?? 0);
															return (
																<div
																	key={a.acerto_id}
																	className="flex items-start justify-between gap-2 px-3 py-2"
																>
																	<dt className="shrink-0">
																		<Link
																			href={`/envios/${a.envio_id}`}
																			className="text-accent hover:underline"
																		>
																			Envio {i + 1}
																		</Link>
																	</dt>
																	<dd className="flex flex-col items-end gap-0.5 text-right tabular-nums">
																		<span className="text-ink/70">{fmtBRL(brutoAcerto)}</span>
																		<span className="text-ink/70">
																			− {fmtBRL(a.comissao_calculada ?? 0)} com.
																		</span>
																		<span className="font-medium text-ink">
																			{fmtBRL(a.valor_liquido ?? 0)}
																		</span>
																	</dd>
																</div>
															);
														})}
													{/* Totais */}
													<div className="flex justify-between gap-2 px-3 py-2">
														<dt className="text-ink/70">
															{card.acertos.length > 1 ? "Total vendas" : "Total de vendas"}
														</dt>
														<dd className="font-medium text-ink tabular-nums">
															{fmtBRL(totalBruto)}
														</dd>
													</div>
													<div className="flex justify-between gap-2 px-3 py-2">
														<dt className="text-ink/70">Comissão</dt>
														<dd className="text-ink tabular-nums">− {fmtBRL(totalComissao)}</dd>
													</div>
													<div className="flex justify-between gap-2 px-3 py-2 font-semibold text-ink">
														<dt>Líquido a receber</dt>
														<dd className="tabular-nums">{fmtBRL(card.total_pendente)}</dd>
													</div>
												</>
											) : (
												<>
													{/* Por acerto, quando há mais de um — VALOR_MINIMO */}
													{card.acertos.length > 1 &&
														card.acertos.map((a, i) => (
															<div
																key={a.acerto_id}
																className="flex items-center justify-between gap-2 px-3 py-2"
															>
																<dt>
																	<Link
																		href={`/envios/${a.envio_id}`}
																		className="text-accent hover:underline"
																	>
																		Envio {i + 1}
																	</Link>
																</dt>
																<dd className="font-medium text-ink tabular-nums">
																	{fmtBRL(a.valor_calculado)}
																</dd>
															</div>
														))}
													<div className="flex justify-between gap-2 px-3 py-2 font-semibold text-ink">
														<dt>A receber</dt>
														<dd className="tabular-nums">{fmtBRL(card.total_pendente)}</dd>
													</div>
												</>
											)}
										</dl>

										{/* Link único quando só há um acerto */}
										{card.acertos.length === 1 && card.acertos[0].envio_id && (
											<Link
												href={`/envios/${card.acertos[0].envio_id}`}
												className="text-xs text-accent hover:underline"
											>
												Ver envio
											</Link>
										)}

										<Button className="mt-auto" onClick={() => abrirRecebimento(card)}>
											Registrar recebimento
										</Button>
									</Card>
								);
							})}
						</div>
					)}
				</>
			) : (
				<Card>
					<DataTable
						titulo="Recebimentos já registrados"
						colunas={COLUNAS_HISTORICO}
						linhas={historico}
						chave={r => r.acerto_id}
						vazio="Nenhum recebimento registrado ainda. Eles aparecem aqui assim que você der baixa num acerto pendente."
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
						<dl className="divide-y divide-hairline rounded-nested bg-canvas text-sm">
							<div className="flex justify-between gap-3 px-3 py-2">
								<dt className="text-ink/70">Revendedor</dt>
								<dd className="font-medium text-ink">{selectedCard.revendedor_nome}</dd>
							</div>
							<div className="flex justify-between gap-3 px-3 py-2">
								<dt className="text-ink/70">Acertos vinculados</dt>
								<dd className="font-medium text-ink tabular-nums">
									{selectedCard.acertos.length}
								</dd>
							</div>
							{selectedCard.modelo_acerto === "VALOR_MINIMO" ? (
								<div className="flex justify-between gap-3 px-3 py-2">
									<dt className="text-ink/70">Valor calculado</dt>
									<dd className="font-medium text-ink tabular-nums">
										{fmtBRL(selectedCard.total_pendente)}
									</dd>
								</div>
							) : (
								<>
									<div className="flex justify-between gap-3 px-3 py-2">
										<dt className="text-ink/70">Valor líquido</dt>
										<dd className="font-medium text-ink tabular-nums">
											{fmtBRL(
												selectedCard.acertos.reduce(
													(a, c) => a + (c.valor_liquido ?? 0),
													0
												)
											)}
										</dd>
									</div>
									<div className="flex justify-between gap-3 px-3 py-2">
										<dt className="text-ink/70">Comissão calculada</dt>
										<dd className="font-medium text-ink tabular-nums">
											{fmtBRL(
												selectedCard.acertos.reduce(
													(a, c) => a + (c.comissao_calculada ?? 0),
													0
												)
											)}
										</dd>
									</div>
								</>
							)}
						</dl>

						{selectedCard.modelo_acerto === "VALOR_MINIMO" && (
							<Input
								label="Valor recebido"
								type="number"
								step="0.01"
								value={valorRecebido}
								onChange={e => setValorRecebido(e.target.value)}
							/>
						)}

						<div className="flex flex-col gap-1.5">
							<label htmlFor="obs-recebimento" className={LABEL}>
								Observação
							</label>
							<textarea
								id="obs-recebimento"
								rows={3}
								value={observacao}
								onChange={e => setObservacao(e.target.value)}
								className={AREA_TEXTO}
							/>
						</div>
					</div>
				)}
			</Modal>
		</div>
	);
}
