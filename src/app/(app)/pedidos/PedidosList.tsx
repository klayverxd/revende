"use client";

import { useState, useTransition, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, Plus, TriangleAlert } from "lucide-react";
import { Badge, Button, Card, EmptyState, Input, useToast } from "@/components/ui";
import PedidoModal from "./PedidoModal";
import { atualizarStatusPedido, patchPedido } from "./actions";
import { fmtBRL, fmtData } from "@/lib/format";
import {
	PEDIDO_STATUS,
	STATUS_LABEL,
	STATUS_VARIANTE,
} from "@/modules/pedido/status";

import type { PedidoStatus, CanalPedido, Prioridade, StatusPagamento, FormaPagamento } from "./actions";
import { mensagemDeErro } from "@/lib/mensagem-erro";

export interface PedidoRow {
	pedido_id: string;
	numero_pedido: string;
	data_pedido: string;
	data_prazo: string | null;
	canal: CanalPedido;
	status: PedidoStatus;
	prioridade: Prioridade;
	cliente_nome: string | null;
	status_pagamento: StatusPagamento;
	forma_pagamento: FormaPagamento | null;
	created_at: string;
	produtos: string[];
	receita: number | null;
	lucro: number | null;
}

/** Prioridade normal não vira pílula: só o que foge do normal aparece. */
const PRIORIDADE_BADGE: Record<
	Prioridade,
	{ label: string; variant: "warning" | "danger" } | null
> = {
	NORMAL: null,
	ALTA: { label: "Alta", variant: "warning" },
	URGENTE: { label: "Urgente", variant: "danger" },
};

const ALL_STATUSES: PedidoStatus[] = [
	"NOVO",
	"EM_MODELAGEM",
	"AGUARDANDO_IMPRESSAO",
	"IMPRIMINDO",
	"EM_ACABAMENTO",
	"PRONTO",
	"ENVIADO",
	"ENTREGUE",
	"CANCELADO",
];

const FILTRO_BASE =
	"inline-flex h-8 cursor-pointer items-center rounded-control border px-3 text-xs font-medium transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const FILTRO_ATIVO = "border-primary bg-primary text-white";
const FILTRO_INATIVO = "border-hairline bg-paper text-mid-gray hover:bg-canvas hover:text-ink";

/** Célula de cabeçalho da tabela, no mesmo recuo do `DataTable`. */
const TH = "py-2 font-medium";
/** Célula de conteúdo. */
const TD = "py-3 align-top";
/** Recuo da primeira e da última coluna, que encostam na borda do card. */
const PRIMEIRA = "pl-4 pr-2 sm:pl-5";
const ULTIMA = "pl-2 pr-4 sm:pr-5";

interface Props {
	readonly pedidos: PedidoRow[];
}

function StatusDropdown({
	pedidoId,
	status,
	onSelect,
	loading,
}: {
	readonly pedidoId: string;
	readonly status: PedidoStatus;
	readonly onSelect: (pedidoId: string, s: PedidoStatus) => void;
	readonly loading: boolean;
}) {
	const [optimistic, setOptimistic] = useState(status);
	useEffect(() => { setOptimistic(status); }, [status]);
	const displayed = loading ? optimistic : status;
	const [open, setOpen] = useState(false);
	const [menuPos, setMenuPos] = useState<
		{ flipUp: false; top: number; left: number } |
		{ flipUp: true; bottom: number; left: number }
	>({ flipUp: false, top: 0, left: 0 });
	const btnRef = useRef<HTMLButtonElement>(null);
	const menuRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (!open) return;
		function handleClick(e: MouseEvent) {
			const t = e.target as Node;
			const insideBtn = btnRef.current?.contains(t);
			const insideMenu = menuRef.current?.contains(t);
			if (!insideBtn && !insideMenu) setOpen(false);
		}
		function handleScroll() { setOpen(false); }
		document.addEventListener("mousedown", handleClick);
		document.addEventListener("scroll", handleScroll, true);
		return () => {
			document.removeEventListener("mousedown", handleClick);
			document.removeEventListener("scroll", handleScroll, true);
		};
	}, [open]);

	function handleToggle() {
		if (!btnRef.current) return;
		const r = btnRef.current.getBoundingClientRect();
		const estimatedMenuHeight = PEDIDO_STATUS.length * 30 + 16;
		const flipUp = r.bottom + estimatedMenuHeight > window.innerHeight;
		if (flipUp) {
			setMenuPos({ flipUp: true, bottom: window.innerHeight - r.top + 4, left: r.left });
		} else {
			setMenuPos({ flipUp: false, top: r.bottom + 4, left: r.left });
		}
		setOpen(v => !v);
	}

	const isFinal = displayed === "ENTREGUE" || displayed === "CANCELADO";

	return (
		<>
			<button
				ref={btnRef}
				type="button"
				disabled={loading || isFinal}
				onClick={handleToggle}
				aria-haspopup="menu"
				aria-expanded={open}
				className={`inline-flex items-center gap-1 rounded-control outline-none transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
					isFinal ? "cursor-default" : "cursor-pointer not-disabled:hover:opacity-80"
				} ${loading ? "opacity-50" : ""}`}
			>
				<Badge variant={STATUS_VARIANTE[displayed]}>
					{loading ? "…" : STATUS_LABEL[displayed]}
				</Badge>
				{!isFinal && <ChevronDown aria-hidden className="size-3 shrink-0 text-mid-gray" />}
			</button>

			{open && createPortal(
				<div
					ref={menuRef}
					style={menuPos.flipUp
						? { position: "fixed", bottom: menuPos.bottom, left: menuPos.left }
						: { position: "fixed", top: menuPos.top, left: menuPos.left }
					}
					className="z-50 min-w-44 rounded-nested border border-hairline bg-paper py-1 shadow-[0_0_0_1px_rgb(23_23_23/0.05),0_12px_24px_-8px_rgb(0_0_0/0.25)]"
				>
					{PEDIDO_STATUS.filter(s => s !== displayed).map(s => (
						<button
							key={s}
							type="button"
							onClick={() => {
								setOpen(false);
								setOptimistic(s);
								onSelect(pedidoId, s);
							}}
							className={`flex w-full cursor-pointer items-center px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-canvas ${
								s === "CANCELADO" ? "mt-1 border-t border-hairline pt-2 text-danger" : "text-ink"
							}`}
						>
							{STATUS_LABEL[s]}
						</button>
					))}
				</div>,
				document.body
			)}
		</>
	);
}

