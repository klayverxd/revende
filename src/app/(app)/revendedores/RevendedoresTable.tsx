"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Plus, TriangleAlert } from "lucide-react";
import {
	Badge,
	BulkActionBar,
	Button,
	Card,
	DataTable,
	Input,
	Modal,
	PageHeading,
	RowActionsMenu,
	useToast,
	type ColunaTabela,
} from "@/components/ui";
import { fmtBRL } from "@/lib/format";
import RevendedorModal, { type RevendedorParaEditar } from "./RevendedorModal";
import {
	deletarRevendedores,
	ativarRevendedores,
	desativarRevendedores,
} from "./actions";
import { mensagemDeErro } from "@/lib/mensagem-erro";

export interface RevendedorRow {
	revendedor_id: string;
	nome: string;
	modelo_acerto: "COMISSAO" | "VALOR_MINIMO";
	ativo: boolean;
	/**
	 * Os quatro números do livro. `null` quando a migration 029 ainda não
	 * rodou: a linha aparece com "—" em vez de mentir um zero.
	 */
	na_loja: number | null;
	total_enviado: number | null;
	total_vendido: number | null;
	giro: number | null;
	comissao_pendente: number;
	// para edição
	telefone?: string | null;
	email?: string | null;
	endereco?: string | null;
	comissao_fixa?: number | null;
	comissao_pct?: number | null;
	valor_minimo_padrao?: number | null;
}

/** Número do livro numa célula: "—" enquanto não há livro. */
function Numero({ valor }: { readonly valor: number | null }) {
	if (valor === null) return <span className="text-mid-gray">—</span>;
	return <span className="text-ink/75 tabular-nums">{valor}</span>;
}

function variantGiro(g: number) {
	if (g >= 70) return "success" as const;
	if (g >= 40) return "warning" as const;
	return "neutral" as const;
}

interface Props {
	readonly revendedores: RevendedorRow[];
}

const PAGE_SIZE = 20;

