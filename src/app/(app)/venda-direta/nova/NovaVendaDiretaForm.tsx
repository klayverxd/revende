"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import {
	Badge,
	Button,
	Card,
	EmptyState,
	Input,
	SegmentedControl,
	Select,
	useToast,
} from "@/components/ui";
import { LABEL } from "@/components/ui/field-classes";
import { fmtBRL, fmtQtd, hojeISO, parseNum } from "@/lib/format";
import { criarVendaDireta, resolverPrecoVendaDireta } from "../actions";
import CustoCalculadoraInline, { type ConfigCalculadora } from "./CustoCalculadoraInline";
import { mensagemDeErro } from "@/lib/mensagem-erro";

/** Botão de ação destrutiva discreto: sem fundo em repouso, vermelho só no texto. */
const BOTAO_PERIGO = [
	"inline-flex h-8 cursor-pointer items-center gap-2 rounded-control px-3 text-sm font-medium",
	"text-danger outline-none transition-colors duration-150 hover:bg-danger/10",
	"focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
	"[&_svg]:size-4 [&_svg]:shrink-0",
].join(" ");

/** O `Input` do sistema em forma de textarea — sem a altura fixa do campo. */
const TEXTAREA = [
	"w-full resize-none rounded-control border border-transparent bg-canvas px-3 py-2",
	"text-base text-ink placeholder:text-ink/60 sm:text-sm",
	"outline-none transition-[background-color,border-color,box-shadow] duration-150",
	"focus:border-hairline focus:bg-paper focus:ring-[3px] focus:ring-primary-ring",
	"disabled:cursor-not-allowed disabled:opacity-50",
].join(" ");

export interface ProdutoDisponivel {
	modelo_id: string;
	codigo: string | null;
	nome: string;
	estoque_disponivel: number;
}

interface ItemSelecionado {
	uid: string;
	tipo: "produto" | "personalizado";
	modelo_id: string | null;
	descricao_livre: string | null;
	nome: string;
	codigo: string | null;
	quantidade: number;
	preco: number;
	origem: "MODELO" | "MANUAL";
	estoque_disponivel: number;
}

interface Props {
	readonly produtos: ProdutoDisponivel[];
	readonly configCalculadora: ConfigCalculadora;
}

type Canal =
	| "PRESENCIAL"
	| "WHATSAPP"
	| "FEIRA"
	| "EVENTO"
	| "INSTAGRAM"
	| "OUTRO";
type Pagamento = "PIX" | "DINHEIRO" | "CARTAO" | "OUTRO";

const ABAS_ITEM = [
	{ value: "produto" as const, label: "Do catálogo" },
	{ value: "personalizado" as const, label: "Item personalizado" },
];

const CANAIS: readonly { value: Canal; label: string }[] = [
	{ value: "PRESENCIAL", label: "Presencial" },
	{ value: "WHATSAPP", label: "WhatsApp" },
	{ value: "FEIRA", label: "Feira" },
	{ value: "EVENTO", label: "Evento" },
	{ value: "INSTAGRAM", label: "Instagram" },
	{ value: "OUTRO", label: "Outro" },
];

const PAGAMENTOS: readonly { value: Pagamento; label: string }[] = [
	{ value: "PIX", label: "PIX" },
	{ value: "DINHEIRO", label: "Dinheiro" },
	{ value: "CARTAO", label: "Cartão" },
	{ value: "OUTRO", label: "Outro" },
];

