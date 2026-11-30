"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Printer, TriangleAlert } from "lucide-react";
import {
	Combobox,
	Badge,
	Button,
	Card,
	Input,
	Modal,
	SegmentedControl,
	useToast,
} from "@/components/ui";
import { fmtBRL, fmtData, hojeISO, parseNum } from "@/lib/format";
import { criarEnvio, resolverPrecoEnvio } from "../actions";
import {
	salvarRascunhoServidor,
	limparRascunhoServidor,
	buscarProdutosDisponiveis,
	type DraftState as ServerDraftState,
} from "./draftActions";
import ProdutoModal from "@/app/(app)/produtos/ProdutoModal";

export interface RevendedorAtivo {
	revendedor_id: string;
	nome: string;
	modelo_acerto: "COMISSAO" | "VALOR_MINIMO";
}

export interface ProdutoDisponivel {
	modelo_id: string;
	codigo: string | null;
	nome: string;
	estoque_disponivel: number;
	custo_producao: number | null;
}

interface ItemSelecionado {
	modelo_id: string;
	nome: string;
	codigo: string | null;
	quantidade: number;
	preco: number;
	origem: "MODELO" | "REVENDEDOR" | "MANUAL";
	estoque_disponivel: number;
	custo_producao: number | null;
}

interface Props {
	readonly revendedores: RevendedorAtivo[];
	readonly produtos: ProdutoDisponivel[];
	readonly serverDraft: ServerDraftState | null;
	/** Loja já escolhida pelo link que trouxe até aqui (`?revendedor=`). */
	readonly revendedorInicial?: string;
}

type Step = 1 | 2 | 3;

type DraftState = {
	revendedorId: string;
	itens: ItemSelecionado[];
	step: Step;
	dataEnvio: string;
	observacao: string;
};

const DRAFT_KEY = "novo_envio_rascunho";

function loadDraft(): DraftState | null {
	if (typeof window === "undefined") return null;
	try {
		const raw = localStorage.getItem(DRAFT_KEY);
		if (!raw) return null;
		return JSON.parse(raw) as DraftState;
	} catch {
		return null;
	}
}

function saveDraft(data: DraftState): void {
	if (typeof window === "undefined") return;
	localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
}

function clearDraft(): void {
	if (typeof window === "undefined") return;
	localStorage.removeItem(DRAFT_KEY);
}

