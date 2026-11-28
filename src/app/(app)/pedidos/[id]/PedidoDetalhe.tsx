"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
	Badge,
	Button,
	Card,
	DataTable,
	Modal,
	PageHeading,
	useToast,
	type ColunaTabela,
} from "@/components/ui";
import PedidoModal from "../PedidoModal";
import { atualizarStatusPedido, deletarPedido } from "../actions";
import { fmtBRL, fmtData } from "@/lib/format";
import {
	STATUS_LABEL,
	STATUS_ORDEM,
	STATUS_VARIANTE,
} from "@/modules/pedido/status";

import type {
	PedidoStatus,
	CanalPedido,
	FormaPagamento,
	Prioridade,
	StatusPagamento,
} from "../actions";

type ItemModelo = { codigo: string; nome: string } | null;

interface Item {
	item_id: string;
	tipo: string;
	modelo_id: string | null;
	descricao_custom: string | null;
	tempo_impressao_min: number | null;
	peso_g: number | null;
	num_placas: number | null;
	quantidade: number;
	preco_venda_unit: number | null;
	custo_unit: number | null;
	observacao: string | null;
	modelo: ItemModelo | ItemModelo[];
}

interface Pedido {
	pedido_id: string;
	numero_pedido: string;
	data_pedido: string;
	data_prazo: string | null;
	data_inicio_producao: string | null;
	data_conclusao_producao: string | null;
	data_entrega: string | null;
	canal: CanalPedido;
	status: PedidoStatus;
	prioridade: Prioridade;
	cliente_nome: string | null;
	cliente_telefone: string | null;
	cliente_email: string | null;
	cliente_referencia: string | null;
	forma_pagamento: FormaPagamento | null;
	status_pagamento: StatusPagamento;
	valor_sinal: number | null;
	desconto_valor: number | null;
	taxa_marketplace_pct: number | null;
	custo_envio: number | null;
	outros_encargos: number | null;
	observacao: string | null;
	created_at: string;
	updated_at: string;
	itens: Item[];
}

interface Props {
	readonly pedido: Pedido;
}


const CANAL_LABEL: Record<CanalPedido, string> = {
	PRESENCIAL: "Presencial",
	WHATSAPP: "WhatsApp",
	INSTAGRAM: "Instagram",
	SHOPEE: "Shopee",
};

const PAGAMENTO_LABEL: Record<StatusPagamento, string> = {
	PENDENTE: "Pendente",
	SINAL_RECEBIDO: "Sinal recebido",
	PAGO: "Pago",
};

const FORMA_PAGAMENTO_LABEL: Record<FormaPagamento, string> = {
	PIX: "PIX",
	DINHEIRO: "Dinheiro",
	CARTAO: "Cartão",
	OUTRO: "Outro",
};

/** Prioridade normal não aparece: só o que foge do normal vira pílula. */
const PRIORIDADE_BADGE: Record<
	Prioridade,
	{ label: string; variant: "warning" | "danger" } | null
> = {
	NORMAL: null,
	ALTA: { label: "Alta prioridade", variant: "warning" },
	URGENTE: { label: "Urgente", variant: "danger" },
};

function pagamentoVariant(s: StatusPagamento): "success" | "warning" | "neutral" {
	if (s === "PAGO") return "success";
	if (s === "SINAL_RECEBIDO") return "warning";
	return "neutral";
}

function getModeloInfo(item: Item): ItemModelo {
	if (Array.isArray(item.modelo)) return item.modelo[0] ?? null;
	return item.modelo;
}