// `campo-select`: a lista aberta ganha o painel do Select de @/components/ui
// (globals.css) — sem ele, os três selects da tabela abriam a lista crua do
// sistema operacional, quadrada e no azul do Windows.
const inlineSelect =
	"campo-select cursor-pointer appearance-none rounded-sm border-0 bg-transparent p-0 text-sm text-ink outline-none transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

const STATUS_PAG_COLOR: Record<StatusPagamento, string> = {
	PENDENTE: "text-warning",
	SINAL_RECEBIDO: "text-accent",
	PAGO: "text-success",
};

function FormaPagCell({
	pedidoId,
	forma,
	onSave,
}: {
	readonly pedidoId: string;
	readonly forma: FormaPagamento | null;
	readonly onSave: (pedidoId: string, forma: FormaPagamento | null) => void;
}) {
	const [value, setValue] = useState(forma);
	useEffect(() => { setValue(forma); }, [forma]);
	return (
		<select
			aria-label="Forma de pagamento"
			value={value ?? ""}
			onChange={e => {
				const v = (e.target.value as FormaPagamento) || null;
				setValue(v);
				onSave(pedidoId, v);
			}}
			className={`${inlineSelect} text-xs`}
		>
			<option value="">—</option>
			<option value="PIX">Pix</option>
			<option value="DINHEIRO">Dinheiro</option>
			<option value="CARTAO">Cartão</option>
			<option value="OUTRO">Outro</option>
		</select>
	);
}

function StatusPagCell({
	pedidoId,
	statusPag,
	onSave,
}: {
	readonly pedidoId: string;
	readonly statusPag: StatusPagamento;
	readonly onSave: (pedidoId: string, s: StatusPagamento) => void;
}) {
	const [value, setValue] = useState(statusPag);
	useEffect(() => { setValue(statusPag); }, [statusPag]);
	return (
		<select
			aria-label="Status do pagamento"
			value={value}
			onChange={e => {
				const v = e.target.value as StatusPagamento;
				setValue(v);
				onSave(pedidoId, v);
			}}
			className={`${inlineSelect} text-xs font-medium ${STATUS_PAG_COLOR[value]}`}
		>
			<option value="PENDENTE">Pendente</option>
			<option value="SINAL_RECEBIDO">Sinal</option>
			<option value="PAGO">Pago</option>
		</select>
	);
}

function CanalCell({
	pedidoId,
	canal,
	onSave,
}: {
	readonly pedidoId: string;
	readonly canal: CanalPedido;
	readonly onSave: (pedidoId: string, canal: CanalPedido) => void;
}) {
	return (
		<select
			aria-label="Canal do pedido"
			value={canal}
			onChange={e => onSave(pedidoId, e.target.value as CanalPedido)}
			className={inlineSelect}
		>
			<option value="PRESENCIAL">Presencial</option>
			<option value="WHATSAPP">WhatsApp</option>
			<option value="INSTAGRAM">Instagram</option>
			<option value="SHOPEE">Shopee</option>
		</select>
	);
}