export default function RevendedoresTable({ revendedores }: Props) {
	const { showToast } = useToast();
	const [search, setSearch] = useState("");
	const [page, setPage] = useState(1);
	const [selected, setSelected] = useState<Set<string>>(new Set());
	const [modalOpen, setModalOpen] = useState(false);
	const [editando, setEditando] = useState<RevendedorParaEditar | null>(null);
	const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
	const [loading, setLoading] = useState(false);

	const filtered = useMemo(
		() =>
			revendedores.filter(r =>
				r.nome.toLowerCase().includes(search.toLowerCase())
			),
		[revendedores, search]
	);

	const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
	const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

	function toggleAll() {
		if (selected.size === paginated.length) setSelected(new Set());
		else setSelected(new Set(paginated.map(r => r.revendedor_id)));
	}

	function toggleOne(id: string) {
		setSelected(prev => {
			const next = new Set(prev);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});
	}

	function openEdit(r: RevendedorRow) {
		setEditando({
			revendedor_id: r.revendedor_id,
			nome: r.nome,
			telefone: r.telefone,
			email: r.email,
			endereco: r.endereco,
			modelo_acerto: r.modelo_acerto,
			comissao_fixa: r.comissao_fixa,
			comissao_pct: r.comissao_pct,
			valor_minimo_padrao: r.valor_minimo_padrao,
		});
		setModalOpen(true);
	}

	async function handleDelete() {
		setLoading(true);
		try {
			await deletarRevendedores(Array.from(selected));
			showToast(`${selected.size} revendedor(es) removido(s)`, "success");
			setSelected(new Set());
			setConfirmDeleteOpen(false);
		} catch (err) {
			showToast(
				mensagemDeErro(err, "Erro ao deletar"),
				"error"
			);
		} finally {
			setLoading(false);
		}
	}

	async function handleActivate() {
		setLoading(true);
		try {
			await ativarRevendedores(Array.from(selected));
			showToast(`${selected.size} revendedor(es) ativado(s)`, "success");
			setSelected(new Set());
		} catch {
			showToast("Erro ao ativar", "error");
		} finally {
			setLoading(false);
		}
	}

	async function handleDeactivate() {
		setLoading(true);
		try {
			await desativarRevendedores(Array.from(selected));
			showToast(`${selected.size} revendedor(es) desativado(s)`, "success");
			setSelected(new Set());
		} catch {
			showToast("Erro ao desativar", "error");
		} finally {
			setLoading(false);
		}
	}

	async function alternarAtivo(r: RevendedorRow) {
		setLoading(true);
		try {
			if (r.ativo) await desativarRevendedores([r.revendedor_id]);
			else await ativarRevendedores([r.revendedor_id]);
			showToast(
				r.ativo ? "Revendedor desativado" : "Revendedor ativado",
				"success"
			);
		} catch {
			showToast("Erro ao alterar status", "error");
		} finally {
			setLoading(false);
		}
	}

	const colunas: ColunaTabela<RevendedorRow>[] = [
		{
			id: "selecao",
			larguraClasse: "w-10",
			cabecalho: (
				<input
					type="checkbox"
					aria-label="Selecionar todos os revendedores da página"
					checked={paginated.length > 0 && selected.size === paginated.length}
					onChange={toggleAll}
					className="size-4 rounded-sm border-hairline accent-primary"
				/>
			),
			celula: r => (
				<input
					type="checkbox"
					aria-label={`Selecionar ${r.nome}`}
					checked={selected.has(r.revendedor_id)}
					onChange={() => toggleOne(r.revendedor_id)}
					className="size-4 rounded-sm border-hairline accent-primary"
				/>
			),
		},
		{
			id: "nome",
			cabecalho: "Nome",
			ordenarPor: r => r.nome,
			celula: r => (
				<Link
					href={`/revendedores/${r.revendedor_id}`}
					className="font-medium text-ink hover:text-accent hover:underline"
				>
					{r.nome}
				</Link>
			),
		},
		{
			id: "acerto",
			cabecalho: "Acerto",
			soDesktop: true,
			ordenarPor: r => r.modelo_acerto,
			celula: r => (
				<Badge variant={r.modelo_acerto === "VALOR_MINIMO" ? "success" : "neutral"}>
					{r.modelo_acerto === "VALOR_MINIMO" ? "Valor por produto" : "Comissão"}
				</Badge>
			),
		},
		{
			id: "na-loja",
			cabecalho: "Na loja",
			alinhamento: "direita",
			ordenarPor: r => r.na_loja ?? -1,
			celula: r => <Numero valor={r.na_loja} />,
		},
		{
			id: "enviado",
			cabecalho: "Entregue",
			alinhamento: "direita",
			soDesktop: true,
			ordenarPor: r => r.total_enviado ?? -1,
			celula: r => <Numero valor={r.total_enviado} />,
		},
		{
			id: "vendido",
			cabecalho: "Vendido",
			alinhamento: "direita",
			soDesktop: true,
			ordenarPor: r => r.total_vendido ?? -1,
			celula: r => <Numero valor={r.total_vendido} />,
		},
		{
			id: "giro",
			cabecalho: "Giro",
			alinhamento: "direita",
			ordenarPor: r => r.giro ?? -1,
			celula: r =>
				r.giro === null ? (
					<span className="text-mid-gray">—</span>
				) : (
					<Badge variant={variantGiro(r.giro)}>{r.giro}%</Badge>
				),
		},
		{
			id: "pendente",
			cabecalho: "Pendente",
			alinhamento: "direita",
			ordenarPor: r => r.comissao_pendente,
			celula: r =>
				r.comissao_pendente > 0 ? (
					<span className="font-medium text-ink">{fmtBRL(r.comissao_pendente)}</span>
				) : (
					<span className="text-mid-gray">—</span>
				),
		},
		{
			id: "status",
			cabecalho: "Status",
			soDesktop: true,
			ordenarPor: r => (r.ativo ? 1 : 0),
			celula: r => (
				<Badge variant={r.ativo ? "success" : "neutral"}>
					{r.ativo ? "Ativo" : "Inativo"}
				</Badge>
			),
		},
		{
			id: "acoes",
			cabecalho: <span className="sr-only">Ações</span>,
			alinhamento: "direita",
			larguraClasse: "w-12",
			celula: r => (
				<RowActionsMenu
					label={r.nome}
					actions={[
						{ label: "Editar", onClick: () => openEdit(r) },
						{ label: "Ver perfil", href: `/revendedores/${r.revendedor_id}` },
						{ label: "Ver preços", href: `/revendedores/${r.revendedor_id}/precos` },
						{
							label: r.ativo ? "Desativar" : "Ativar",
							variant: r.ativo ? "danger" : "default",
							onClick: () => void alternarAtivo(r),
						},
					]}
				/>
			),
		},
	];

	return (
		<div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
			<PageHeading
				titulo="Revendedores"
				descricao="Lojas parceiras, giro de consignação e valores a receber."
				acao={
					<Button
						onClick={() => {
							setEditando(null);
							setModalOpen(true);
						}}
					>
						<Plus aria-hidden />
						Novo revendedor
					</Button>
				}
			/>

			<Input
				type="search"
				aria-label="Buscar revendedor"
				placeholder="Buscar revendedor..."
				value={search}
				onChange={e => {
					setSearch(e.target.value);
					setPage(1);
				}}
				className="w-full sm:max-w-sm"
			/>

			<BulkActionBar
				selectedCount={selected.size}
				onDelete={() => setConfirmDeleteOpen(true)}
				onActivate={handleActivate}
				onDeactivate={handleDeactivate}
				onClear={() => setSelected(new Set())}
			/>

			<Card>
				<DataTable
					titulo="Revendedores cadastrados"
					colunas={colunas}
					linhas={paginated}
					chave={r => r.revendedor_id}
					linhaSelecionada={r => selected.has(r.revendedor_id)}
					vazio="Nenhum revendedor encontrado. Cadastre a primeira loja parceira."
				/>
			</Card>

			{totalPages > 1 && (
				<div className="flex flex-wrap items-center justify-between gap-3 text-sm text-ink/70">
					<span>
						{filtered.length} revendedor(es) · página {page} de {totalPages}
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

			{/* Modal criar/editar */}
			<RevendedorModal
				open={modalOpen}
				onClose={() => setModalOpen(false)}
				revendedor={editando}
			/>

			{/* Modal confirmação de exclusão */}
			<Modal
				open={confirmDeleteOpen}
				onClose={() => setConfirmDeleteOpen(false)}
				title="Confirmar exclusão"
				footer={
					<>
						<Button variant="outline" onClick={() => setConfirmDeleteOpen(false)}>
							Cancelar
						</Button>
						<Button variant="danger" onClick={handleDelete} loading={loading}>
							Deletar {selected.size} revendedor(es)
						</Button>
					</>
				}
			>
				<p className="text-sm text-ink/75">
					Você está prestes a remover{" "}
					<strong className="text-ink">{selected.size} revendedor(es)</strong>.
				</p>
				<p className="mt-3 flex items-start gap-2 rounded-nested bg-canvas px-3 py-2 text-sm text-ink/75">
					<TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
					<span>
						Revendedores com envios em aberto <strong className="text-ink">não podem</strong> ser
						removidos. Revendedores com histórico serão apenas desativados.
					</span>
				</p>
			</Modal>
		</div>
	);
}
