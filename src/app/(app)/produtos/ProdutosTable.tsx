"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import {
	Badge,
	BulkActionBar,
	Button,
	Card,
	Chip,
	EmptyState,
	Input,
	Modal,
	RowActionsMenu,
	useToast,
} from "@/components/ui";
import { fmtBRL, fmtQtd, parseNum } from "@/lib/format";
import { type Falta } from "@/modules/vitrine/completude";
import ProdutoModal, {
	type MarkupsDoProduto,
	type ProdutoParaEditar,
} from "./ProdutoModal";
import {
	deletarProdutos,
	ativarProdutos,
	desativarProdutos,
	atualizarCustoEPreco,
	atualizarPrecoAtacado,
} from "./actions";

/**
 * Lê o preço digitado na célula. Texto sem dígito nenhum vira `null`, que é
 * como a célula apaga o valor.
 *
 * O parsing é o `parseNum` de `@/lib/format`: a versão anterior trocava toda
 * vírgula por ponto antes de limpar, então "1.234,56" chegava como 1,23456.
 */
function parseMonetary(raw: string): number | null {
	if (!/\d/.test(raw)) return null;
	return Math.abs(parseNum(raw));
}

const CHECKBOX = "size-4 cursor-pointer rounded-sm accent-primary";

/** A cor da falta e a da sua gravidade. A mesma regra da tela do site. */
const TOM_FALTA: Record<Falta["gravidade"], string> = {
	IMPEDE: "text-danger-ink",
	PREJUDICA: "text-warning-ink",
	INTERNO: "text-mid-gray",
};

interface InlinePriceProps {
	readonly value: number | null;
	readonly onSave: (v: number | null) => Promise<void>;
}

function InlinePrice({ value, onSave }: InlinePriceProps) {
	const [editing, setEditing] = useState(false);
	const [draft, setDraft] = useState("");
	const [saving, setSaving] = useState(false);

	function startEdit() {
		setDraft(value == null ? "" : value.toFixed(2).replaceAll(".", ","));
		setEditing(true);
	}

	async function commit() {
		const parsed = draft.trim() === "" ? null : parseMonetary(draft);
		setSaving(true);
		try {
			await onSave(parsed);
		} finally {
			setSaving(false);
			setEditing(false);
		}
	}

	function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
		if (e.key === "Enter") commit();
		if (e.key === "Escape") setEditing(false);
	}

	if (editing) {
		return (
			<input
				autoFocus
				type="text"
				value={draft}
				onChange={e => setDraft(e.target.value)}
				onBlur={commit}
				onKeyDown={onKeyDown}
				disabled={saving}
				aria-label="Valor em reais"
				className="h-8 w-24 rounded-nested border border-primary bg-paper px-2 text-right text-sm text-ink tabular-nums outline-none focus:ring-[3px] focus:ring-primary-ring disabled:opacity-50"
			/>
		);
	}

	return (
		<button
			type="button"
			onClick={startEdit}
			className="w-full cursor-text rounded-nested px-2 py-1 text-right text-ink tabular-nums transition-colors duration-150 outline-none hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
			title="Clique para editar"
		>
			{value == null ? <span className="text-xs text-ink/60">—</span> : fmtBRL(value)}
		</button>
	);
}

interface InlineAtacadoProps {
	readonly preco: number | null;
	readonly qtd: number | null;
	readonly onSave: (preco: number | null, qtd: number | null) => Promise<void>;
}

