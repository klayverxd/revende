"use client";

import { useState } from "react";
import {
	Badge,
	Button,
	Card,
	DataTable,
	Input,
	Modal,
	useToast,
	type ColunaTabela,
} from "@/components/ui";
import { fmtBRL } from "@/lib/format";
import { definirPrecoEmMassa } from "../../actions";

export interface ProdutoPrecoRow {
	modelo_id: string;
	codigo: string;
	nome: string;
	// preço efetivo para este revendedor
	preco_efetivo: number | null;
	valor_minimo_efetivo: number | null;
	origem: "PERSONALIZADO" | "PADRÃO";
}

interface Props {
	readonly revendedorId: string;
	readonly modeloAcerto: "COMISSAO" | "VALOR_MINIMO";
	readonly produtos: ProdutoPrecoRow[];
}

export default function PrecosPorRevendedorView({
	revendedorId,
	modeloAcerto,
	produtos,
}: Props) {
	const { showToast } = useToast();
	const [selected, setSelected] = useState<Set<string>>(new Set());
	const [bulkModalOpen, setBulkModalOpen] = useState(false);
	const [bulkValue, setBulkValue] = useState("");
	const [saving, setSaving] = useState(false);

	function toggleOne(id: string) {
		setSelected(prev => {
			const next = new Set(prev);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});
	}

	function toggleAll() {
		if (selected.size === produtos.length) setSelected(new Set());
		else setSelected(new Set(produtos.map(p => p.modelo_id)));
	}

	async function handleBulkSave() {
		const val = parseFloat(bulkValue.replace(",", "."));
		if (isNaN(val) || val <= 0) {
			showToast("Valor inválido", "error");
			return;
		}
		setSaving(true);
		try {
			await definirPrecoEmMassa(
				revendedorId,
				Array.from(selected),
				val,
				modeloAcerto === "VALOR_MINIMO" ? "valor_minimo" : "preco"
			);
			showToast(`${selected.size} produto(s) atualizado(s)`, "success");
			setSelected(new Set());
			setBulkModalOpen(false);
			setBulkValue("");
		} catch {
			showToast("Erro ao definir preços", "error");
		} finally {
			setSaving(false);
		}
	}

	const campoLabel =
		modeloAcerto === "VALOR_MINIMO" ? "Valor por produto (R$)" : "Preço (R$)";
	const colLabel =
		modeloAcerto === "VALOR_MINIMO" ? "Valor por produto" : "Preço";

	const colunas: ColunaTabela<ProdutoPrecoRow>[] = [
		{
			id: "selecao",
			larguraClasse: "w-10",
			cabecalho: (
				<input
					type="checkbox"
					aria-label="Selecionar todos os produtos"
					checked={produtos.length > 0 && selected.size === produtos.length}
					onChange={toggleAll}
					className="size-4 rounded-sm border-hairline accent-primary"
				/>
			),
			celula: p => (
				<input
					type="checkbox"
					aria-label={`Selecionar ${p.nome}`}
					checked={selected.has(p.modelo_id)}
					onChange={() => toggleOne(p.modelo_id)}
					className="size-4 rounded-sm border-hairline accent-primary"
				/>
			),
		},
		{
			id: "codigo",
			cabecalho: "Código",
			soDesktop: true,
			larguraClasse: "w-24",
			ordenarPor: p => p.codigo,
			celula: p => <span className="font-mono text-xs text-mid-gray">{p.codigo}</span>,
		},
		{
			id: "nome",
			cabecalho: "Produto",
			ordenarPor: p => p.nome,
			celula: p => <span className="text-ink">{p.nome}</span>,
		},
		{
			id: "valor",
			cabecalho: colLabel,
			alinhamento: "direita",
			ordenarPor: p =>
				modeloAcerto === "VALOR_MINIMO" ? p.valor_minimo_efetivo : p.preco_efetivo,
			celula: p => (
				<span className="text-ink/75">
					{fmtBRL(
						modeloAcerto === "VALOR_MINIMO" ? p.valor_minimo_efetivo : p.preco_efetivo
					)}
				</span>
			),
		},
		{
			id: "origem",
			cabecalho: "Origem",
			alinhamento: "direita",
			ordenarPor: p => p.origem,
			celula: p => (
				<Badge variant={p.origem === "PERSONALIZADO" ? "info" : "neutral"}>
					{p.origem}
				</Badge>
			),
		},
	];

	return (
		<div className="flex flex-col gap-4">
			<Card
				title="Preços para este revendedor"
				description="Sem preço personalizado, vale o preço padrão do produto."
				action={
					selected.size > 0 ? (
						<Button size="sm" onClick={() => setBulkModalOpen(true)}>
							Definir para {selected.size} produto(s)
						</Button>
					) : undefined
				}
			>
				<DataTable
					titulo="Preços por produto para este revendedor"
					colunas={colunas}
					linhas={produtos}
					chave={p => p.modelo_id}
					linhaSelecionada={p => selected.has(p.modelo_id)}
					vazio="Nenhum produto cadastrado. Cadastre um produto para definir preços."
				/>
			</Card>

			<Modal
				open={bulkModalOpen}
				onClose={() => {
					setBulkModalOpen(false);
					setBulkValue("");
				}}
				title={`Definir ${campoLabel.toLowerCase()} em massa`}
				footer={
					<>
						<Button
							variant="outline"
							onClick={() => {
								setBulkModalOpen(false);
								setBulkValue("");
							}}
						>
							Cancelar
						</Button>
						<Button onClick={handleBulkSave} loading={saving}>
							Aplicar para {selected.size} produto(s)
						</Button>
					</>
				}
			>
				<p className="mb-3 text-sm text-ink/75">
					O valor será aplicado como faixa unitária (qtd mínima = 1) para os{" "}
					<strong className="text-ink">{selected.size} produto(s)</strong> selecionados.
				</p>
				<Input
					label={campoLabel}
					type="number"
					step="0.01"
					min={0}
					placeholder="0,00"
					value={bulkValue}
					onChange={e => setBulkValue(e.target.value)}
				/>
			</Modal>
		</div>
	);
}
