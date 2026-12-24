"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Trash2 } from "lucide-react";
import { Modal, Button, Input, Select, useToast, type SelectOption } from "@/components/ui";
import SearchableSelect from "@/components/ui/SearchableSelect";
import { LABEL } from "@/components/ui/field-classes";
import ProdutoModal from "@/app/(app)/produtos/ProdutoModal";
import { fmtBRL, parseNum } from "@/lib/format";
import { criarPedido, atualizarPedido, buscarModelos } from "./actions";
import type { CanalPedido, FormaPagamento, Prioridade, StatusPagamento } from "./actions";

import {
	PEDIDO_STATUS,
	type PedidoStatus,
} from "@/modules/pedido/status";
import { mensagemDeErro } from "@/lib/mensagem-erro";

type ModeloOption = {
	modelo_id: string;
	codigo: string;
	nome: string;
	custo_producao: number | null;
	preco: Array<{ quantidade_minima: number; preco: number; ativo: boolean }>;
};

const itemSchema = z.object({
	tipo: z.enum(["PRODUTO", "CORINGA"]),
	modelo_id: z.string().optional(),
	descricao_custom: z.string().optional(),
	tempo_impressao_min: z.string().optional(),
	peso_g: z.string().optional(),
	num_placas: z.string().optional(),
	quantidade: z.string().min(1),
	preco_venda_unit: z.string().optional(),
	custo_unit: z.string().optional(),
	observacao: z.string().optional(),
});

const CANAL_TAXA_DEFAULT: Record<string, { pct: number; fixo: number }> = {
	SHOPEE:     { pct: 20, fixo: 4 },
	PRESENCIAL: { pct: 0,  fixo: 0 },
	WHATSAPP:   { pct: 0,  fixo: 0 },
	INSTAGRAM:  { pct: 0,  fixo: 0 },
};

const schema = z.object({
	canal: z.enum(["PRESENCIAL", "WHATSAPP", "INSTAGRAM", "SHOPEE"]),
	status: z.enum(PEDIDO_STATUS),
	prioridade: z.enum(["NORMAL", "ALTA", "URGENTE"]),
	data_pedido: z.string().min(1),
	cliente_nome: z.string().optional(),
	cliente_telefone: z.string().optional(),
	cliente_email: z.string().optional(),
	cliente_referencia: z.string().optional(),
	data_prazo: z.string().optional(),
	forma_pagamento: z.enum(["PIX", "DINHEIRO", "CARTAO", "OUTRO", ""]).optional(),
	status_pagamento: z.enum(["PENDENTE", "SINAL_RECEBIDO", "PAGO"]),
	valor_sinal: z.string().optional(),
	desconto_valor: z.string().optional(),
	taxa_marketplace_pct: z.string().optional(),
	custo_envio: z.string().optional(),
	outros_encargos: z.string().optional(),
	observacao: z.string().optional(),
	itens: z.array(itemSchema).min(1, "Adicione ao menos um item"),
});

type FormValues = z.infer<typeof schema>;

const hoje = new Date().toISOString().slice(0, 10);

export interface PedidoParaEditar {
	pedido_id: string;
	numero_pedido: string;
	canal: CanalPedido;
	status: PedidoStatus;
	prioridade: Prioridade;
	data_pedido: string;
	cliente_nome: string | null;
	cliente_telefone: string | null;
	cliente_email: string | null;
	cliente_referencia: string | null;
	data_prazo: string | null;
	forma_pagamento: FormaPagamento | null;
	status_pagamento: StatusPagamento;
	valor_sinal: number | null;
	desconto_valor: number | null;
	taxa_marketplace_pct: number | null;
	custo_envio: number | null;
	outros_encargos: number | null;
	observacao: string | null;
	itens: Array<{
		tipo: "PRODUTO" | "CORINGA";
		modelo_id: string | null;
		descricao_custom: string | null;
		tempo_impressao_min: number | null;
		peso_g: number | null;
		num_placas: number | null;
		quantidade: number;
		preco_venda_unit: number | null;
		custo_unit: number | null;
		observacao: string | null;
	}>;
}