function InlineAtacado({ preco, qtd, onSave }: InlineAtacadoProps) {
	const [editing, setEditing] = useState(false);
	const [draftPreco, setDraftPreco] = useState("");
	const [draftQtd, setDraftQtd] = useState("");
	const [saving, setSaving] = useState(false);

	function startEdit() {
		setDraftPreco(preco == null ? "" : preco.toFixed(2).replace(".", ","));
		setDraftQtd(qtd == null ? "" : String(qtd));
		setEditing(true);
	}

	async function commit() {
		const p = draftPreco.trim() === "" ? null : parseMonetary(draftPreco);
		const q = draftQtd.trim() === "" ? null : Number.parseInt(draftQtd, 10);
		setSaving(true);
		try {
			await onSave(p, q);
		} finally {
			setSaving(false);
			setEditing(false);
		}
	}

	function onKeyDown(e: React.KeyboardEvent) {
		if (e.key === "Enter") commit();
		if (e.key === "Escape") setEditing(false);
	}

	if (editing) {
		return (
			<div className="flex items-center justify-end gap-1">
				<input
					autoFocus
					type="text"
					value={draftPreco}
					onChange={e => setDraftPreco(e.target.value)}
					onKeyDown={onKeyDown}
					disabled={saving}
					placeholder="0,00"
					aria-label="Preço de atacado em reais"
					className="h-8 w-20 rounded-nested border border-primary bg-paper px-2 text-right text-sm text-ink tabular-nums outline-none focus:ring-[3px] focus:ring-primary-ring disabled:opacity-50"
				/>
				<span className="text-xs text-ink/60 select-none">≥</span>
				<input
					type="number"
					value={draftQtd}
					onChange={e => setDraftQtd(e.target.value)}
					onKeyDown={onKeyDown}
					onBlur={commit}
					disabled={saving}
					placeholder="10"
					min={2}
					aria-label="Quantidade mínima do atacado"
					className="h-8 w-14 rounded-nested border border-primary bg-paper px-2 text-center text-sm text-ink tabular-nums outline-none focus:ring-[3px] focus:ring-primary-ring disabled:opacity-50"
				/>
			</div>
		);
	}

	if (preco == null) {
		return (
			<button
				type="button"
				onClick={startEdit}
				className="inline-flex w-full cursor-pointer items-center justify-end gap-1 rounded-nested px-2 py-1 text-xs text-ink/60 transition-colors duration-150 outline-none hover:bg-primary-soft hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
				title="Clique para adicionar preço atacado"
			>
				<Plus aria-hidden className="size-3.5" />
				atacado
			</button>
		);
	}

	return (
		<button
			type="button"
			onClick={startEdit}
			className="w-full cursor-text rounded-nested px-2 py-1 text-right transition-colors duration-150 outline-none hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
			title="Clique para editar"
		>
			<span className="block text-sm text-ink tabular-nums">{fmtBRL(preco)}</span>
			{qtd != null && (
				<span className="block text-[11px] text-ink/60 tabular-nums">≥{fmtQtd(qtd)} un.</span>
			)}
		</button>
	);
}

export interface ProdutoRow {
	modelo_id: string;
	codigo: string;
	nome: string;
	custo_producao: number | null;
	estoque_minimo: number;
	ativo: boolean;
	// preços resolvidos pelo servidor
	preco_1un: number | null;
	preco_atacado: number | null;
	qtd_atacado: number | null;
	estoque_disponivel: number;
	/**
	 * O que falta neste produto, por `@/modules/vitrine/completude`.
	 *
	 * Vem vazio quando a migration 025 nao esta aplicada: a leitura dos campos
	 * do site falha de proposito em silencio, para o catalogo continuar de pe.
	 */
	faltas: Falta[];
}

type StatusEstoque = "OK" | "ATENÇÃO" | "REPOR" | "SEM ESTOQUE";

function calcularStatus(disponivel: number, minimo: number): StatusEstoque {
	if (disponivel <= 0) return "SEM ESTOQUE";
	if (minimo > 0 && disponivel < minimo) return "REPOR";
	if (minimo > 0 && disponivel <= minimo * 1.5) return "ATENÇÃO";
	return "OK";
}

function statusVariant(s: StatusEstoque) {
	if (s === "OK") return "success" as const;
	if (s === "ATENÇÃO") return "warning" as const;
	return "danger" as const;
}

const PAGE_SIZE = 20;

interface ProdutosTableProps {
	readonly produtos: ProdutoRow[];
	/** Os markups da configuração, com que o produto novo nasce precificado. */
	readonly markups?: MarkupsDoProduto;
}