const COLUNAS_ITENS: ColunaTabela<Item>[] = [
	{
		id: "item",
		cabecalho: "Item",
		celula: item => {
			const modelo = getModeloInfo(item);
			const temFicha =
				item.tempo_impressao_min != null ||
				item.peso_g != null ||
				item.num_placas != null;
			return (
				<div className="flex flex-col gap-0.5">
					{item.tipo === "PRODUTO" && modelo ? (
						<>
							<Link
								href={`/produtos/${item.modelo_id}`}
								className="font-medium text-primary uppercase hover:underline"
							>
								{modelo.nome}
							</Link>
							<span className="text-xs text-mid-gray">{modelo.codigo}</span>
						</>
					) : (
						<>
							<span className="font-medium text-ink">
								{item.descricao_custom ?? "Item personalizado"}
							</span>
							<span className="text-xs text-mid-gray">Coringa</span>
						</>
					)}
					{temFicha && (
						<span className="flex flex-wrap gap-2 text-xs text-mid-gray">
							{item.tempo_impressao_min != null && <span>{item.tempo_impressao_min}min</span>}
							{item.peso_g != null && <span>{item.peso_g}g</span>}
							{item.num_placas != null && <span>{item.num_placas} placas</span>}
						</span>
					)}
				</div>
			);
		},
	},
	{
		id: "qtd",
		cabecalho: "Qtd",
		alinhamento: "direita",
		celula: item => item.quantidade,
	},
	{
		id: "preco",
		cabecalho: "Preço unit.",
		alinhamento: "direita",
		celula: item => <span className="text-ink/70">{fmtBRL(item.preco_venda_unit)}</span>,
	},
	{
		id: "subtotal",
		cabecalho: "Subtotal",
		alinhamento: "direita",
		celula: item => (
			<span className="font-medium text-ink">
				{fmtBRL((item.preco_venda_unit ?? 0) * item.quantidade)}
			</span>
		),
	},
];

