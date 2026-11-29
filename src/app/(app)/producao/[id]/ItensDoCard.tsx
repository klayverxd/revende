"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
	BotaoCancelar,
	Button,
	Card,
	Combobox,
	EmptyState,
	Input,
	Modal,
	SegmentedControl,
	Stat,
	useToast,
} from "@/components/ui";
import { fmtBRL, fmtPct, fmtQtd, parseNum } from "@/lib/format";
import type { FinanceiroPedido } from "@/modules/pedido/financeiro";
import type { ItemCard } from "@/lib/queries/card";
import { adicionarItem, atualizarItem, removerItem } from "../itemActions";

/**
 * Os itens do pedido, editados DENTRO do card.
 *
 * Até aqui, acrescentar um item era: esteira → card → página do pedido →
 * formulário completo num modal de 865 linhas, que apagava e reinseria a
 * lista inteira. Quatro superfícies para uma linha, e o caminho de volta
 * passava por uma rota que redirecionava para outra.
 *
 * Agora é um modal curto sobre o próprio card: o que é, quantos, por quanto.
 * O card é a unidade de trabalho da esteira — sair dele para mexer no que ele
 * mostra era o próprio problema.
 */

export interface ModeloOpcao {
	readonly modelo_id: string;
	readonly codigo: string;
	readonly nome: string;
	readonly custo_producao: number | null;
	readonly preco_sugerido: number | null;
}

interface Props {
	readonly pedidoId: string;
	readonly itens: readonly ItemCard[];
	readonly modelos: readonly ModeloOpcao[];
	readonly financeiro: FinanceiroPedido;
}

const TIPOS = [
	{ value: "PRODUTO" as const, label: "Do catálogo" },
	{ value: "CORINGA" as const, label: "Item livre" },
];

interface Rascunho {
	tipo: "PRODUTO" | "CORINGA";
	modeloId: string;
	descricao: string;
	quantidade: string;
	preco: string;
	custo: string;
	observacao: string;
}

const VAZIO: Rascunho = {
	tipo: "PRODUTO",
	modeloId: "",
	descricao: "",
	quantidade: "1",
	preco: "",
	custo: "",
	observacao: "",
};