interface Props {
	readonly open: boolean;
	readonly onClose: () => void;
	readonly pedido?: PedidoParaEditar | null;
}

function numStr(v: number | null | undefined) {
	return v == null ? "" : String(v);
}

/**
 * Campo vazio continua virando `null` — o banco guarda NULL, não zero. O
 * número em si sai do `parseNum` de `@/lib/format`, que entende "1.234,56";
 * a versão local lia isso como 1,234.
 */
function numOuNulo(s: string | undefined) {
	if (!s?.trim()) return null;
	return parseNum(s);
}
function parseInt2(s: string | undefined) {
	if (!s?.trim()) return null;
	return Number.parseInt(s, 10);
}

const CANAL_OPTIONS: SelectOption[] = [
	{ value: "WHATSAPP", label: "WhatsApp" },
	{ value: "PRESENCIAL", label: "Presencial" },
	{ value: "INSTAGRAM", label: "Instagram" },
	{ value: "SHOPEE", label: "Shopee" },
];

const PRIORIDADE_OPTIONS: SelectOption[] = [
	{ value: "NORMAL", label: "Normal" },
	{ value: "ALTA", label: "Alta" },
	{ value: "URGENTE", label: "Urgente" },
];

const STATUS_OPTIONS: SelectOption[] = [
	{ value: "NOVO", label: "Novo" },
	{ value: "EM_MODELAGEM", label: "Em modelagem" },
	{ value: "AGUARDANDO_IMPRESSAO", label: "Ag. impressão" },
	{ value: "IMPRIMINDO", label: "Imprimindo" },
	{ value: "EM_ACABAMENTO", label: "Em acabamento" },
	{ value: "PRONTO", label: "Pronto" },
	{ value: "ENVIADO", label: "Enviado" },
	{ value: "ENTREGUE", label: "Entregue" },
	{ value: "CANCELADO", label: "Cancelado" },
];

const FORMA_PAGAMENTO_OPTIONS: SelectOption[] = [
	{ value: "", label: "— Não definido —" },
	{ value: "PIX", label: "PIX" },
	{ value: "DINHEIRO", label: "Dinheiro" },
	{ value: "CARTAO", label: "Cartão" },
	{ value: "OUTRO", label: "Outro" },
];

const STATUS_PAGAMENTO_OPTIONS: SelectOption[] = [
	{ value: "PENDENTE", label: "Pendente" },
	{ value: "SINAL_RECEBIDO", label: "Sinal recebido" },
	{ value: "PAGO", label: "Pago" },
];

/**
 * Campo de texto longo no estilo dos demais campos (`field-classes`), sem a
 * altura fixa — um `h-9` numa textarea esconderia as linhas.
 */
const TEXTAREA = [
	"w-full rounded-nested border border-transparent bg-canvas px-3 py-2 text-ink",
	"text-base sm:text-sm placeholder:text-ink/60 resize-none",
	"outline-none transition-[background-color,border-color,box-shadow] duration-150",
	"focus:border-hairline focus:bg-paper focus:ring-[3px] focus:ring-primary-ring",
].join(" ");

/** Linha do resumo financeiro: rótulo à esquerda, valor à direita. */
function LinhaResumo({
	rotulo,
	valor,
	className = "",
}: {
	readonly rotulo: React.ReactNode;
	readonly valor: React.ReactNode;
	readonly className?: string;
}) {
	return (
		<div className={`flex justify-between gap-2 ${className}`}>
			<span className="min-w-0 truncate">{rotulo}</span>
			<span className="shrink-0">{valor}</span>
		</div>
	);
}