export default function ProdutosTable({ produtos, markups }: ProdutosTableProps) {
	const { showToast } = useToast();
	const [search, setSearch] = useState("");
	const [soIncompletos, setSoIncompletos] = useState(false);
	const [page, setPage] = useState(1);
	const [selected, setSelected] = useState<Set<string>>(new Set());
	const [modalOpen, setModalOpen] = useState(false);
	const [editando, setEditando] = useState<ProdutoParaEditar | null>(null);
	const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
	const [loading, setLoading] = useState(false);

	function makeSaveFn(p: ProdutoRow, campo: "custo" | "preco") {
		return async (valor: number | null) => {
			try {
				await atualizarCustoEPreco(
					p.modelo_id,
					campo === "custo" ? valor : p.custo_producao,
					campo === "preco" ? valor : p.preco_1un
				);
			} catch {
				showToast("Erro ao salvar", "error");
			}
		};
	}

	function makeSaveAtacadoFn(p: ProdutoRow) {
		return async (preco: number | null, qtd: number | null) => {
			try {
				await atualizarPrecoAtacado(p.modelo_id, preco, qtd);
			} catch {
				showToast("Erro ao salvar preço atacado", "error");
			}
		};
	}

	const incompletos = useMemo(
		() => produtos.filter(p => p.faltas.length > 0).length,
		[produtos]
	);

	const filtered = useMemo(
		() =>
			produtos.filter(p => {
				if (soIncompletos && p.faltas.length === 0) return false;
				return (
					p.nome.toLowerCase().includes(search.toLowerCase()) ||
					p.codigo.toLowerCase().includes(search.toLowerCase())
				);
			}),
		[produtos, search, soIncompletos]
	);

	const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
	const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

	function toggleAll() {
		if (selected.size === paginated.length) {
			setSelected(new Set());
		} else {
			setSelected(new Set(paginated.map(p => p.modelo_id)));
		}
	}

	function toggleOne(id: string) {
		setSelected(prev => {
			const next = new Set(prev);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});
	}

	function openCreate() {
		setEditando(null);
		setModalOpen(true);
	}

	function openEdit(p: ProdutoRow) {
		setEditando({
			modelo_id: p.modelo_id,
			nome: p.nome,
			codigo: p.codigo,
			custo_producao: p.custo_producao,
			estoque_minimo: p.estoque_minimo,
			preco_unitario: p.preco_1un,
			preco_atacado: p.preco_atacado,
			qtd_minima_atacado: p.qtd_atacado,
		});
		setModalOpen(true);
	}

	async function handleDelete() {
		setLoading(true);
		try {
			await deletarProdutos(Array.from(selected));
			showToast(`${selected.size} produto(s) removido(s)`, "success");
			setSelected(new Set());
			setConfirmDeleteOpen(false);
		} catch {
			showToast("Erro ao deletar produtos", "error");
		} finally {
			setLoading(false);
		}
	}

	async function handleActivate() {
		setLoading(true);
		try {
			await ativarProdutos(Array.from(selected));
			showToast(`${selected.size} produto(s) ativado(s)`, "success");
			setSelected(new Set());
		} catch {
			showToast("Erro ao ativar produtos", "error");
		} finally {
			setLoading(false);
		}
	}

	async function handleDeactivate() {
		setLoading(true);
		try {
			await desativarProdutos(Array.from(selected));
			showToast(`${selected.size} produto(s) desativado(s)`, "success");
			setSelected(new Set());
		} catch {
			showToast("Erro ao desativar produtos", "error");
		} finally {
			setLoading(false);
		}
	}

	return (
		<div className="flex flex-col gap-4">
			{/* Busca e ação principal */}
			<div className="flex flex-wrap items-center gap-3">
				<Input
					type="search"
					aria-label="Buscar produto"
					placeholder="Buscar por nome ou código"
					value={search}
					onChange={e => {
						setSearch(e.target.value);
						setPage(1);
					}}
					className="min-w-0 flex-1 sm:max-w-sm"
				/>
				{/*
				 * Só aparece quando há o que completar, e some sozinho quando a
				 * fila zera: filtro ligado em "(0)" é um beco sem saída.
				 */}
				{incompletos > 0 && (
					<Chip
						tom="atencao"
						ativo={soIncompletos}
						aoClicar={() => {
							setSoIncompletos(!soIncompletos);
							setPage(1);
						}}
					>
						A completar ({incompletos})
					</Chip>
				)}
				<Button onClick={openCreate}>
					<Plus aria-hidden />
					Novo produto
				</Button>
			</div>

			{/* Bulk action bar */}
			<BulkActionBar
				selectedCount={selected.size}
				onDelete={() => setConfirmDeleteOpen(true)}
				onActivate={handleActivate}
				onDeactivate={handleDeactivate}
				onClear={() => setSelected(new Set())}
			/>

			{/* A edição de preço é na própria célula, por isso não é um DataTable */}
			{paginated.length === 0 ? (
				<EmptyState
					titulo={search ? "Nenhum produto com essa busca" : "Nenhum produto no catálogo"}
					descricao={
						search
							? "Tente outro nome ou outro código."
							: "Cadastre o primeiro produto para começar a calcular preço e acompanhar estoque."
					}
					acao={
						search ? undefined : (
							<Button onClick={openCreate}>
								<Plus aria-hidden />
								Novo produto
							</Button>
						)
					}
				/>
			) : (
				<Card>
					<div className="-mx-4 overflow-x-auto overscroll-x-contain sm:-mx-5">
						<table className="w-full text-sm">
							<caption className="sr-only">
								Produtos do catálogo, com custo, preço e estoque
							</caption>
							<thead>
								<tr className="border-b border-hairline text-xs text-mid-gray">
									<th scope="col" className="w-10 py-2 pr-2 pl-4 text-left sm:pl-5">
										<input
											type="checkbox"
											checked={selected.size === paginated.length}
											onChange={toggleAll}
											aria-label="Selecionar todos os produtos da página"
											className={CHECKBOX}
										/>
									</th>
									<th scope="col" className="hidden px-2 py-2 text-left font-medium sm:table-cell">
										Código
									</th>
									<th scope="col" className="px-2 py-2 text-left font-medium">
										Nome
									</th>
									<th scope="col" className="px-2 py-2 text-right font-medium">
										Custo
									</th>
									<th scope="col" className="px-2 py-2 text-right font-medium">
										Varejo
									</th>
									<th scope="col" className="hidden px-2 py-2 text-right font-medium sm:table-cell">
										Atacado
									</th>
									<th scope="col" className="px-2 py-2 text-right font-medium">
										Estoque
									</th>
									<th scope="col" className="hidden px-2 py-2 text-left font-medium sm:table-cell">
										Status
									</th>
									<th scope="col" className="w-12 py-2 pr-4 pl-2 text-right font-medium sm:pr-5">
										<span className="sr-only">Ações</span>
									</th>
								</tr>
							</thead>
							<tbody>
								{paginated.map(p => {
									const status = calcularStatus(p.estoque_disponivel, p.estoque_minimo);
									const marcada = selected.has(p.modelo_id);
									return (
										<tr
											key={p.modelo_id}
											className={`border-b border-hairline transition-colors duration-150 last:border-0 ${
												marcada ? "bg-primary-soft" : "hover:bg-surface-alt"
											}`}
										>
											<td className="py-2 pr-2 pl-4 align-middle sm:pl-5">
												<input
													type="checkbox"
													checked={marcada}
													onChange={() => toggleOne(p.modelo_id)}
													aria-label={`Selecionar ${p.nome}`}
													className={CHECKBOX}
												/>
											</td>
											<td className="hidden px-2 py-2 align-middle font-mono text-xs text-mid-gray sm:table-cell">
												{p.codigo}
											</td>
											<td className="px-2 py-2 align-middle font-medium text-ink">
												<Link
													href={`/produtos/${p.modelo_id}`}
													className="rounded-sm uppercase outline-none transition-colors duration-150 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
												>
													{p.nome}
												</Link>
												<span className="block font-mono text-xs text-mid-gray sm:hidden">
													{p.codigo}
												</span>
												{p.faltas.length > 0 && (
													<span className="mt-0.5 block text-xs font-normal normal-case">
														{p.faltas.map((f, i) => (
															<span
																key={f.campo}
																title={f.porque}
																className={TOM_FALTA[f.gravidade]}
															>
																{f.rotulo}
																{i < p.faltas.length - 1 && (
																	<span className="text-hairline" aria-hidden="true">
																		{" · "}
																	</span>
																)}
															</span>
														))}
													</span>
												)}
											</td>
											<td className="px-2 py-2 text-right align-middle">
												<InlinePrice value={p.custo_producao} onSave={makeSaveFn(p, "custo")} />
											</td>
											<td className="px-2 py-2 text-right align-middle">
												<InlinePrice value={p.preco_1un} onSave={makeSaveFn(p, "preco")} />
												<span className="block px-2 text-right text-[11px] text-ink/60">
													≥1 un.
												</span>
											</td>
											<td className="hidden px-2 py-2 text-right align-middle sm:table-cell">
												<InlineAtacado
													preco={p.preco_atacado}
													qtd={p.qtd_atacado}
													onSave={makeSaveAtacadoFn(p)}
												/>
											</td>
											<td className="px-2 py-2 text-right align-middle text-ink tabular-nums">
												{fmtQtd(p.estoque_disponivel)}
											</td>
											<td className="hidden px-2 py-2 align-middle sm:table-cell">
												<Badge variant={statusVariant(status)}>{status}</Badge>
											</td>
											<td className="py-2 pr-4 pl-2 text-right align-middle sm:pr-5">
												<RowActionsMenu
													label={p.nome}
													actions={[
														{ label: "Editar", onClick: () => openEdit(p) },
														{
															label: "Ver preços",
															href: `/produtos/${p.modelo_id}/precos`,
														},
														{
															label: p.ativo ? "Desativar" : "Ativar",
															variant: p.ativo ? "danger" : "default",
															onClick: async () => {
																setLoading(true);
																try {
																	if (p.ativo) await desativarProdutos([p.modelo_id]);
																	else await ativarProdutos([p.modelo_id]);
																	showToast(
																		p.ativo ? "Produto desativado" : "Produto ativado",
																		"success"
																	);
																} catch {
																	showToast("Erro ao alterar status", "error");
																} finally {
																	setLoading(false);
																}
															},
														},
													]}
												/>
											</td>
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>
				</Card>
			)}

			{/* Paginação */}
			{totalPages > 1 && (
				<div className="flex flex-wrap items-center justify-between gap-3 text-sm text-ink/70">
					<span>
						{fmtQtd(filtered.length)} produtos · página {page} de {totalPages}
					</span>
					<div className="flex gap-2">
						<Button
							variant="outline"
							size="sm"
							disabled={page <= 1}
							onClick={() => setPage(p => p - 1)}
						>
							Anterior
						</Button>
						<Button
							variant="outline"
							size="sm"
							disabled={page >= totalPages}
							onClick={() => setPage(p => p + 1)}
						>
							Próxima
						</Button>
					</div>
				</div>
			)}

			{/* Create/Edit Modal */}
			<ProdutoModal
				open={modalOpen}
				onClose={() => setModalOpen(false)}
				produto={editando}
				markups={markups}
			/>

			{/* Confirm Delete Modal */}
			<Modal
				open={confirmDeleteOpen}
				onClose={() => setConfirmDeleteOpen(false)}
				title="Confirmar exclusão"
				footer={
					<>
						<Button variant="outline" onClick={() => setConfirmDeleteOpen(false)}>
							Cancelar
						</Button>
						<Button variant="danger" loading={loading} onClick={handleDelete}>
							Deletar {selected.size} produto(s)
						</Button>
					</>
				}
			>
				<p className="text-sm text-mid-gray">
					Remover <strong className="font-medium text-ink">{selected.size} produto(s)</strong>? Dá
					para voltar atrás reativando os produtos depois.
				</p>
			</Modal>
		</div>
	);
}