export default function PedidoDetalhe({ pedido }: Props) {
	const { showToast } = useToast();
	const router = useRouter();
	const [editOpen, setEditOpen] = useState(false);
	const [updating, setUpdating] = useState(false);
	const [confirmDelete, setConfirmDelete] = useState(false);

	const currentIdx = STATUS_ORDEM.indexOf(pedido.status);

	async function handleStatusChange(status: PedidoStatus) {
		setUpdating(true);
		try {
			await atualizarStatusPedido(pedido.pedido_id, status);
			showToast(`Status atualizado para "${STATUS_LABEL[status]}"`, "success");
			router.refresh();
		} catch {
			showToast("Erro ao atualizar status", "error");
		} finally {
			setUpdating(false);
		}
	}

	async function handleDelete() {
		try {
			await deletarPedido(pedido.pedido_id);
			showToast("Pedido excluído", "success");
			router.push("/pedidos");
		} catch {
			showToast("Erro ao excluir pedido", "error");
		}
	}

	const pedidoParaEditar = {
		pedido_id: pedido.pedido_id,
		numero_pedido: pedido.numero_pedido,
		canal: pedido.canal,
		status: pedido.status,
		prioridade: pedido.prioridade,
		data_pedido: pedido.data_pedido,
		cliente_nome: pedido.cliente_nome,
		cliente_telefone: pedido.cliente_telefone,
		cliente_email: pedido.cliente_email,
		cliente_referencia: pedido.cliente_referencia,
		data_prazo: pedido.data_prazo,
		forma_pagamento: pedido.forma_pagamento,
		status_pagamento: pedido.status_pagamento,
		valor_sinal: pedido.valor_sinal,
		desconto_valor: pedido.desconto_valor,
		taxa_marketplace_pct: pedido.taxa_marketplace_pct,
		custo_envio: pedido.custo_envio,
		outros_encargos: pedido.outros_encargos,
		observacao: pedido.observacao,
		itens: pedido.itens.map(i => ({
			tipo: i.tipo as "PRODUTO" | "CORINGA",
			modelo_id: i.modelo_id,
			descricao_custom: i.descricao_custom,
			tempo_impressao_min: i.tempo_impressao_min,
			peso_g: i.peso_g,
			num_placas: i.num_placas,
			quantidade: i.quantidade,
			preco_venda_unit: i.preco_venda_unit,
			custo_unit: i.custo_unit,
			observacao: i.observacao,
		})),
	};

	const titulo = (() => {
		const primeiro = pedido.itens[0];
		if (!primeiro) return pedido.numero_pedido;
		if (primeiro.tipo === "PRODUTO") {
			const m = getModeloInfo(primeiro);
			return m?.nome ?? pedido.numero_pedido;
		}
		return primeiro.descricao_custom ?? pedido.numero_pedido;
	})();

	const prazoAtrasado =
		pedido.data_prazo != null &&
		new Date(`${pedido.data_prazo.slice(0, 10)}T00:00:00`) < new Date() &&
		pedido.status !== "ENTREGUE" &&
		pedido.status !== "CANCELADO";

	const prioridade = PRIORIDADE_BADGE[pedido.prioridade];

	return (
		<div className="flex w-full max-w-3xl flex-col gap-6">
			<div className="flex flex-col gap-3">
				<Link
					href="/pedidos"
					className="inline-flex w-fit items-center gap-1.5 text-sm text-primary hover:underline"
				>
					<ArrowLeft aria-hidden className="size-4" />
					Pedidos
				</Link>

				<PageHeading
					titulo={titulo}
					className="[&_h1]:uppercase"
					descricao={
						<span className="flex flex-wrap items-center gap-2">
							<span className="font-mono text-xs text-mid-gray">{pedido.numero_pedido}</span>
							<Badge variant={STATUS_VARIANTE[pedido.status]}>
								{STATUS_LABEL[pedido.status]}
							</Badge>
							{prioridade && <Badge variant={prioridade.variant}>{prioridade.label}</Badge>}
						</span>
					}
					acao={
						<div className="flex gap-2">
							<Button variant="secondary" onClick={() => setEditOpen(true)}>
								Editar
							</Button>
							<Button variant="danger" onClick={() => setConfirmDelete(true)}>
								Excluir
							</Button>
						</div>
					}
				/>
			</div>

			{/* Esteira de status */}
			{pedido.status !== "CANCELADO" && (
				<Card title="Progresso">
					<div className="flex flex-wrap items-center gap-1.5">
						{STATUS_ORDEM.map((s, i) => {
							const done = i < currentIdx;
							const active = i === currentIdx;
							const future = i > currentIdx;
							let stepClass = "cursor-default border-transparent bg-canvas text-ink/60";
							if (done) stepClass = "cursor-default border-hairline bg-paper text-ink";
							else if (active) stepClass = "cursor-default border-primary bg-primary text-white";
							else if (future)
								stepClass =
									"cursor-pointer border-hairline bg-paper text-primary hover:bg-primary-soft";
							return (
								<button
									key={s}
									type="button"
									disabled={!future || updating}
									onClick={() => future && handleStatusChange(s)}
									title={future ? `Avançar para "${STATUS_LABEL[s]}"` : undefined}
									className={`inline-flex h-8 items-center rounded-control border px-3 text-xs font-medium transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${stepClass}`}
								>
									{STATUS_LABEL[s]}
								</button>
							);
						})}
						{pedido.status !== "ENTREGUE" && (
							<button
								type="button"
								disabled={updating}
								onClick={() => handleStatusChange("CANCELADO")}
								className="ml-auto inline-flex h-8 cursor-pointer items-center rounded-control border border-hairline px-3 text-xs font-medium text-danger transition-colors outline-none hover:bg-danger/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
							>
								Cancelar pedido
							</button>
						)}
					</div>
				</Card>
			)}

			{/* Dados gerais */}
			<div className="grid grid-cols-1 gap-4 md:grid-cols-2">
				<Card title="Identificação">
					<DescList>
						<DescTerm>Canal</DescTerm>
						<DescDetail>{CANAL_LABEL[pedido.canal]}</DescDetail>
						<DescTerm>Data do pedido</DescTerm>
						<DescDetail>{fmtData(pedido.data_pedido)}</DescDetail>
						<DescTerm>Prazo de entrega</DescTerm>
						<DescDetail className={prazoAtrasado ? "font-medium text-danger" : undefined}>
							{fmtData(pedido.data_prazo)}
						</DescDetail>
						{Boolean(pedido.data_inicio_producao) && (
							<>
								<DescTerm>Início produção</DescTerm>
								<DescDetail>{fmtData(pedido.data_inicio_producao)}</DescDetail>
							</>
						)}
						{Boolean(pedido.data_conclusao_producao) && (
							<>
								<DescTerm>Conclusão produção</DescTerm>
								<DescDetail>{fmtData(pedido.data_conclusao_producao)}</DescDetail>
							</>
						)}
						{Boolean(pedido.data_entrega) && (
							<>
								<DescTerm>Data de entrega</DescTerm>
								<DescDetail>{fmtData(pedido.data_entrega)}</DescDetail>
							</>
						)}
					</DescList>
				</Card>

				<Card title="Cliente">
					<DescList>
						<DescTerm>Nome</DescTerm>
						<DescDetail>{pedido.cliente_nome ?? "—"}</DescDetail>
						<DescTerm>Telefone</DescTerm>
						<DescDetail>
							{pedido.cliente_telefone ? (
								<a
									href={`https://wa.me/55${pedido.cliente_telefone.replace(/\D/g, "")}`}
									target="_blank"
									rel="noopener noreferrer"
									className="text-primary hover:underline"
								>
									{pedido.cliente_telefone}
								</a>
							) : (
								"—"
							)}
						</DescDetail>
						<DescTerm>E-mail</DescTerm>
						<DescDetail>{pedido.cliente_email ?? "—"}</DescDetail>
						<DescTerm>Referência</DescTerm>
						<DescDetail>{pedido.cliente_referencia ?? "—"}</DescDetail>
					</DescList>
				</Card>
			</div>

			{/* Itens */}
			<Card title={`Itens (${pedido.itens.length})`}>
				<DataTable
					titulo={`Itens do pedido ${pedido.numero_pedido}`}
					colunas={COLUNAS_ITENS}
					linhas={pedido.itens}
					chave={item => item.item_id}
					vazio="Nenhum item neste pedido. Use Editar para adicionar o primeiro."
				/>
			</Card>

			{/* Financeiro */}
			<Card title="Financeiro">
				{(() => {
					const subtotal = pedido.itens.reduce(
						(sum, it) => sum + (it.preco_venda_unit ?? 0) * (it.quantidade ?? 1), 0
					);
					const desconto = pedido.desconto_valor ?? 0;
					const total = Math.max(0, subtotal - desconto);
					const custoProducao = pedido.itens.reduce(
						(sum, it) => sum + (it.custo_unit ?? 0) * (it.quantidade ?? 1), 0
					);
					const taxaPct = pedido.taxa_marketplace_pct ?? 0;
					const taxaMarketplace = (total * taxaPct) / 100;
					const custoEnvio = pedido.custo_envio ?? 0;
					const outrosEncargos = pedido.outros_encargos ?? 0;
					const totalCustos = custoProducao + taxaMarketplace + custoEnvio + outrosEncargos;
					const lucro = total - totalCustos;
					const hasCosts = custoProducao > 0 || taxaMarketplace > 0 || custoEnvio > 0 || outrosEncargos > 0;

					return (
						<div className="flex flex-col gap-4">
							<DescList>
								<DescTerm>Forma de pagamento</DescTerm>
								<DescDetail>
									{pedido.forma_pagamento ? FORMA_PAGAMENTO_LABEL[pedido.forma_pagamento] : "—"}
								</DescDetail>
								<DescTerm>Status do pagamento</DescTerm>
								<DescDetail>
									<Badge variant={pagamentoVariant(pedido.status_pagamento)}>
										{PAGAMENTO_LABEL[pedido.status_pagamento]}
									</Badge>
								</DescDetail>
								{Boolean(pedido.valor_sinal) && (
									<>
										<DescTerm>Sinal / entrada</DescTerm>
										<DescDetail>{fmtBRL(pedido.valor_sinal)}</DescDetail>
									</>
								)}
							</DescList>

							<div className="flex flex-col gap-1.5 rounded-nested bg-canvas px-4 py-3 text-sm tabular-nums">
								<div className="flex justify-between text-ink/70">
									<span>Subtotal</span>
									<span>{fmtBRL(subtotal)}</span>
								</div>
								{desconto > 0 && (
									<div className="flex justify-between text-ink/70">
										<span>Desconto</span>
										<span>−{fmtBRL(desconto)}</span>
									</div>
								)}
								<div className="flex justify-between border-t border-hairline pt-1.5 font-semibold text-ink">
									<span>Total (receita)</span>
									<span>{fmtBRL(total)}</span>
								</div>

								{hasCosts && (
									<>
										{/* Custos operacionais — itens + taxas numa só seção */}
										<div className="mt-0.5 flex flex-col gap-1 border-t border-hairline pt-1.5">
											<p className="mb-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink/70">
												Custos operacionais
											</p>

											{/* Por item */}
											{pedido.itens.map(it => {
												const c = (it.custo_unit ?? 0) * (it.quantidade ?? 1);
												if (c === 0) return null;
												const nome = Array.isArray(it.modelo)
													? it.modelo[0]?.nome
													: it.modelo?.nome;
												return (
													<div key={it.item_id} className="flex justify-between gap-2 text-ink/70">
														<span className="truncate text-xs uppercase">{nome ?? it.descricao_custom ?? "Item"}{it.quantidade > 1 ? ` ×${it.quantidade}` : ""}</span>
														<span className="shrink-0">−{fmtBRL(c)}</span>
													</div>
												);
											})}

											{/* Taxas e encargos */}
											{taxaMarketplace > 0 && (
												<div className="flex justify-between text-ink/70">
													<span>Taxa marketplace ({taxaPct}%)</span>
													<span>−{fmtBRL(taxaMarketplace)}</span>
												</div>
											)}
											{custoEnvio > 0 && (
												<div className="flex justify-between text-ink/70">
													<span>Custo de envio</span>
													<span>−{fmtBRL(custoEnvio)}</span>
												</div>
											)}
											{outrosEncargos > 0 && (
												<div className="flex justify-between text-ink/70">
													<span>Outros encargos</span>
													<span>−{fmtBRL(outrosEncargos)}</span>
												</div>
											)}

											<div className="flex justify-between border-t border-hairline pt-1 font-medium text-ink">
												<span>Total custos</span>
												<span>−{fmtBRL(custoProducao + taxaMarketplace + custoEnvio + outrosEncargos)}</span>
											</div>
										</div>

										{/* Lucro final */}
										<div className={`mt-0.5 flex justify-between border-t border-hairline pt-1.5 font-semibold ${lucro >= 0 ? "text-ink" : "text-danger"}`}>
											<span>Lucro estimado</span>
											<span>{fmtBRL(lucro)}</span>
										</div>
									</>
								)}
							</div>
						</div>
					);
				})()}
			</Card>

			{Boolean(pedido.observacao) && (
				<Card title="Observações">
					<p className="whitespace-pre-wrap text-sm text-ink">{pedido.observacao}</p>
				</Card>
			)}

			<PedidoModal
				open={editOpen}
				onClose={() => setEditOpen(false)}
				pedido={pedidoParaEditar}
			/>

			<Modal
				open={confirmDelete}
				onClose={() => setConfirmDelete(false)}
				title="Excluir pedido?"
				footer={
					<>
						<Button variant="ghost" onClick={() => setConfirmDelete(false)}>
							Cancelar
						</Button>
						<Button variant="danger" onClick={handleDelete}>
							Excluir
						</Button>
					</>
				}
			>
				<p className="text-sm text-ink/80">
					O pedido {pedido.numero_pedido} será removido. Esta ação não pode ser desfeita.
				</p>
			</Modal>
		</div>
	);
}

function DescList({ children }: { readonly children: React.ReactNode }) {
	return (
		<dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
			{children}
		</dl>
	);
}

function DescTerm({ children }: { readonly children: React.ReactNode }) {
	return (
		<dt className="self-center text-xs uppercase tracking-wide text-mid-gray">
			{children}
		</dt>
	);
}

function DescDetail({
	children,
	className,
}: {
	readonly children: React.ReactNode;
	readonly className?: string;
}) {
	return <dd className={`text-ink ${className ?? ""}`}>{children}</dd>;
}
