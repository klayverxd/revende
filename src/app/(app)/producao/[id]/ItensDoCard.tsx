"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Calculator, Pencil, Plus, Trash2 } from "lucide-react";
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
import { fmtBRL, fmtBRLZero, fmtData, fmtPct, fmtQtd, parseNum } from "@/lib/format";
import { mensagemDeErro } from "@/lib/mensagem-erro";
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
	/* Qual dos dois botões está girando — os dois salvam, e um spinner em
	   ambos não diz para onde a pessoa vai quando acabar. */
	const [salvando, setSalvando] = useState<null | "salvar" | "calculadora">(null);
	/* O que falta para o item existir, dito embaixo do campo que falta. */
	const [falta, setFalta] = useState<string | null>(null);
	const campoDescricao = useRef<HTMLInputElement>(null);
	const router = useRouter();

	function abrirNovo() {
		setEditando(null);
		setR(VAZIO);
		setFalta(null);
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
		setFalta(null);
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
		setFalta(null);
		setR(prev => ({
			...prev,
			modeloId,
			preco: prev.preco || (m?.preco_sugerido != null ? String(m.preco_sugerido) : ""),
			custo: prev.custo || (m?.custo_producao != null ? String(m.custo_producao) : ""),
		}));
	}

	/**
	 * Salva o item e, quando pedido, segue para a calculadora com ele.
	 *
	 * A ida precisa passar por aqui, e não por um link solto: a calculadora
	 * volta o custo para um `item_id`, e o item só existe depois de salvo. O
	 * que a pessoa digitou no formulário — a descrição, a quantidade, o preço
	 * que ela já combinou — iria embora num link que abre outra página.
	 */
	async function salvar(destino?: "calculadora") {
		/*
		 * O servidor também recusa item sem descrição, mas a recusa dele não
		 * chega legível: em produção o Next troca a mensagem de qualquer erro
		 * de action por um texto genérico em inglês. Conferir aqui é o que faz
		 * a pessoa saber o que falta, e ainda poupa a ida ao servidor.
		 */
		if (r.tipo === "CORINGA" && !r.descricao.trim()) {
			setFalta("Escreva o que é o item, para saber o que imprimir.");
			campoDescricao.current?.focus();
			return;
		}
		if (r.tipo === "PRODUTO" && !r.modeloId) {
			setFalta("Escolha o produto.");
			return;
		}
		setSalvando(destino === "calculadora" ? "calculadora" : "salvar");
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
			let id = editando;
			if (editando) await atualizarItem(editando, payload);
			else id = await adicionarItem(payload);
			showToast(editando ? "Item salvo" : "Item adicionado", "success");
			setAberto(false);
			if (destino === "calculadora" && id) router.push(`/calculadora?item=${id}`);
		} catch (err) {
			showToast(mensagemDeErro(err, "Não foi possível salvar o item"), "error");
		} finally {
			setSalvando(null);
		}
	}

	async function excluir(itemId: string) {
		try {
			await removerItem(itemId, pedidoId);
			showToast("Item removido", "success");
		} catch (err) {
			showToast(mensagemDeErro(err, "Não foi possível remover o item"), "error");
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
							{/*
							  * No celular o nome fica numa linha só, e o resto desce.
							  *
							  * Com `flex-1` e os outros `shrink-0`, a quantidade, o total e
							  * os botões ficavam com a largura que pediam e o nome herdava o
							  * que sobrava — uns 90px a 448px, que é uma palavra por linha.
							  * `basis-full` empurra o resto para a linha de baixo, que é o
							  * que o `flex-wrap` estava ali para fazer.
							  */}
							<span className="min-w-0 basis-full sm:basis-auto sm:flex-1">
								<span className="font-medium text-ink">{i.descricao}</span>
								{i.observacao && (
									<span className="block text-xs text-mid-gray">{i.observacao}</span>
								)}
								<Rastro item={i} />
							</span>
							<span className="shrink-0 text-sm text-ink/75 tabular-nums sm:ml-0">
								{fmtQtd(i.quantidade)} ×{" "}
								{i.preco_venda_unit == null ? "—" : fmtBRL(i.preco_venda_unit)}
							</span>
							<span className="ml-auto shrink-0 text-right text-sm font-medium text-ink tabular-nums sm:ml-0 sm:w-24">
								{fmtBRL((i.preco_venda_unit ?? 0) * i.quantidade)}
							</span>
							<span className="flex shrink-0 gap-1">
								{/*
								  * Só no item livre. Num item do catálogo o custo vem do
								  * produto, e calcular aqui criaria um custo diferente do
								  * catálogo para a mesma peça, sem ninguém ver.
								  */}
								{i.tipo === "CORINGA" && (
									<Link
										href={`/calculadora?item=${i.item_id}`}
										aria-label={`Calcular o custo de ${i.descricao}`}
										title="Calcular o custo"
										className="grid size-8 place-items-center rounded-control text-mid-gray transition-colors hover:bg-canvas hover:text-ink"
									>
										<Calculator className="size-3.5" aria-hidden />
									</Link>
								)}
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
						{/*
						  * Só no item livre, pela mesma razão do ícone na linha: num
						  * item do catálogo o custo é o do produto, e calcular aqui
						  * criaria um custo só deste pedido para a mesma peça — a
						  * margem do catálogo passaria a mentir sem ninguém ver.
						  */}
						{r.tipo === "CORINGA" && (
							<Button
								variant="outline"
								loading={salvando === "calculadora"}
								disabled={salvando === "salvar"}
								onClick={() => salvar("calculadora")}
							>
								<Calculator aria-hidden />
								Calcular o custo
							</Button>
						)}
						<Button
							loading={salvando === "salvar"}
							disabled={salvando === "calculadora"}
							onClick={() => salvar()}
						>
							{editando ? "Salvar" : "Adicionar"}
						</Button>
					</>
				}
			>
				<div className="flex flex-col gap-4">
					<SegmentedControl
						label="O que é"
						value={r.tipo}
						onChange={tipo => {
								setFalta(null);
								setR(prev => ({ ...prev, tipo }));
							}}
						options={TIPOS}
					/>

					{r.tipo === "PRODUTO" ? (
						<Combobox
							label="Produto"
							placeholder="Escolha o produto"
							searchPlaceholder="Buscar por nome ou código"
							emptyText="Nenhum produto encontrado"
							value={r.modeloId}
							error={falta ?? undefined}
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
							ref={campoDescricao}
							error={falta ?? undefined}
							value={r.descricao}
							onChange={e => {
								setFalta(null);
								setR(prev => ({ ...prev, descricao: e.target.value }));
							}}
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
							hint={r.tipo === "PRODUTO" ? "Do catálogo" : "Ou calcule abaixo"}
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

/**
 * De onde veio o custo deste item.
 *
 * Um item livre guardava o custo como número digitado, e seis meses depois
 * ninguém sabia por que era R$1,73: qual impressora, quanto de filamento, se
 * a argola estava dentro. Com o cálculo atrelado, a resposta está a um
 * clique — e quando não está, a linha diz isso em voz alta, porque item sem
 * custo é lucro que o pedido não conta.
 *
 * As parcelas são as do LOTE que foi calculado, não as da peça. Dividir aqui
 * poria conta dentro de componente e, pior, mostraria centavos que não
 * fecham com o custo gravado por causa do arredondamento.
 */
function Rastro({ item }: { item: ItemCard }) {
	if (item.rastro) {
		const r = item.rastro;
		return (
			<details className="mt-1 text-xs text-mid-gray">
				<summary className="w-fit cursor-pointer rounded-control transition-colors hover:text-ink">
					Custo calculado em {fmtData(r.created_at)}
				</summary>
				<div className="mt-1.5 rounded-nested bg-canvas p-2.5">
					<p className="text-ink/70">
						Lote de {fmtQtd(r.quantidade ?? 0)} ·{" "}
						{fmtQtd(r.num_placas ?? 0)} placa(s) ·{" "}
						{fmtQtd(r.tempo_impressao_min ?? 0)} min
					</p>
					<dl className="mt-1.5 grid grid-cols-2 gap-x-4">
						<Parcela rotulo="Filamento" valor={r.custo_materias_primas} />
						<Parcela rotulo="Energia" valor={r.custo_energia} />
						<Parcela rotulo="Depreciação" valor={r.custo_depreciacao} />
						<Parcela rotulo="Falhas" valor={r.custo_falhas} />
						<Parcela rotulo="Componentes" valor={r.custo_insumos} />
						<Parcela rotulo="Extra do lote" valor={r.custo_extra} />
					</dl>
					<Link
						href={`/calculadora?item=${item.item_id}`}
						className="mt-2 inline-block font-medium text-accent hover:underline"
					>
						Calcular de novo
					</Link>
				</div>
			</details>
		);
	}

	if (item.tipo === "CORINGA" && item.custo_unit == null) {
		return (
			<Link
				href={`/calculadora?item=${item.item_id}`}
				className="mt-0.5 block w-fit text-xs text-mid-gray hover:text-ink hover:underline"
			>
				Sem custo — calcular
			</Link>
		);
	}

	return null;
}

function Parcela({ rotulo, valor }: { rotulo: string; valor: number | null }) {
	if (valor == null || valor <= 0) return null;
	return (
		<div className="flex items-baseline justify-between gap-2 py-0.5">
			<dt>{rotulo}</dt>
			<dd className="text-ink/80 tabular-nums">{fmtBRLZero(valor)}</dd>
		</div>
	);
}