function PrazoCell({
	pedidoId,
	dataPrazo,
	atrasado,
	onSave,
}: {
	readonly pedidoId: string;
	readonly dataPrazo: string | null;
	readonly atrasado: boolean | "" | null;
	readonly onSave: (pedidoId: string, data: string | null) => void;
}) {
	const ref = useRef<HTMLInputElement>(null);
	let colorClass = "text-ink/60";
	if (atrasado) colorClass = "font-medium text-danger";
	else if (dataPrazo) colorClass = "text-ink";

	function handleClick() { ref.current?.showPicker?.(); ref.current?.focus(); }
	function handleKeyDown(e: React.KeyboardEvent) {
		if (e.key === "Enter" || e.key === " ") handleClick();
	}

	return (
		<span
			role="button"
			tabIndex={0}
			className={`relative inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-sm hover:underline ${colorClass}`}
			onClick={handleClick}
			onKeyDown={handleKeyDown}
		>
			{dataPrazo ? fmtData(dataPrazo) : "—"}
			{Boolean(atrasado) && <TriangleAlert aria-label="Atrasado" className="size-3.5 shrink-0" />}
			<input
				ref={ref}
				type="date"
				aria-label="Prazo de entrega"
				defaultValue={dataPrazo?.slice(0, 10) ?? ""}
				onBlur={e => onSave(pedidoId, e.target.value || null)}
				className="sr-only"
			/>
		</span>
	);
}