export default function ItensDoCard({ pedidoId, itens, modelos, financeiro }: Props) {
	const { showToast } = useToast();
	const [aberto, setAberto] = useState(false);
	const [editando, setEditando] = useState<string | null>(null);
	const [r, setR] = useState<Rascunho>(VAZIO);
	const [salvando, setSalvando] = useState(false);

	function abrirNovo() {
		setEditando(null);
		setR(VAZIO);
		setAberto(true);
	}

	function abrirEdicao(i: ItemCard) {
		setEditando(i.item_id);
		setR({
			tipo: i.tipo,
			modeloId: i.modelo_id ?? "",
			descricao: i.tipo === "CORINGA" ? i.descricao : "",
			quantidade: String(i.quantidade),
			preco: i.preco_venda_unit == null ? "" : String(i.preco_venda_unit),
			custo: i.custo_unit == null ? "" : String(i.custo_unit),
			observacao: i.observacao ?? "",
		});
		setAberto(true);
	}

	/**
	 * Escolher o produto já traz preço e custo do catálogo.
	 *
	 * São os números que a calculadora gravou. Redigitá-los à mão é onde o
	 * lucro do pedido começa a divergir do lucro real, e ninguém percebe.
	 */
	function escolherModelo(modeloId: string) {
		const m = modelos.find(x => x.modelo_id === modeloId);
		setR(prev => ({
			...prev,
			modeloId,
			preco: prev.preco || (m?.preco_sugerido != null ? String(m.preco_sugerido) : ""),
			custo: prev.custo || (m?.custo_producao != null ? String(m.custo_producao) : ""),
		}));
	}

	async function salvar() {
		setSalvando(true);
		try {
			const payload = {
				pedidoId,
				tipo: r.tipo,
				modeloId: r.tipo === "PRODUTO" ? r.modeloId || null : null,
				descricaoCustom: r.tipo === "CORINGA" ? r.descricao.trim() : undefined,
				quantidade: Math.max(1, Math.round(parseNum(r.quantidade))),
				precoVendaUnit: r.preco.trim() ? parseNum(r.preco) : null,
				custoUnit: r.custo.trim() ? parseNum(r.custo) : null,
				observacao: r.observacao.trim() || undefined,
			};
			if (editando) await atualizarItem(editando, payload);
			else await adicionarItem(payload);
			showToast(editando ? "Item salvo" : "Item adicionado", "success");
			setAberto(false);
		} catch (err) {
			showToast(err instanceof Error ? err.message : "Não foi possível salvar", "error");
		} finally {
			setSalvando(false);
		}
	}

	async function excluir(itemId: string) {
		try {
			await removerItem(itemId, pedidoId);
			showToast("Item removido", "success");
		} catch (err) {
			showToast(err instanceof Error ? err.message : "Não foi possível remover", "error");
		}
	}

	return (
		<Card
			title="Itens do pedido"
			description="Sem itens não há valor, custo nem lucro."
			action={
				<Button variant="outline" size="sm" onClick={abrirNovo}>
					<Plus aria-hidden />
					Adicionar item
				</Button>
			}
		>
			{itens.length === 0 ? (
				<EmptyState
					titulo="Nenhum item ainda"
					descricao="Acrescente o que vai ser impresso: o preço e o custo vêm do catálogo."
					acao={
						<Button size="sm" onClick={abrirNovo}>
							<Plus aria-hidden />
							Adicionar item
						</Button>
					}
				/>
			) : (
				<ul className="flex flex-col">
					{itens.map(i => (
						<li
							key={i.item_id}
							className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-hairline py-2.5 last:border-0"
						>
							<span className="min-w-0 flex-1">
								<span className="font-medium text-ink">{i.descricao}</span>
								{i.observacao && (
									<span className="block text-xs text-mid-gray">{i.observacao}</span>
								)}
							</span>
							<span className="shrink-0 text-sm text-ink/75 tabular-nums">
								{fmtQtd(i.quantidade)} ×{" "}
								{i.preco_venda_unit == null ? "—" : fmtBRL(i.preco_venda_unit)}
							</span>
							<span className="w-24 shrink-0 text-right text-sm font-medium text-ink tabular-nums">
								{fmtBRL((i.preco_venda_unit ?? 0) * i.quantidade)}
							</span>
							<span className="flex shrink-0 gap-1">
								<button
									type="button"
									aria-label={`Editar ${i.descricao}`}
									onClick={() => abrirEdicao(i)}
									className="grid size-8 cursor-pointer place-items-center rounded-control text-mid-gray transition-colors hover:bg-canvas hover:text-ink"
								>
									<Pencil className="size-3.5" aria-hidden />
								</button>
								<button
									type="button"
									aria-label={`Remover ${i.descricao}`}
									onClick={() => excluir(i.item_id)}
									className="grid size-8 cursor-pointer place-items-center rounded-control text-mid-gray transition-colors hover:bg-canvas hover:text-warning"
								>
									<Trash2 className="size-3.5" aria-hidden />
								</button>
							</span>
						</li>
					))}
				</ul>
			)}

			{financeiro.receita > 0 && (
				<div className="mt-4 grid grid-cols-2 gap-4 border-t border-hairline pt-4 sm:grid-cols-4">
					<Stat rotulo="Receita" valor={fmtBRL(financeiro.receita)} />
					<Stat
						rotulo="Custo"
						valor={financeiro.temCustos ? fmtBRL(financeiro.custoTotal) : "—"}
					/>
					<Stat
						rotulo="Lucro"
						valor={
							financeiro.temCustos ? (
								<span className={financeiro.lucro < 0 ? "text-danger" : undefined}>
									{fmtBRL(financeiro.lucro)}
								</span>
							) : (
								"—"
							)
						}
					/>
					<Stat
						rotulo="Margem"
						valor={
							financeiro.temCustos
								? fmtPct(financeiro.margemPct, { fracao: false })
								: "—"
						}
					/>
				</div>
			)}

			<Modal
				open={aberto}
				onClose={() => setAberto(false)}
				title={editando ? "Editar item" : "Adicionar item"}
				footer={
					<>
						<BotaoCancelar onClick={() => setAberto(false)} />
						<Button loading={salvando} onClick={salvar}>
							{editando ? "Salvar" : "Adicionar"}
						</Button>
					</>
				}
			>
				<div className="flex flex-col gap-4">
					<SegmentedControl
						label="O que é"
						value={r.tipo}
						onChange={tipo => setR(prev => ({ ...prev, tipo }))}
						options={TIPOS}
					/>

					{r.tipo === "PRODUTO" ? (
						<Combobox
							label="Produto"
							placeholder="Escolha o produto"
							searchPlaceholder="Buscar por nome ou código"
							emptyText="Nenhum produto encontrado"
							value={r.modeloId}
							onChange={escolherModelo}
							options={modelos.map(m => ({
								value: m.modelo_id,
								label: m.nome,
								sublabel: m.codigo,
							}))}
						/>
					) : (
						<Input
							label="O que é"
							placeholder="Ex.: suporte sob medida, 12 cm"
							value={r.descricao}
							onChange={e => setR(prev => ({ ...prev, descricao: e.target.value }))}
						/>
					)}

					<div className="grid grid-cols-3 gap-3">
						<Input
							label="Qtd."
							type="number"
							value={r.quantidade}
							onChange={e => setR(prev => ({ ...prev, quantidade: e.target.value }))}
						/>
						<Input
							label="Preço"
							type="number"
							step="0.01"
							suffix="R$"
							value={r.preco}
							onChange={e => setR(prev => ({ ...prev, preco: e.target.value }))}
						/>
						<Input
							label="Custo"
							type="number"
							step="0.01"
							suffix="R$"
							hint="Do catálogo"
							value={r.custo}
							onChange={e => setR(prev => ({ ...prev, custo: e.target.value }))}
						/>
					</div>

					<Input
						label="Observação"
						placeholder="Cor, nome gravado, detalhe combinado"
						value={r.observacao}
						onChange={e => setR(prev => ({ ...prev, observacao: e.target.value }))}
					/>
				</div>
			</Modal>
		</Card>
	);
}