export default function PedidoModal({ open, onClose, pedido }: Props) {
	const { showToast } = useToast();
	const router = useRouter();
	const isEdit = Boolean(pedido);
	const [modelos, setModelos] = useState<ModeloOption[]>([]);
	const [criarProdutoIdx, setCriarProdutoIdx] = useState<number | null>(null);

	const {
		register,
		handleSubmit,
		reset,
		control,
		setValue,
		formState: { errors, isSubmitting },
	} = useForm<FormValues>({
		resolver: zodResolver(schema),
		defaultValues: {
			canal: "INSTAGRAM",
			status: "NOVO" as const,
			prioridade: "NORMAL",
			data_pedido: hoje,
			data_prazo: hoje,
			forma_pagamento: "PIX",
			status_pagamento: "PENDENTE",
			itens: [],
		},
	});

	const { fields, append, remove } = useFieldArray({ control, name: "itens" });
	const watchItens = useWatch({ control, name: "itens" });
	const watchDesconto = useWatch({ control, name: "desconto_valor" });
	const watchCanal = useWatch({ control, name: "canal" });
	const watchTaxaPct = useWatch({ control, name: "taxa_marketplace_pct" });
	const watchCustoEnvio = useWatch({ control, name: "custo_envio" });
	const watchOutrosEncargos = useWatch({ control, name: "outros_encargos" });

	function recarregarModelos() {
		return buscarModelos().then(setModelos);
	}

	useEffect(() => {
		recarregarModelos();
	}, []);

	useEffect(() => {
		if (isEdit) return;
		const defaults = CANAL_TAXA_DEFAULT[watchCanal] ?? { pct: 0, fixo: 0 };
		setValue("taxa_marketplace_pct", defaults.pct > 0 ? String(defaults.pct) : "");
		setValue("outros_encargos", defaults.fixo > 0 ? String(defaults.fixo) : "");
	}, [watchCanal, isEdit, setValue]);

	async function handleProdutoCriado(modeloId: string, idx: number) {
		await recarregarModelos();
		onModeloChange(idx, modeloId);
		setCriarProdutoIdx(null);
	}

	useEffect(() => {
		if (!open) return;
		if (pedido) {
			reset({
				canal: pedido.canal,
				status: pedido.status,
				prioridade: pedido.prioridade,
				data_pedido: pedido.data_pedido,
				cliente_nome: pedido.cliente_nome ?? "",
				cliente_telefone: pedido.cliente_telefone ?? "",
				cliente_email: pedido.cliente_email ?? "",
				cliente_referencia: pedido.cliente_referencia ?? "",
				data_prazo: pedido.data_prazo ?? "",
				forma_pagamento: pedido.forma_pagamento ?? "PIX",
				status_pagamento: pedido.status_pagamento,
				valor_sinal: numStr(pedido.valor_sinal),
				desconto_valor: numStr(pedido.desconto_valor),
				taxa_marketplace_pct: numStr(pedido.taxa_marketplace_pct),
				custo_envio: numStr(pedido.custo_envio),
				outros_encargos: numStr(pedido.outros_encargos),
				observacao: pedido.observacao ?? "",
				itens: pedido.itens.map(i => ({
					tipo: i.tipo,
					modelo_id: i.modelo_id ?? "",
					descricao_custom: i.descricao_custom ?? "",
					tempo_impressao_min: numStr(i.tempo_impressao_min),
					peso_g: numStr(i.peso_g),
					num_placas: numStr(i.num_placas),
					quantidade: String(i.quantidade),
					preco_venda_unit: numStr(i.preco_venda_unit),
					custo_unit: numStr(i.custo_unit),
					observacao: i.observacao ?? "",
				})),
			});
		} else {
			reset({
				canal: "INSTAGRAM",
				status: "NOVO",
				prioridade: "NORMAL",
				data_pedido: hoje,
				data_prazo: hoje,
				forma_pagamento: "PIX",
				status_pagamento: "PENDENTE",
				itens: [],
			});
		}
	}, [open, pedido, reset]);

	const subtotal = (watchItens ?? []).reduce((acc, item) => {
		const preco = numOuNulo(item?.preco_venda_unit) ?? 0;
		const qty = parseInt2(item?.quantidade) ?? 0;
		return acc + preco * qty;
	}, 0);
	const desconto = numOuNulo(watchDesconto) ?? 0;
	const total = Math.max(0, subtotal - desconto);

	const custoProducao = (watchItens ?? []).reduce((acc, item) => {
		const custo = numOuNulo(item?.custo_unit) ?? 0;
		const qty = parseInt2(item?.quantidade) ?? 0;
		return acc + custo * qty;
	}, 0);
	const taxaPct = numOuNulo(watchTaxaPct) ?? 0;
	const taxaMarketplace = (total * taxaPct) / 100;
	const custoEnvioVal = numOuNulo(watchCustoEnvio) ?? 0;
	const outrosEncargosVal = numOuNulo(watchOutrosEncargos) ?? 0;
	const totalCustos = custoProducao + taxaMarketplace + custoEnvioVal + outrosEncargosVal;
	const lucro = total - totalCustos;
	const hasCosts = custoProducao > 0 || taxaMarketplace > 0 || custoEnvioVal > 0 || outrosEncargosVal > 0;

	function adicionarItem(tipo: "PRODUTO" | "CORINGA") {
		append({
			tipo,
			modelo_id: "",
			descricao_custom: "",
			tempo_impressao_min: "",
			peso_g: "",
			num_placas: "",
			quantidade: "1",
			preco_venda_unit: "",
			custo_unit: "",
			observacao: "",
		});
	}

	function onModeloChange(idx: number, modeloId: string) {
		setValue(`itens.${idx}.modelo_id`, modeloId);
		const m = modelos.find(m => m.modelo_id === modeloId);
		const preco1 = m?.preco.find(p => p.quantidade_minima === 1 && p.ativo);
		setValue(`itens.${idx}.preco_venda_unit`, preco1 ? String(preco1.preco) : "");
		setValue(`itens.${idx}.custo_unit`, m?.custo_producao == null ? "" : String(m.custo_producao));
	}

	const onSubmit = handleSubmit(async values => {
		try {
			const itens = values.itens.map(item => ({
				tipo: item.tipo,
				modelo_id: item.tipo === "PRODUTO" ? item.modelo_id || null : null,
				descricao_custom:
					item.tipo === "CORINGA" ? item.descricao_custom || null : null,
				tempo_impressao_min: parseInt2(item.tempo_impressao_min),
				peso_g: numOuNulo(item.peso_g),
				num_placas: parseInt2(item.num_placas),
				quantidade: parseInt2(item.quantidade) ?? 1,
				preco_venda_unit: numOuNulo(item.preco_venda_unit),
				custo_unit: numOuNulo(item.custo_unit),
				observacao: item.observacao || null,
			}));

			const payload = {
				canal: values.canal,
				status: values.status,
				prioridade: values.prioridade,
				data_pedido: values.data_pedido,
				cliente_nome: values.cliente_nome || null,
				cliente_telefone: values.cliente_telefone || null,
				cliente_email: values.cliente_email || null,
				cliente_referencia: values.cliente_referencia || null,
				data_prazo: values.data_prazo || null,
				forma_pagamento: values.forma_pagamento || null,
				status_pagamento: values.status_pagamento,
				valor_sinal: numOuNulo(values.valor_sinal),
				desconto_valor: numOuNulo(values.desconto_valor),
				taxa_marketplace_pct: numOuNulo(values.taxa_marketplace_pct),
				custo_envio: numOuNulo(values.custo_envio),
				outros_encargos: numOuNulo(values.outros_encargos),
				observacao: values.observacao || null,
				itens,
			};

			if (isEdit && pedido) {
				await atualizarPedido(pedido.pedido_id, payload);
				showToast("Pedido atualizado", "success");
				router.refresh();
			} else {
				const { pedidoId } = await criarPedido(payload);
				showToast("Pedido criado com sucesso", "success");
				router.push(`/pedidos/${pedidoId}`);
			}
			onClose();
		} catch (err) {
			console.error("[PedidoModal]", err);
			showToast(mensagemDeErro(err, "Não foi possível salvar o pedido"), "error");
		}
	});

	return (
		<>
		<Modal
			open={open}
			onClose={onClose}
			title={isEdit ? `Editar ${pedido?.numero_pedido}` : "Novo pedido"}
			footer={
				<>
					<Button variant="ghost" onClick={onClose} type="button">
						Cancelar
					</Button>
					<Button
						variant="primary"
						type="submit"
						form="pedido-form"
						loading={isSubmitting}
					>
						{isEdit ? "Salvar alterações" : "Criar pedido"}
					</Button>
				</>
			}
		>
			<form id="pedido-form" onSubmit={onSubmit} className="flex flex-col gap-5">
				{/* Identificação */}
				<Section label="Identificação">
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						<Select
							id="pedido-canal"
							label="Canal"
							required
							options={CANAL_OPTIONS}
							{...register("canal")}
						/>
						<Select
							id="pedido-prioridade"
							label="Prioridade"
							options={PRIORIDADE_OPTIONS}
							{...register("prioridade")}
						/>
					</div>
					<Select
						id="pedido-status"
						label="Status"
						options={STATUS_OPTIONS}
						{...register("status")}
					/>
					<Input
						label="Data do pedido"
						type="date"
						{...register("data_pedido")}
					/>
				</Section>

				{/* Cliente */}
				<Section label="Cliente">
					<Input
						label="Nome"
						placeholder="Nome do cliente"
						{...register("cliente_nome")}
					/>
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						<Input
							label="Telefone"
							placeholder="(11) 99999-9999"
							type="tel"
							{...register("cliente_telefone")}
						/>
						<Input
							label="E-mail"
							placeholder="email@exemplo.com"
							type="email"
							{...register("cliente_email")}
						/>
					</div>
					<Input
						label="Referência / Como nos encontrou"
						placeholder="Ex: indicação, Instagram..."
						{...register("cliente_referencia")}
					/>
				</Section>

				{/* Itens */}
				<Section label="Itens do pedido">
					{fields.length === 0 && (
						<p className="rounded-nested bg-canvas px-4 py-3 text-center text-sm text-ink/70">
							Nenhum item ainda. Adicione um produto do catálogo ou um item personalizado.
						</p>
					)}
					{fields.map((field, idx) => (
						<ItemRow
							key={field.id}
							idx={idx}
							tipo={field.tipo}
							modelos={modelos}
							register={register}
							watchItens={watchItens}
							onModeloChange={onModeloChange}
							onRemove={() => remove(idx)}
							onCriarProduto={() => setCriarProdutoIdx(idx)}
							errors={errors}
						/>
					))}
					<div className="mt-1 flex flex-wrap gap-2">
						<Button
							type="button"
							variant="secondary"
							size="sm"
							onClick={() => adicionarItem("PRODUTO")}
						>
							<Plus aria-hidden />
							Produto do catálogo
						</Button>
						<Button
							type="button"
							variant="ghost"
							size="sm"
							onClick={() => adicionarItem("CORINGA")}
						>
							<Plus aria-hidden />
							Item personalizado
						</Button>
					</div>
					{errors.itens?.root?.message && (
						<p className="text-xs text-danger">{errors.itens.root.message}</p>
					)}
					{typeof errors.itens?.message === "string" && (
						<p className="text-xs text-danger">{errors.itens.message}</p>
					)}
				</Section>

				{/* Prazo */}
				<Section label="Prazo">
					<Input
						label="Data do prazo de entrega"
						type="date"
						{...register("data_prazo")}
					/>
				</Section>

				{/* Financeiro */}
				<Section label="Financeiro">
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						<Select
							id="pedido-forma-pagamento"
							label="Forma de pagamento"
							options={FORMA_PAGAMENTO_OPTIONS}
							{...register("forma_pagamento")}
						/>
						<Select
							id="pedido-status-pagamento"
							label="Status do pagamento"
							options={STATUS_PAGAMENTO_OPTIONS}
							{...register("status_pagamento")}
						/>
					</div>
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						<Input
							label="Sinal / entrada (R$)"
							placeholder="0,00"
							type="text"
							inputMode="decimal"
							{...register("valor_sinal")}
						/>
						<Input
							label="Desconto (R$)"
							placeholder="0,00"
							type="text"
							inputMode="decimal"
							{...register("desconto_valor")}
						/>
					</div>

					<p className="mt-1 text-xs font-semibold uppercase tracking-wide text-mid-gray">
						Custos operacionais
					</p>
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
						<Input
							label={`Taxa marketplace${taxaPct > 0 ? ` (${taxaPct}%)` : " (%)"}`}
							placeholder="0"
							type="text"
							inputMode="decimal"
							{...register("taxa_marketplace_pct")}
						/>
						<Input
							label="Custo de envio (R$)"
							placeholder="0,00"
							type="text"
							inputMode="decimal"
							{...register("custo_envio")}
						/>
						<Input
							label="Outros encargos (R$)"
							placeholder="0,00"
							type="text"
							inputMode="decimal"
							{...register("outros_encargos")}
						/>
					</div>

					{fields.length > 0 && (
						<div className="flex flex-col gap-0.5 rounded-nested bg-canvas px-4 py-3 text-sm tabular-nums">
							{/* Itens */}
							{(watchItens ?? []).map((item, idx) => {
								const qty = parseInt2(item?.quantidade) ?? 0;
								const preco = numOuNulo(item?.preco_venda_unit) ?? 0;
								const custo = numOuNulo(item?.custo_unit) ?? 0;
								const sub = preco * qty;
								const nome = item?.tipo === "PRODUTO"
									? (modelos.find(m => m.modelo_id === item?.modelo_id)?.nome?.toUpperCase() ?? `Item ${idx + 1}`)
									: (item?.descricao_custom || `Item ${idx + 1}`);
								return (
									<LinhaResumo
										key={fields[idx]?.id}
										className="text-ink/70"
										rotulo={
											<span className="text-xs">
												{nome} {qty > 1 ? `×${qty}` : ""}
												{custo > 0 && (
													<span className="ml-1 text-ink/60">(custo: {fmtBRL(custo * qty)})</span>
												)}
											</span>
										}
										valor={fmtBRL(sub)}
									/>
								);
							})}

							{/* Divisor + subtotal */}
							<LinhaResumo
								className="mt-1 border-t border-hairline pt-1 text-ink/70"
								rotulo="Subtotal"
								valor={fmtBRL(subtotal)}
							/>
							{desconto > 0 && (
								<LinhaResumo
									className="text-ink/70"
									rotulo="Desconto"
									valor={`−${fmtBRL(desconto)}`}
								/>
							)}

							{/* Total receita */}
							<LinhaResumo
								className="mt-0.5 border-t border-hairline pt-1 font-semibold text-ink"
								rotulo="Total"
								valor={fmtBRL(total)}
							/>

							{/* Custos */}
							{hasCosts && (
								<>
									<p className="mt-2 mb-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink/70">
										Custos
									</p>
									{custoProducao > 0 && (
										<LinhaResumo
											className="text-ink/70"
											rotulo="Produção"
											valor={`−${fmtBRL(custoProducao)}`}
										/>
									)}
									{taxaMarketplace > 0 && (
										<LinhaResumo
											className="text-ink/70"
											rotulo={`Taxa marketplace (${taxaPct}%)`}
											valor={`−${fmtBRL(taxaMarketplace)}`}
										/>
									)}
									{custoEnvioVal > 0 && (
										<LinhaResumo
											className="text-ink/70"
											rotulo="Custo de envio"
											valor={`−${fmtBRL(custoEnvioVal)}`}
										/>
									)}
									{outrosEncargosVal > 0 && (
										<LinhaResumo
											className="text-ink/70"
											rotulo="Outros encargos"
											valor={`−${fmtBRL(outrosEncargosVal)}`}
										/>
									)}
									<LinhaResumo
										className="mt-0.5 border-t border-hairline pt-1 font-medium text-ink"
										rotulo="Total custos"
										valor={`−${fmtBRL(totalCustos)}`}
									/>
									<LinhaResumo
										className={`mt-0.5 border-t border-hairline pt-1 font-semibold ${lucro >= 0 ? "text-ink" : "text-danger"}`}
										rotulo="Lucro estimado"
										valor={fmtBRL(lucro)}
									/>
								</>
							)}
						</div>
					)}
				</Section>

				{/* Observação */}
				<Section label="Observação">
					<textarea
						aria-label="Observação do pedido"
						className={TEXTAREA}
						rows={2}
						placeholder="Observações gerais do pedido..."
						{...register("observacao")}
					/>
				</Section>
			</form>
		</Modal>

		<ProdutoModal
			open={criarProdutoIdx !== null}
			onClose={() => setCriarProdutoIdx(null)}
			onCreated={modeloId => {
				if (criarProdutoIdx !== null) {
					handleProdutoCriado(modeloId, criarProdutoIdx);
				}
			}}
		/>
		</>
	);
}