export default function PedidosList({ pedidos }: Props) {
	const [novoOpen, setNovoOpen] = useState(false);
	const [filtroStatus, setFiltroStatus] = useState<PedidoStatus | "">("");
	const [busca, setBusca] = useState("");
	const [advancing, setAdvancing] = useState<string | null>(null);
	const [isPending, startTransition] = useTransition();
	const router = useRouter();
	const { showToast } = useToast();

	const normalize = (s: string) =>
		s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

	const exibidos = (() => {
		const q = normalize(busca.trim());
		if (q) {
			return pedidos.filter(p =>
				normalize(p.numero_pedido).includes(q) ||
				normalize(p.cliente_nome ?? "").includes(q) ||
				p.produtos.some(nome => normalize(nome).includes(q))
			);
		}
		if (filtroStatus) return pedidos.filter(p => p.status === filtroStatus);
		return pedidos.filter(p => p.status !== "ENTREGUE" && p.status !== "CANCELADO");
	})();

	const ativos = pedidos.filter(
		p => p.status !== "ENTREGUE" && p.status !== "CANCELADO"
	).length;

	function handlePatch(pedidoId: string, campos: Parameters<typeof patchPedido>[1]) {
		startTransition(async () => {
			try {
				await patchPedido(pedidoId, campos);
				router.refresh();
			} catch {
				showToast("Erro ao atualizar pedido", "error");
			}
		});
	}

	function handleStatusSelect(pedidoId: string, novoStatus: PedidoStatus) {
		setAdvancing(pedidoId);
		startTransition(async () => {
			try {
				await atualizarStatusPedido(pedidoId, novoStatus);
				showToast(`Status: "${STATUS_LABEL[novoStatus]}"`, "success");
				router.refresh();
			} catch (err) {
				console.error("[handleStatusSelect]", err);
				showToast(mensagemDeErro(err, "Não foi possível mudar o status"), "error");
				router.refresh();
			} finally {
				setAdvancing(null);
			}
		});
	}

	const buscando = busca.trim().length > 0;

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="flex flex-wrap gap-1.5">
					<button
						type="button"
						onClick={() => setFiltroStatus("")}
						className={`${FILTRO_BASE} ${filtroStatus === "" ? FILTRO_ATIVO : FILTRO_INATIVO}`}
					>
						Ativos ({ativos})
					</button>
					{ALL_STATUSES.map(s => {
						const count = pedidos.filter(p => p.status === s).length;
						if (count === 0) return null;
						return (
							<button
								key={s}
								type="button"
								onClick={() => setFiltroStatus(prev => (prev === s ? "" : s))}
								className={`${FILTRO_BASE} ${filtroStatus === s ? FILTRO_ATIVO : FILTRO_INATIVO}`}
							>
								{STATUS_LABEL[s]} ({count})
							</button>
						);
					})}
				</div>
				<div className="flex shrink-0 items-center gap-2">
					<Input
						type="search"
						aria-label="Buscar pedido"
						value={busca}
						onChange={e => setBusca(e.target.value)}
						placeholder="Buscar pedido..."
						className="w-44"
					/>
					<Button variant="primary" onClick={() => setNovoOpen(true)}>
						<Plus aria-hidden />
						Novo pedido
					</Button>
				</div>
			</div>

			<Card>
				{exibidos.length === 0 ? (
					<EmptyState
						titulo={buscando ? "Nenhum pedido encontrado" : "Nenhum pedido ativo"}
						descricao={
							buscando
								? "Tente outro nome, número ou produto."
								: "Crie o primeiro pedido para começar a esteira."
						}
						acao={
							buscando ? undefined : (
								<Button variant="primary" onClick={() => setNovoOpen(true)}>
									<Plus aria-hidden />
									Novo pedido
								</Button>
							)
						}
					/>
				) : (
					<div className="-mx-4 overflow-x-auto overscroll-x-contain sm:-mx-5">
						<table className="w-full min-w-[46rem] text-sm">
							<caption className="sr-only">Pedidos</caption>
							<thead>
								<tr className="border-b border-hairline text-left text-xs text-mid-gray">
									<th scope="col" className={`${TH} ${PRIMEIRA}`}>Pedido</th>
									<th scope="col" className={`${TH} px-2`}>Cliente</th>
									<th scope="col" className={`${TH} px-2`}>Canal</th>
									<th scope="col" className={`${TH} px-2`}>Status</th>
									<th scope="col" className={`${TH} px-2`}>Prazo</th>
									<th scope="col" className={`${TH} px-2`}>Pagamento</th>
									<th scope="col" className={`${TH} ${ULTIMA} text-right`}>Financeiro</th>
								</tr>
							</thead>
							<tbody>
								{exibidos.map(p => {
									const atrasado =
										p.data_prazo &&
										p.status !== "ENVIADO" &&
										p.status !== "ENTREGUE" &&
										p.status !== "CANCELADO" &&
										new Date(`${p.data_prazo.slice(0, 10)}T00:00:00`) < new Date();
									const isAdvancing = advancing === p.pedido_id && isPending;
									const prioridade = PRIORIDADE_BADGE[p.prioridade];
									return (
										<tr
											key={p.pedido_id}
											className="border-b border-hairline transition-colors last:border-0 hover:bg-surface-alt"
										>
											<td className={`${TD} ${PRIMEIRA}`}>
												<div className="flex flex-wrap items-center gap-2">
													<Link
														href={`/pedidos/${p.pedido_id}`}
														className="font-medium text-accent uppercase hover:underline"
													>
														{p.produtos[0] ?? p.numero_pedido}
													</Link>
													{prioridade && (
														<Badge variant={prioridade.variant}>{prioridade.label}</Badge>
													)}
												</div>
												<div className="mt-0.5 text-xs text-mid-gray">
													{p.numero_pedido} · {fmtData(p.data_pedido)}
												</div>
											</td>
											<td className={`${TD} px-2 text-ink`}>
												{p.cliente_nome ?? <span className="text-ink/60">—</span>}
											</td>
											<td className={`${TD} px-2`}>
												<CanalCell
													pedidoId={p.pedido_id}
													canal={p.canal}
													onSave={(id, canal) => handlePatch(id, { canal })}
												/>
											</td>
											<td className={`${TD} px-2`}>
												<StatusDropdown
													pedidoId={p.pedido_id}
													status={p.status}
													onSelect={handleStatusSelect}
													loading={isAdvancing}
												/>
											</td>
											<td className={`${TD} px-2`}>
												<PrazoCell
													pedidoId={p.pedido_id}
													dataPrazo={p.data_prazo}
													atrasado={atrasado}
													onSave={(id, data) => handlePatch(id, { data_prazo: data })}
												/>
											</td>
											<td className={`${TD} px-2`}>
												<div className="flex flex-col gap-0.5">
													<FormaPagCell
														pedidoId={p.pedido_id}
														forma={p.forma_pagamento}
														onSave={(id, forma) => handlePatch(id, { forma_pagamento: forma })}
													/>
													<StatusPagCell
														pedidoId={p.pedido_id}
														statusPag={p.status_pagamento}
														onSave={(id, s) => handlePatch(id, { status_pagamento: s })}
													/>
												</div>
											</td>
											<td className={`${TD} ${ULTIMA} text-right tabular-nums`}>
												{p.receita == null ? (
													<span className="text-ink/60">—</span>
												) : (
													<div className="flex flex-col items-end gap-0.5">
														<span className="font-medium text-ink">{fmtBRL(p.receita)}</span>
														{p.lucro != null && (
															<span
																className={`text-xs font-medium ${
																	p.lucro < 0 ? "text-danger" : "text-ink/70"
																}`}
															>
																{p.lucro >= 0 ? `+${fmtBRL(p.lucro)}` : fmtBRL(p.lucro)}
															</span>
														)}
													</div>
												)}
											</td>
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>
				)}
			</Card>

			<PedidoModal open={novoOpen} onClose={() => setNovoOpen(false)} />
		</div>
	);
}