export default function NovoEnvioStepper({
	revendedores,
	produtos,
	serverDraft,
	revendedorInicial = "",
}: Props) {
	const { showToast } = useToast();
	const router = useRouter();

	// Prefer server draft; fall back to localStorage
	const initialDraft = useMemo<DraftState>(() => {
		const base: DraftState = (serverDraft as DraftState | null) ??
			loadDraft() ?? {
				revendedorId: "",
				itens: [],
				step: 1,
				dataEnvio: hojeISO(),
				observacao: "",
			};
		/**
		 * A loja do link vence o rascunho vazio, mas nunca apaga a escolha de
		 * um rascunho em andamento: quem já montou meio envio para outra loja
		 * não perde o que fez por abrir o link errado.
		 */
		return revendedorInicial && !base.revendedorId
			? { ...base, revendedorId: revendedorInicial }
			: base;
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const [step, setStep] = useState<Step>(initialDraft.step);
	const [revendedorId, setRevendedorId] = useState(initialDraft.revendedorId);
	const [searchProduto, setSearchProduto] = useState("");
	const [itens, setItens] = useState<ItemSelecionado[]>(initialDraft.itens);
	const [loadingPriceId, setLoadingPriceId] = useState<string | null>(null);
	const [salvando, setSalvando] = useState(false);
	const [openPrint, setOpenPrint] = useState(false);
	const [dataEnvio, setDataEnvio] = useState(initialDraft.dataEnvio);
	const [observacao, setObservacao] = useState(initialDraft.observacao);
	const [produtosLocal, setProdutosLocal] = useState<ProdutoDisponivel[]>(produtos);
	const [criarProdutoAberto, setCriarProdutoAberto] = useState(false);

	const hasDraft = revendedorId !== "" || itens.length > 0;

	const serverSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const submittedRef = useRef(false);

	const debouncedSaveToServer = useCallback((draft: DraftState) => {
		if (serverSaveTimerRef.current) clearTimeout(serverSaveTimerRef.current);
		serverSaveTimerRef.current = setTimeout(() => {
			void salvarRascunhoServidor(draft);
		}, 1500);
	}, []);

	// Auto-save draft to localStorage + debounced server save
	useEffect(() => {
		const draft: DraftState = {
			revendedorId,
			itens,
			step,
			dataEnvio,
			observacao,
		};
		saveDraft(draft);
		debouncedSaveToServer(draft);
	}, [revendedorId, itens, step, dataEnvio, observacao, debouncedSaveToServer]);

	const revendedor = useMemo(
		() => revendedores.find(r => r.revendedor_id === revendedorId) ?? null,
		[revendedorId, revendedores]
	);

	const revendedorOptions = useMemo(
		() =>
			revendedores.map(r => ({
				value: r.revendedor_id,
				label: `${r.nome} (${r.modelo_acerto === "VALOR_MINIMO" ? "Valor por produto" : "Comissao"})`,
			})),
		[revendedores]
	);

	async function handleProdutoCriado(modeloId: string) {
		const novos = await buscarProdutosDisponiveis();
		setProdutosLocal(novos);
		const novo = novos.find(p => p.modelo_id === modeloId);
		if (novo) await adicionarProduto(novo);
		setCriarProdutoAberto(false);
	}

	const produtosFiltrados = useMemo(() => {
		const bySearch = produtosLocal.filter(p => {
			const term = searchProduto.toLowerCase();
			return (
				p.nome.toLowerCase().includes(term) ||
				(p.codigo ?? "").toLowerCase().includes(term)
			);
		});
		return bySearch.slice(0, 30);
	}, [produtosLocal, searchProduto]);

	const total = useMemo(() => {
		return itens.reduce((acc, item) => acc + item.preco * item.quantidade, 0);
	}, [itens]);

	const totalUnidades = useMemo(
		() => itens.reduce((acc, item) => acc + item.quantidade, 0),
		[itens]
	);

	const custoTotalProducao = useMemo(
		() =>
			itens.reduce(
				(acc, item) =>
					item.custo_producao != null
						? acc + item.custo_producao * item.quantidade
						: acc,
				0
			),
		[itens]
	);

	function isSelecionado(modeloId: string) {
		return itens.some(i => i.modelo_id === modeloId);
	}

	async function adicionarProduto(produto: ProdutoDisponivel) {
		if (!revendedor) {
			showToast("Selecione um revendedor primeiro", "error");
			return;
		}
		if (itens.some(i => i.modelo_id === produto.modelo_id)) {
			return;
		}

		setLoadingPriceId(produto.modelo_id);
		try {
			const preco = await resolverPrecoEnvio(
				revendedor.revendedor_id,
				produto.modelo_id
			);

			setItens(prev => [
				...prev,
				{
					modelo_id: produto.modelo_id,
					nome: produto.nome,
					codigo: produto.codigo,
					quantidade: 1,
					preco: preco.preco ?? 0,
					origem: (preco.origem ?? "MANUAL") as
						| "MODELO"
						| "REVENDEDOR"
						| "MANUAL",
					estoque_disponivel: produto.estoque_disponivel,
					custo_producao: produto.custo_producao,
				},
			]);
		} catch {
			showToast("Erro ao resolver preco", "error");
		} finally {
			setLoadingPriceId(null);
		}
	}

	async function alternarProduto(produto: ProdutoDisponivel, checked: boolean) {
		if (checked) {
			await adicionarProduto(produto);
			return;
		}
		setItens(prev => prev.filter(i => i.modelo_id !== produto.modelo_id));
	}

	async function atualizarQuantidade(modeloId: string, quantidade: number) {
		if (!revendedor) return;
		if (!Number.isFinite(quantidade) || quantidade <= 0) return;

		setItens(prev =>
			prev.map(item =>
				item.modelo_id === modeloId ? { ...item, quantidade } : item
			)
		);

		const item = itens.find(i => i.modelo_id === modeloId);
		if (!item || item.origem === "MANUAL") return;

		try {
			const resolvido = await resolverPrecoEnvio(
				revendedor.revendedor_id,
				modeloId
			);
			if (resolvido.preco !== null) {
				setItens(prev =>
					prev.map(it =>
						it.modelo_id === modeloId
							? {
									...it,
									preco: resolvido.preco ?? it.preco,
									origem: (resolvido.origem ?? it.origem) as
										| "MODELO"
										| "REVENDEDOR"
										| "MANUAL",
								}
							: it
					)
				);
			}
		} catch {
			// mantém o preço atual se falhar
		}
	}

	function atualizarPrecoManual(modeloId: string, preco: number) {
		setItens(prev =>
			prev.map(item =>
				item.modelo_id === modeloId
					? {
							...item,
							preco: Number.isFinite(preco) ? preco : 0,
							origem: "MANUAL",
						}
					: item
			)
		);
	}

	async function confirmarEnvio() {
		if (submittedRef.current) return;
		if (!revendedor) {
			showToast("Selecione um revendedor", "error");
			return;
		}
		if (itens.length === 0) {
			showToast("Adicione ao menos um item", "error");
			return;
		}

		submittedRef.current = true;
		setSalvando(true);
		try {
			await criarEnvio(
				revendedor.revendedor_id,
				itens.map(i => ({
					modeloId: i.modelo_id,
					quantidade: i.quantidade,
					preco: i.preco,
					origem: i.origem,
				})),
				observacao,
				dataEnvio
			);
			showToast("Envio confirmado com sucesso", "success");
			clearDraft();
			void limparRascunhoServidor();
			router.push("/envios");
		} catch (err) {
			showToast(
				err instanceof Error ? err.message : "Erro ao criar envio",
				"error"
			);
			submittedRef.current = false;
		} finally {
			setSalvando(false);
		}
	}

	function irParaPasso(destino: Step) {
		if (destino === 2 && !revendedorId) return;
		if (destino === 3 && itens.length === 0) return;
		setStep(destino);
	}

	const campoInline = [
		"h-10 rounded-control border border-transparent bg-canvas px-2 text-right text-base text-ink tabular-nums",
		"outline-none transition-[background-color,border-color,box-shadow] duration-150",
		"focus:border-hairline focus:bg-paper focus:ring-[3px] focus:ring-primary-ring",
		"sm:h-9 sm:text-sm",
	].join(" ");

	return (
		<>
			<Card className="flex flex-col gap-4">
				<SegmentedControl<"1" | "2" | "3">
					label="Etapa do envio"
					value={String(step) as "1" | "2" | "3"}
					onChange={valor => irParaPasso(Number(valor) as Step)}
					className="w-full"
					options={[
						{ value: "1", label: "1. Loja" },
						{ value: "2", label: "2. Itens" },
						{ value: "3", label: "3. Confirmar" },
					]}
				/>

				{hasDraft && (
					<div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-2 text-xs text-mid-gray">
						<span>Rascunho salvo automaticamente</span>
						<Button
							size="sm"
							variant="ghost"
							className="text-danger"
							onClick={() => {
								clearDraft();
								setStep(1);
								setRevendedorId("");
								setItens([]);
								setDataEnvio(hojeISO());
								setObservacao("");
							}}
						>
							Limpar rascunho
						</Button>
					</div>
				)}

				{step === 1 && (
					<div className="flex max-w-xl flex-col gap-4">
						{/* Lista de lojas cresce com o negócio: campo com busca. */}
						<Combobox
							label="Revendedor"
							placeholder="Selecione um revendedor"
							searchPlaceholder="Buscar loja"
							options={revendedorOptions}
							value={revendedorId}
							onChange={v => {
								setRevendedorId(v);
								setItens([]);
							}}
						/>
						<p className="text-xs text-mid-gray">
							Ao trocar o revendedor, a lista de itens selecionados e precos
							sera reiniciada.
						</p>
						<div className="flex justify-end">
							<Button onClick={() => setStep(2)} disabled={!revendedorId}>
								Continuar para itens
							</Button>
						</div>
					</div>
				)}

				{step === 2 && (
					<div className="flex flex-col gap-3">
						<div className="flex items-center justify-between gap-3 rounded-nested bg-canvas p-3">
							<div className="min-w-0">
								<p className="text-xs text-ink/70">Revendedor selecionado</p>
								<p className="truncate text-sm font-semibold text-ink">
									{revendedor?.nome}
								</p>
							</div>
							<Button variant="outline" size="sm" onClick={() => setStep(1)}>
								Trocar
							</Button>
						</div>

						<div className="flex flex-wrap items-center gap-2">
							<Input
								aria-label="Buscar produto"
								placeholder="Buscar produto por nome ou codigo..."
								value={searchProduto}
								onChange={e => setSearchProduto(e.target.value)}
								className="min-w-50 flex-1"
							/>
							<Button
								variant="outline"
								onClick={() => setCriarProdutoAberto(true)}
							>
								<Plus aria-hidden />
								Criar novo produto
							</Button>
						</div>

						<div className="-mx-4 overflow-x-auto overscroll-x-contain sm:-mx-5">
							<table className="w-full min-w-105 text-sm sm:min-w-190">
								<caption className="sr-only">
									Produtos disponíveis para este envio, com quantidade e preço
								</caption>
								<thead>
									<tr className="border-b border-hairline text-xs text-mid-gray">
										<th scope="col" className="w-10 py-2 pr-2 pl-4 text-left font-medium sm:pl-5">
											<span className="sr-only">Selecionar</span>
											Sel.
										</th>
										<th scope="col" className="px-2 py-2 text-left font-medium">
											Produto
										</th>
										<th scope="col" className="hidden px-2 py-2 text-right font-medium sm:table-cell">
											Estoque
										</th>
										<th scope="col" className="px-2 py-2 text-right font-medium">
											Qtd
										</th>
										<th scope="col" className="px-2 py-2 text-right font-medium">
											Preço
										</th>
										<th scope="col" className="hidden px-2 py-2 text-right font-medium sm:table-cell">
											Origem
										</th>
										<th scope="col" className="py-2 pr-4 pl-2 text-right font-medium sm:pr-5">
											Subtotal
										</th>
									</tr>
								</thead>
								<tbody>
									{produtosFiltrados.map(p => {
										const selecionado = itens.find(
											i => i.modelo_id === p.modelo_id
										);
										return (
											<tr
												key={p.modelo_id}
												className="border-b border-hairline last:border-b-0"
											>
												<td className="py-2 pr-2 pl-4 sm:pl-5">
													<input
														type="checkbox"
														aria-label={`Incluir ${p.nome} no envio`}
														checked={isSelecionado(p.modelo_id)}
														disabled={loadingPriceId === p.modelo_id}
														onChange={e => {
															void alternarProduto(p, e.target.checked);
														}}
														className="size-4 rounded-sm border-hairline accent-primary"
													/>
												</td>
												<td className="px-2 py-2 text-ink">
													<p className="font-medium">
														{p.codigo ? `${p.codigo} - ` : ""}
														{p.nome}
													</p>
													{p.estoque_disponivel <= 0 && (
														<Badge variant="warning" className="mt-1">
															Sem estoque
														</Badge>
													)}
												</td>
												<td className="hidden px-2 py-2 text-right text-ink/70 tabular-nums sm:table-cell">
													{p.estoque_disponivel}
												</td>
												<td className="px-2 py-2 text-right">
													{selecionado ? (
														<div className="flex flex-col items-end gap-1">
															<input
																type="number"
																inputMode="numeric"
																aria-label={`Quantidade de ${p.nome}`}
																min={1}
																value={selecionado.quantidade}
																onChange={e =>
																	atualizarQuantidade(
																		selecionado.modelo_id,
																		parseInt(e.target.value || "1", 10)
																	)
																}
																className={`w-20 ${campoInline}`}
															/>
															{selecionado.quantidade >
																selecionado.estoque_disponivel && (
																<Badge variant="warning">
																	+
																	{selecionado.quantidade -
																		selecionado.estoque_disponivel}{" "}
																	auto
																</Badge>
															)}
														</div>
													) : (
														<span className="text-mid-gray">—</span>
													)}
												</td>
												<td className="px-2 py-2 text-right">
													{selecionado ? (
														<input
															type="number"
															inputMode="decimal"
															aria-label={`Preço de ${p.nome}`}
															step="0.01"
															min={0}
															value={selecionado.preco}
															onChange={e =>
																atualizarPrecoManual(
																	selecionado.modelo_id,
																	parseNum(e.target.value)
																)
															}
															className={`w-28 ${campoInline}`}
														/>
													) : (
														<span className="text-mid-gray">—</span>
													)}
												</td>
												<td className="hidden px-2 py-2 text-right sm:table-cell">
													{selecionado ? (
														<Badge
															variant={
																selecionado.origem === "REVENDEDOR"
																	? "info"
																	: selecionado.origem === "MODELO"
																		? "neutral"
																		: "warning"
															}
														>
															{selecionado.origem === "REVENDEDOR"
																? "Personalizado"
																: selecionado.origem === "MODELO"
																	? "Padrao"
																	: "Manual"}
														</Badge>
													) : (
														<span className="text-mid-gray">—</span>
													)}
												</td>
												<td className="py-2 pr-4 pl-2 text-right font-medium text-ink tabular-nums sm:pr-5">
													{selecionado
														? fmtBRL(
																selecionado.preco * selecionado.quantidade
															)
														: "—"}
												</td>
											</tr>
										);
									})}
								</tbody>
							</table>
						</div>

						{itens.length > 0 && (
							<div className="overflow-hidden rounded-nested bg-canvas">
								<div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-3 py-2 text-sm text-ink">
									<span>
										{itens.length} produto{itens.length !== 1 ? "s" : ""} selecionado{itens.length !== 1 ? "s" : ""} · {totalUnidades} un.
										{custoTotalProducao > 0 && (
											<span className="ml-2 text-xs text-mid-gray">custo {fmtBRL(custoTotalProducao)}</span>
										)}
									</span>
									<strong className="tabular-nums">{fmtBRL(total)}</strong>
								</div>
								<ul className="divide-y divide-hairline">
									{itens.map(item => (
										<li key={item.modelo_id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
											<span className="min-w-0 truncate text-ink/75">
												{item.codigo ? <span className="mr-1 font-mono text-xs text-mid-gray">{item.codigo}</span> : null}
												{item.nome}
											</span>
											<span className="shrink-0 text-mid-gray tabular-nums">
												{item.quantidade} un.
												<span className="ml-2 font-medium text-ink">{fmtBRL(item.preco * item.quantidade)}</span>
											</span>
										</li>
									))}
								</ul>
							</div>
						)}

						<div className="flex items-center justify-between gap-2">
							<Button variant="outline" onClick={() => setStep(1)}>
								Voltar
							</Button>
							<Button onClick={() => setStep(3)} disabled={itens.length === 0}>
								Ir para confirmacao
							</Button>
						</div>
					</div>
				)}

				{step === 3 && (
					<div className="flex flex-col gap-3">
						<dl className="flex flex-col gap-1 rounded-nested bg-canvas p-3 text-sm">
							<div className="flex justify-between gap-3">
								<dt className="text-ink/70">Revendedor</dt>
								<dd className="font-medium text-ink">{revendedor?.nome}</dd>
							</div>
							<div className="flex justify-between gap-3">
								<dt className="text-ink/70">Produtos selecionados</dt>
								<dd className="font-medium text-ink tabular-nums">{itens.length}</dd>
							</div>
							<div className="flex justify-between gap-3">
								<dt className="text-ink/70">Total de unidades</dt>
								<dd className="font-medium text-ink tabular-nums">{totalUnidades}</dd>
							</div>
							<div className="flex justify-between gap-3">
								<dt className="text-ink/70">Valor total</dt>
								<dd className="font-semibold text-ink tabular-nums">{fmtBRL(total)}</dd>
							</div>
							{custoTotalProducao > 0 && (
								<div className="flex justify-between gap-3">
									<dt className="text-mid-gray">Custo de produção</dt>
									<dd className="text-mid-gray tabular-nums">
										{fmtBRL(custoTotalProducao)}
									</dd>
								</div>
							)}
						</dl>

						{itens.some(i => i.quantidade > i.estoque_disponivel) && (
							<div className="rounded-nested bg-canvas px-3 py-2 text-sm text-ink/75">
								<p className="mb-1 flex items-center gap-2 font-medium text-ink">
									<TriangleAlert aria-hidden className="size-4 shrink-0 text-warning" />
									Entrada de estoque automática
								</p>
								<p className="mb-1 text-xs">
									Os itens abaixo excedem o estoque disponível. Uma entrada de
									produção será gerada automaticamente:
								</p>
								<ul className="space-y-0.5 text-xs">
									{itens
										.filter(i => i.quantidade > i.estoque_disponivel)
										.map(i => (
											<li key={i.modelo_id}>
												• {i.codigo ? `${i.codigo} - ` : ""}
												{i.nome}:{" "}
												<strong className="text-ink">
													+{i.quantidade - i.estoque_disponivel} un.
												</strong>{" "}
												serão adicionadas ao estoque
											</li>
										))}
								</ul>
							</div>
						)}

						<ul className="divide-y divide-hairline rounded-nested bg-canvas">
							{itens.map(item => (
								<li
									key={item.modelo_id}
									className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
								>
									<span className="min-w-0 truncate text-ink">
										{item.codigo ? `${item.codigo} - ` : ""}
										{item.nome}
									</span>
									<span className="shrink-0 text-ink/70 tabular-nums">
										{item.quantidade} × {fmtBRL(item.preco)} ={" "}
										<strong className="text-ink">{fmtBRL(item.quantidade * item.preco)}</strong>
									</span>
								</li>
							))}
						</ul>

						<Input
							label="Data do envio"
							type="date"
							value={dataEnvio}
							onChange={e => setDataEnvio(e.target.value)}
						/>

						<div className="flex flex-col gap-1.5">
							<label htmlFor="obs-novo-envio" className="text-sm font-medium text-ink">
								Observação
							</label>
							<textarea
								id="obs-novo-envio"
								rows={3}
								className="w-full rounded-control border border-transparent bg-canvas px-3 py-2 text-base text-ink outline-none transition-[background-color,border-color,box-shadow] duration-150 placeholder:text-ink/60 focus:border-hairline focus:bg-paper focus:ring-[3px] focus:ring-primary-ring sm:text-sm"
								placeholder="Opcional"
								value={observacao}
								onChange={e => setObservacao(e.target.value)}
							/>
						</div>

						<div className="flex flex-wrap items-center justify-between gap-2">
							<Button variant="outline" onClick={() => setStep(2)}>
								Voltar
							</Button>
							<div className="flex items-center gap-2">
								<Button variant="ghost" onClick={() => setOpenPrint(true)}>
									<Printer aria-hidden />
									Imprimir ordem
								</Button>
								<Button onClick={confirmarEnvio} loading={salvando}>
									Confirmar envio
								</Button>
							</div>
						</div>
					</div>
				)}
			</Card>

			<Modal
				open={openPrint}
				onClose={() => setOpenPrint(false)}
				title="Ordem de envio"
				footer={
					<>
						<Button variant="outline" onClick={() => setOpenPrint(false)}>
							Fechar
						</Button>
						<Button onClick={() => window.print()}>
							<Printer aria-hidden />
							Imprimir
						</Button>
					</>
				}
			>
				<div className="flex flex-col gap-2 text-sm text-ink/75">
					<p>
						<strong className="text-ink">Revendedor:</strong> {revendedor?.nome}
					</p>
					<p>
						<strong className="text-ink">Data:</strong> {fmtData(dataEnvio)}
					</p>
					<p>
						<strong className="text-ink">Total:</strong> {fmtBRL(total)} ({totalUnidades} un.)
					</p>
					<ul className="mt-2 divide-y divide-hairline rounded-nested bg-canvas">
						{itens.map(i => (
							<li
								key={i.modelo_id}
								className="flex items-center justify-between gap-2 px-3 py-2"
							>
								<span className="min-w-0 truncate">{i.nome}</span>
								<span className="shrink-0 tabular-nums">
									{i.quantidade} × {fmtBRL(i.preco)}
								</span>
							</li>
						))}
					</ul>
				</div>
			</Modal>

			<ProdutoModal
				open={criarProdutoAberto}
				onClose={() => setCriarProdutoAberto(false)}
				onCreated={handleProdutoCriado}
			/>
		</>
	);
}
