"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Modal, Button, Input, useToast } from "@/components/ui";
import { LABEL } from "@/components/ui/field-classes";
import { parseNum } from "@/lib/format";
import {
	precosDeCatalogo,
	MARKUP_ATACADO_PADRAO,
	MARKUP_VAREJO_PADRAO,
} from "@/modules/custo";
import { criarProduto, atualizarProduto } from "./actions";

/** O `Input` do sistema em forma de textarea — sem a altura fixa do campo. */
const TEXTAREA = [
	"w-full resize-none rounded-control border border-transparent bg-canvas px-3 py-2",
	"text-base text-ink placeholder:text-ink/60 sm:text-sm",
	"outline-none transition-[background-color,border-color,box-shadow] duration-150",
	"focus:border-hairline focus:bg-paper focus:ring-[3px] focus:ring-primary-ring",
	"disabled:cursor-not-allowed disabled:opacity-50",
].join(" ");

const schema = z.object({
	nome: z.string().min(1, "Nome é obrigatório"),
	codigo: z.string().optional(),
	descricao: z.string().optional(),
	custo_producao: z.string().optional(),
	estoque_minimo: z.string().optional(),
	preco_unitario: z
		.string()
		.min(1, "Preço de varejo é obrigatório")
		.refine(v => parseNum(v) > 0, "Informe um preço maior que zero"),
	preco_atacado: z.string().optional(),
	qtd_minima_atacado: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export interface ProdutoParaEditar {
	modelo_id: string;
	nome: string;
	codigo: string;
	descricao?: string | null;
	custo_producao?: number | null;
	estoque_minimo?: number | null;
	preco_unitario?: number | null;
	preco_atacado?: number | null;
	qtd_minima_atacado?: number | null;
}

export interface ProdutoInitialValues {
	nome?: string;
	custo_producao?: string;
	/**
	 * Quanto do custo por peça entra no preço sem markup (os componentes).
	 * Só a calculadora sabe; o produto nasce com o preço que a tabela dela
	 * mostrou.
	 */
	custo_repassado?: number;
}

/** Os markups da configuração, que decidem com que preço o produto nasce. */
export interface MarkupsDoProduto {
	readonly varejoPct: number;
	readonly atacadoPct: number;
}

interface ProdutoModalProps {
	readonly open: boolean;
	readonly onClose: () => void;
	readonly produto?: ProdutoParaEditar | null;
	readonly onCreated?: (modeloId: string) => void;
	readonly initialValues?: ProdutoInitialValues;
	readonly markups?: MarkupsDoProduto;
}

/** Como o campo de dinheiro guarda o número: vírgula, dois dígitos. */
function emCampo(v: number): string {
	return v.toFixed(2).replace(".", ",");
}

export default function ProdutoModal({
	open,
	onClose,
	produto,
	onCreated,
	initialValues,
	markups,
}: ProdutoModalProps) {
	const { showToast } = useToast();
	const isEdit = Boolean(produto);
	const varejoPct = markups?.varejoPct ?? MARKUP_VAREJO_PADRAO;
	const atacadoPct = markups?.atacadoPct ?? MARKUP_ATACADO_PADRAO;

	/**
	 * Enquanto ninguém mexeu nos preços, eles seguem o custo.
	 *
	 * Produto novo nascia com dois campos de preço em branco logo abaixo de
	 * um custo recém-calculado, e a conta que preenche os dois é sempre a
	 * mesma — feita de cabeça, toda vez. Ao primeiro toque num dos campos o
	 * sistema para de sugerir: dali em diante o preço é de quem vende, e
	 * nada que o usuário digitou pode ser sobrescrito por uma conta.
	 */
	const [precoTocado, setPrecoTocado] = useState(false);

	const {
		register,
		handleSubmit,
		reset,
		setValue,
		watch,
		formState: { errors, isSubmitting },
	} = useForm<FormValues>({
		resolver: zodResolver(schema),
	});

	useEffect(() => {
		if (open) {
			setPrecoTocado(false);
			const sugerido = precosDeCatalogo(
				parseNum(initialValues?.custo_producao ?? ""),
				varejoPct,
				atacadoPct,
				initialValues?.custo_repassado ?? 0
			);
			reset(
				produto
					? {
							nome: produto.nome,
							codigo: produto.codigo,
							descricao: produto.descricao ?? "",
							custo_producao: produto.custo_producao?.toString() ?? "",
							estoque_minimo: produto.estoque_minimo?.toString() ?? "0",
							preco_unitario: produto.preco_unitario?.toString() ?? "",
							preco_atacado: produto.preco_atacado?.toString() ?? "",
							qtd_minima_atacado: produto.qtd_minima_atacado?.toString() ?? "",
						}
					: {
							nome: initialValues?.nome ?? "",
							codigo: "",
							descricao: "",
							custo_producao: initialValues?.custo_producao ?? "",
							estoque_minimo: "0",
							preco_unitario: sugerido ? emCampo(sugerido.varejo) : "",
							preco_atacado: sugerido ? emCampo(sugerido.atacado) : "",
							qtd_minima_atacado: sugerido
								? String(sugerido.qtdMinimaAtacado)
								: "",
						}
			);
		}
	}, [open, produto, reset, initialValues, varejoPct, atacadoPct]);

	/**
	 * O custo digitado à mão também precifica.
	 *
	 * Vindo da calculadora o custo já chega pronto, mas quem cadastra o
	 * produto direto da tela de produtos digita o custo ali — e esperar que
	 * ele feche a conta de cabeça é exatamente o que este modal deixou de
	 * pedir.
	 */
	const custoDigitado = watch("custo_producao");
	useEffect(() => {
		if (!open || isEdit || precoTocado) return;
		// Os componentes vindos da calculadora continuam fora do markup mesmo
		// que o custo seja ajustado à mão: a argola não deixou de existir.
		const p = precosDeCatalogo(
			parseNum(custoDigitado ?? ""),
			varejoPct,
			atacadoPct,
			initialValues?.custo_repassado ?? 0
		);
		if (!p) return;
		setValue("preco_unitario", emCampo(p.varejo));
		setValue("preco_atacado", emCampo(p.atacado));
		setValue("qtd_minima_atacado", String(p.qtdMinimaAtacado));
	}, [
		open,
		isEdit,
		precoTocado,
		custoDigitado,
		varejoPct,
		atacadoPct,
		initialValues?.custo_repassado,
		setValue,
	]);

	/** Registra um campo de preço e, no primeiro toque, cala a sugestão. */
	function registrarPreco(
		campo: "preco_unitario" | "preco_atacado" | "qtd_minima_atacado"
	) {
		const r = register(campo);
		return {
			...r,
			onChange: (e: ChangeEvent<HTMLInputElement>) => {
				setPrecoTocado(true);
				return r.onChange(e);
			},
		};
	}

	const onSubmit = handleSubmit(async values => {
		try {
			const data = {
				nome: values.nome,
				codigo: values.codigo,
				descricao: values.descricao,
				custo_producao: values.custo_producao ? parseNum(values.custo_producao) : null,
				estoque_minimo: values.estoque_minimo
					? Number.parseInt(values.estoque_minimo, 10)
					: 0,
				preco_unitario: values.preco_unitario ? parseNum(values.preco_unitario) : null,
				preco_atacado: values.preco_atacado ? parseNum(values.preco_atacado) : null,
				qtd_minima_atacado: values.qtd_minima_atacado
					? Number.parseInt(values.qtd_minima_atacado, 10)
					: null,
			};
			if (isEdit && produto) {
				await atualizarProduto(produto.modelo_id, data);
				showToast("Produto atualizado com sucesso", "success");
			} else {
				const { modeloId } = await criarProduto(data);
				showToast("Produto criado com sucesso", "success");
				onCreated?.(modeloId);
			}
			onClose();
		} catch {
			showToast("Erro ao salvar produto", "error");
		}
	});

	return (
		<Modal
			open={open}
			onClose={onClose}
			title={isEdit ? "Editar produto" : "Novo produto"}
			footer={
				<>
					<Button variant="outline" onClick={onClose} type="button">
						Cancelar
					</Button>
					<Button
						variant="primary"
						type="submit"
						form="produto-form"
						loading={isSubmitting}
					>
						{isEdit ? "Salvar alterações" : "Criar produto"}
					</Button>
				</>
			}
		>
			<form
				id="produto-form"
				onSubmit={onSubmit}
				className="flex flex-col gap-4"
			>
				<Input
					label="Nome"
					placeholder="Ex: Vaso decorativo P"
					required
					error={errors.nome?.message}
					{...register("nome")}
				/>
				<Input
					label="Código"
					placeholder="Ex: M01 (gerado automaticamente se vazio)"
					error={errors.codigo?.message}
					{...register("codigo")}
				/>
				<div className="flex flex-col gap-1.5">
					<label htmlFor="produto-descricao" className={LABEL}>
						Descrição
					</label>
					<textarea
						id="produto-descricao"
						className={TEXTAREA}
						rows={3}
						placeholder="Para que serve, tamanho, variações — o que ajuda na hora de vender."
						{...register("descricao")}
					/>
				</div>
				<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
					<Input
						label="Custo de produção (R$)"
						placeholder="0,00"
						type="text"
						inputMode="decimal"
						error={errors.custo_producao?.message}
						{...register("custo_producao")}
					/>
					<Input
						label="Estoque mínimo"
						placeholder="0"
						type="number"
						min={0}
						error={errors.estoque_minimo?.message}
						{...register("estoque_minimo")}
					/>
				</div>
				<fieldset className="flex flex-col gap-3 rounded-nested border border-hairline p-3">
					<legend className="px-1 text-xs font-semibold tracking-wide text-mid-gray uppercase">
						Preços
					</legend>
					<Input
						label="Varejo — preço unitário (R$)"
						placeholder="Ex: 10,00"
						type="text"
						inputMode="decimal"
						required
						error={errors.preco_unitario?.message}
						{...registrarPreco("preco_unitario")}
					/>
					<div className="flex items-end gap-3">
						<Input
							label="Atacado — preço (R$)"
							placeholder="Ex: 7,50"
							type="text"
							inputMode="decimal"
							error={errors.preco_atacado?.message}
							className="min-w-0 flex-1"
							{...registrarPreco("preco_atacado")}
						/>
						<Input
							label="A partir de (un.)"
							placeholder="Ex: 10"
							type="number"
							min={2}
							tooltip="Quantidade mínima para o preço de atacado ser aplicado"
							error={errors.qtd_minima_atacado?.message}
							className="w-28 shrink-0"
							{...registrarPreco("qtd_minima_atacado")}
						/>
					</div>
				</fieldset>
			</form>
		</Modal>
	);
}