function Section({
	label,
	children,
}: {
	readonly label: string;
	readonly children: React.ReactNode;
}) {
	return (
		<div className="flex flex-col gap-3">
			<p className="border-b border-hairline pb-1.5 text-xs font-semibold uppercase tracking-wide text-mid-gray">
				{label}
			</p>
			{children}
		</div>
	);
}

function ItemRow({
	idx,
	tipo,
	modelos,
	register,
	watchItens,
	onModeloChange,
	onRemove,
	onCriarProduto,
}: {
	readonly idx: number;
	readonly tipo: "PRODUTO" | "CORINGA";
	readonly modelos: ModeloOption[];
	readonly register: ReturnType<typeof useForm<FormValues>>["register"];
	readonly watchItens: FormValues["itens"];
	readonly onModeloChange: (idx: number, modeloId: string) => void;
	readonly onRemove: () => void;
	readonly onCriarProduto: () => void;
	readonly errors: ReturnType<typeof useForm<FormValues>>["formState"]["errors"];
}) {
	const item = watchItens?.[idx];

	return (
		<div className="flex flex-col gap-2 rounded-nested border border-hairline bg-canvas p-3">
			<div className="flex items-center justify-between gap-2">
				<span className="text-xs font-semibold uppercase tracking-wide text-ink">
					{tipo === "PRODUTO" ? "Produto do catálogo" : "Item personalizado"}
				</span>
				<button
					type="button"
					onClick={onRemove}
					aria-label="Remover item"
					className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-control text-ink/70 outline-none transition-colors hover:bg-danger/10 hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
				>
					<Trash2 aria-hidden className="size-4" />
				</button>
			</div>

			{tipo === "PRODUTO" ? (
				<div className="flex flex-col gap-1.5">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<span className={LABEL}>Produto</span>
						<button
							type="button"
							onClick={onCriarProduto}
							className="inline-flex cursor-pointer items-center gap-1 rounded-sm text-xs font-medium text-accent outline-none hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
						>
							<Plus aria-hidden className="size-3.5" />
							Criar novo produto
						</button>
					</div>
					<SearchableSelect
						placeholder="— Selecionar produto —"
						searchPlaceholder="Buscar por nome ou código..."
						options={modelos.map(m => ({
							value: m.modelo_id,
							label: m.nome.toUpperCase(),
							sublabel: m.codigo,
						}))}
						value={item?.modelo_id ?? ""}
						onChange={v => onModeloChange(idx, v)}
					/>
				</div>
			) : (
				<Input
					label="Descrição"
					placeholder="Descreva o item personalizado..."
					{...register(`itens.${idx}.descricao_custom`)}
				/>
			)}

			<div className="grid grid-cols-3 gap-2 sm:gap-3">
				<Input
					label="Qtd"
					type="number"
					min={1}
					placeholder="1"
					{...register(`itens.${idx}.quantidade`)}
				/>
				<Input
					label="Preço venda (R$)"
					type="text"
					inputMode="decimal"
					placeholder="0,00"
					{...register(`itens.${idx}.preco_venda_unit`)}
				/>
				<Input
					label="Custo unit. (R$)"
					type="text"
					inputMode="decimal"
					placeholder="0,00"
					{...register(`itens.${idx}.custo_unit`)}
				/>
			</div>

			<div className="grid grid-cols-3 gap-2 sm:gap-3">
				<Input
					label="Tempo (min)"
					type="number"
					min={0}
					placeholder="—"
					{...register(`itens.${idx}.tempo_impressao_min`)}
				/>
				<Input
					label="Peso (g)"
					type="number"
					min={0}
					placeholder="—"
					{...register(`itens.${idx}.peso_g`)}
				/>
				<Input
					label="Placas"
					type="number"
					min={1}
					placeholder="—"
					{...register(`itens.${idx}.num_placas`)}
				/>
			</div>
		</div>
	);
}