function uid() {
	return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function NovaVendaDiretaForm({ produtos, configCalculadora }: Props) {
	const { showToast } = useToast();
	const router = useRouter();

	const [tab, setTab] = useState<"produto" | "personalizado">("produto");
	const [searchProduto, setSearchProduto] = useState("");
	const [itens, setItens] = useState<ItemSelecionado[]>([]);
	const [desconto, setDesconto] = useState("0");
	const [dataVenda, setDataVenda] = useState(hojeISO());
	const [canal, setCanal] = useState<Canal>("PRESENCIAL");
	const [pagamento, setPagamento] = useState<Pagamento>("PIX");
	const [clienteNome, setClienteNome] = useState("");
	const [clienteContato, setClienteContato] = useState("");
	const [observacao, setObservacao] = useState("");
	const [saving, setSaving] = useState(false);
	const [loadingPriceId, setLoadingPriceId] = useState<string | null>(null);
	const [vendaConcluida, setVendaConcluida] = useState(false);

	// Estado do formulário de item personalizado
	const [customDesc, setCustomDesc] = useState("");
	const [customQtd, setCustomQtd] = useState("1");
	const [customPreco, setCustomPreco] = useState("");
	const [calcOpen, setCalcOpen] = useState(false);

	const produtosFiltrados = useMemo(() => {
		const term = searchProduto.toLowerCase();
		return produtos
			.filter(
				p =>
					p.nome.toLowerCase().includes(term) ||
					(p.codigo ?? "").toLowerCase().includes(term)
			)
			.slice(0, 30);
	}, [produtos, searchProduto]);

	const subtotal = useMemo(
		() => itens.reduce((acc, i) => acc + i.preco * i.quantidade, 0),
		[itens]
	);
	const descontoNum = Math.max(0, parseNum(desconto || "0"));
	const total = Math.max(0, subtotal - descontoNum);

	async function adicionarProduto(produto: ProdutoDisponivel) {
		if (itens.some(i => i.modelo_id === produto.modelo_id)) {
			showToast("Produto já adicionado", "info");
			return;
		}

		setLoadingPriceId(produto.modelo_id);
		try {
			const preco = await resolverPrecoVendaDireta(produto.modelo_id);
			setItens(prev => [
				...prev,
				{
					uid: produto.modelo_id,
					tipo: "produto" as const,
					modelo_id: produto.modelo_id,
					descricao_livre: null,
					nome: produto.nome,
					codigo: produto.codigo,
					quantidade: 1,
					preco: preco.preco ?? 0,
					origem: "MODELO" as const,
					estoque_disponivel: produto.estoque_disponivel,
				},
			]);
		} catch {
			showToast("Erro ao resolver preço", "error");
		} finally {
			setLoadingPriceId(null);
		}
	}

	function adicionarItemPersonalizado() {
		const desc = customDesc.trim();
		if (!desc) {
			showToast("Informe a descrição do item", "error");
			return;
		}
		const preco = parseNum(customPreco);
		const qtd = Math.max(1, parseInt(customQtd, 10) || 1);
		setItens(prev => [
			...prev,
			{
				uid: uid(),
				tipo: "personalizado" as const,
				modelo_id: null,
				descricao_livre: desc,
				nome: desc,
				codigo: null,
				quantidade: qtd,
				preco,
				origem: "MANUAL" as const,
				estoque_disponivel: Infinity,
			},
		]);
		setCustomDesc("");
		setCustomQtd("1");
		setCustomPreco("");
	}

	async function atualizarQuantidade(itemUid: string, quantidade: number) {
		if (!Number.isFinite(quantidade) || quantidade <= 0) return;

		setItens(prev =>
			prev.map(i => (i.uid === itemUid ? { ...i, quantidade } : i))
		);

		const item = itens.find(i => i.uid === itemUid);
		if (!item || item.tipo !== "produto" || item.origem === "MANUAL") return;

		try {
			const resolvido = await resolverPrecoVendaDireta(item.modelo_id!);
			if (resolvido.preco !== null) {
				setItens(prev =>
					prev.map(i =>
						i.uid === itemUid
							? { ...i, preco: resolvido.preco ?? i.preco, origem: "MODELO" as const }
							: i
					)
				);
			}
		} catch {
			// mantém preço atual
		}
	}

	function atualizarPrecoManual(itemUid: string, preco: number) {
		setItens(prev =>
			prev.map(i =>
				i.uid === itemUid
					? {
							...i,
							preco: Number.isFinite(preco) ? preco : 0,
							origem: "MANUAL" as const,
						}
					: i
			)
		);
	}

	function removerItem(itemUid: string) {
		setItens(prev => prev.filter(i => i.uid !== itemUid));
	}

	async function confirmarVenda() {
		if (itens.length === 0) {
			showToast("Adicione ao menos um item", "error");
			return;
		}

		setSaving(true);
		try {
			await criarVendaDireta({
				itens: itens.map(i => ({
					modelId: i.modelo_id,
					descricaoLivre: i.descricao_livre,
					quantidade: i.quantidade,
					preco: i.preco,
					origem: i.origem,
				})),
				desconto: descontoNum,
				canal,
				forma_pagamento: pagamento,
				cliente_nome: clienteNome,
				cliente_contato: clienteContato,
				observacao: observacao,
				data_venda: dataVenda,
			});
			showToast("Venda registrada com sucesso", "success");
			setVendaConcluida(true);
		} catch (err) {
			showToast(
				mensagemDeErro(err, "Erro ao registrar venda"),
				"error"
			);
		} finally {
			setSaving(false);
		}
	}

	function registrarOutra() {
		setItens([]);
		setDesconto("0");
		setCanal("PRESENCIAL");
		setPagamento("PIX");
		setClienteNome("");
		setClienteContato("");
		setObservacao("");
		setDataVenda(hojeISO());
		setVendaConcluida(false);
	}

	if (vendaConcluida) {
		return (
			<Card className="flex flex-col gap-3">
				<p className="text-sm text-ink">
					Venda confirmada no valor de{" "}
					<strong className="font-semibold tabular-nums">{fmtBRL(total)}</strong>.
				</p>
				<div className="flex flex-wrap items-center gap-2">
					<Button onClick={registrarOutra}>
						<Plus aria-hidden />
						Registrar outra venda
					</Button>
					<Button variant="outline" onClick={() => router.push("/venda-direta")}>
						Voltar
					</Button>
				</div>
			</Card>
		);
	}

	return (
		<Card className="flex flex-col gap-6">
			<div className="flex flex-col gap-3">
				<h2 className="text-sm font-semibold tracking-wide text-mid-gray uppercase">Itens</h2>

				<SegmentedControl
					label="De onde vem o item"
					options={ABAS_ITEM}
					value={tab}
					onChange={setTab}
					className="self-start"
				/>

				{/* Busca de produtos do catálogo */}
				{tab === "produto" && (
					<>
						<Input
							type="search"
							aria-label="Buscar produto no catálogo"
							placeholder="Buscar por nome ou código"
							value={searchProduto}
							onChange={e => setSearchProduto(e.target.value)}
						/>
						{produtosFiltrados.length === 0 ? (
							<EmptyState
								titulo="Nenhum produto com essa busca"
								descricao="Tente outro nome ou outro código — ou cadastre o item como personalizado."
							/>
						) : (
							<ul className="max-h-52 overflow-y-auto rounded-nested border border-hairline">
								{produtosFiltrados.map(p => (
									<li key={p.modelo_id}>
										<button
											type="button"
											onClick={() => adicionarProduto(p)}
											disabled={loadingPriceId === p.modelo_id}
											className="w-full cursor-pointer border-b border-hairline px-3 py-2 text-left transition-colors duration-150 outline-none last:border-b-0 not-disabled:hover:bg-surface-alt focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
										>
											<span className="block text-sm font-medium text-ink">
												{p.codigo ? `${p.codigo} - ` : ""}
												{p.nome}
											</span>
											<span className="block text-xs text-mid-gray">
												Estoque disponível: {fmtQtd(p.estoque_disponivel)}
											</span>
										</button>
									</li>
								))}
							</ul>
						)}
					</>
				)}

				{/* Formulário de item personalizado */}
				{tab === "personalizado" && (
					<div className="flex flex-col gap-3 rounded-nested bg-canvas p-3">
						<p className="text-xs text-ink/70">
							Para vender algo avulso ou sob encomenda, sem cadastrar um produto.
						</p>
						<Input
							label="Descrição do item"
							placeholder="Ex: Vaso personalizado azul com nome"
							value={customDesc}
							onChange={e => setCustomDesc(e.target.value)}
						/>
						<div className="grid grid-cols-2 gap-3">
							<Input
								label="Qtd"
								type="number"
								min={1}
								value={customQtd}
								onChange={e => setCustomQtd(e.target.value)}
							/>
							<Input
								label="Preço unitário (R$)"
								type="number"
								step="0.01"
								min={0}
								placeholder="0,00"
								value={customPreco}
								onChange={e => setCustomPreco(e.target.value)}
							/>
						</div>
						<Button
							variant="ghost"
							size="sm"
							onClick={() => setCalcOpen(v => !v)}
							className="self-start"
						>
							{calcOpen ? "Ocultar calculadora" : "Calcular custo"}
						</Button>
						{calcOpen && (
							<CustoCalculadoraInline
								config={configCalculadora}
								quantidade={Math.max(1, Number.parseInt(customQtd, 10) || 1)}
								onUsarPreco={preco => setCustomPreco(String(preco))}
							/>
						)}
						<Button variant="outline" onClick={adicionarItemPersonalizado} type="button">
							<Plus aria-hidden />
							Adicionar item
						</Button>
					</div>
				)}

				{/* Lista de itens adicionados */}
				{itens.length === 0 ? (
					<EmptyState
						titulo="Nenhum item nesta venda ainda"
						descricao="Escolha um produto do catálogo ou crie um item personalizado."
					/>
				) : (
					<ul className="flex flex-col gap-2">
						{itens.map(item => (
							<li key={item.uid} className="rounded-nested border border-hairline p-3">
								<div className="flex items-start justify-between gap-2">
									<div className="min-w-0">
										<p className="text-sm font-semibold text-ink">
											{item.codigo ? `${item.codigo} - ` : ""}
											{item.nome}
										</p>
										{item.tipo === "produto" && (
											<p className="text-xs text-mid-gray">
												Estoque: {fmtQtd(item.estoque_disponivel)}
											</p>
										)}
									</div>
									<Badge
										variant={item.tipo === "personalizado" ? "warning" : "neutral"}
										className="shrink-0"
									>
										{getRotuloItem(item)}
									</Badge>
								</div>

								<div className="mt-3 grid grid-cols-2 items-end gap-2 sm:grid-cols-4">
									<Input
										label="Qtd"
										type="number"
										min={1}
										value={item.quantidade}
										onChange={e =>
											atualizarQuantidade(item.uid, parseInt(e.target.value || "1", 10))
										}
									/>
									<Input
										label="Preço"
										type="number"
										step="0.01"
										min={0}
										value={item.preco}
										onChange={e => atualizarPrecoManual(item.uid, parseNum(e.target.value))}
									/>
									<p className="text-sm text-mid-gray sm:col-span-2">
										Subtotal:{" "}
										<span className="font-semibold text-ink tabular-nums">
											{fmtBRL(item.preco * item.quantidade)}
										</span>
									</p>
								</div>

								<div className="mt-2 flex justify-end">
									<button
										type="button"
										onClick={() => removerItem(item.uid)}
										className={BOTAO_PERIGO}
									>
										<Trash2 aria-hidden />
										Remover
									</button>
								</div>
							</li>
						))}
					</ul>
				)}

				<Input
					label="Desconto (R$)"
					type="number"
					step="0.01"
					value={desconto}
					onChange={e => setDesconto(e.target.value)}
					className="sm:max-w-xs"
				/>
			</div>

			<div className="flex flex-col gap-3 border-t border-hairline pt-5">
				<h2 className="text-sm font-semibold tracking-wide text-mid-gray uppercase">
					Detalhes
				</h2>

				<Select
					label="Canal"
					options={CANAIS.map(c => ({ value: c.value, label: c.label }))}
					value={canal}
					onChange={e => setCanal(e.target.value as Canal)}
					className="sm:max-w-xs"
				/>

				<div className="flex flex-col gap-1.5">
					<span className={LABEL}>Pagamento</span>
					<SegmentedControl
						label="Forma de pagamento"
						options={PAGAMENTOS}
						value={pagamento}
						onChange={setPagamento}
					/>
				</div>

				<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
					<Input
						label="Data da venda"
						type="date"
						value={dataVenda}
						onChange={e => setDataVenda(e.target.value)}
					/>
					<Input
						label="Cliente (opcional)"
						value={clienteNome}
						onChange={e => setClienteNome(e.target.value)}
					/>
					<Input
						label="Contato (opcional)"
						value={clienteContato}
						onChange={e => setClienteContato(e.target.value)}
					/>
				</div>

				<div className="flex flex-col gap-1.5">
					<label className={LABEL} htmlFor="venda-observacao">
						Observação
					</label>
					<textarea
						id="venda-observacao"
						rows={3}
						className={TEXTAREA}
						placeholder="Combinados de entrega, troco, detalhes do pedido."
						value={observacao}
						onChange={e => setObservacao(e.target.value)}
					/>
				</div>
			</div>

			<dl className="flex flex-col gap-1 rounded-nested bg-canvas p-4 text-sm">
				<div className="flex items-baseline justify-between gap-3">
					<dt className="text-ink/70">Subtotal</dt>
					<dd className="font-medium text-ink tabular-nums">{fmtBRL(subtotal)}</dd>
				</div>
				<div className="flex items-baseline justify-between gap-3">
					<dt className="text-ink/70">Desconto</dt>
					<dd className="font-medium text-ink tabular-nums">{fmtBRL(descontoNum)}</dd>
				</div>
				<div className="mt-1 flex items-baseline justify-between gap-3 border-t border-hairline pt-2">
					<dt className="font-medium text-ink">Total</dt>
					<dd className="text-lg font-semibold text-ink tabular-nums">{fmtBRL(total)}</dd>
				</div>
			</dl>

			<Button className="w-full" size="lg" onClick={confirmarVenda} loading={saving}>
				Confirmar venda
			</Button>
		</Card>
	);
}

function getRotuloItem(item: ItemSelecionado) {
	if (item.tipo === "personalizado") return "Personalizado";
	return item.origem === "MODELO" ? "Padrão" : "Manual";
}
