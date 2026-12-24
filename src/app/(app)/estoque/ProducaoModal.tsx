"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { Button, Combobox, Input, Modal, useToast } from "@/components/ui";
import { LABEL } from "@/components/ui/field-classes";
import { hojeISO, parseNum } from "@/lib/format";
import { registrarProducao, criarProdutoERegistrarProducao } from "./actions";
import { mensagemDeErro } from "@/lib/mensagem-erro";

/** O `Input` do sistema em forma de textarea — sem a altura fixa do campo. */
const TEXTAREA = [
	"w-full resize-none rounded-control border border-transparent bg-canvas px-3 py-2",
	"text-base text-ink placeholder:text-ink/60 sm:text-sm",
	"outline-none transition-[background-color,border-color,box-shadow] duration-150",
	"focus:border-hairline focus:bg-paper focus:ring-[3px] focus:ring-primary-ring",
	"disabled:cursor-not-allowed disabled:opacity-50",
].join(" ");

const NOVO_MODELO = "__novo__";

const schema = z
	.object({
		modelo_id: z.string().min(1, "Selecione um produto"),
		quantidade: z.string().min(1, "Quantidade obrigatória"),
		data_producao: z.string().min(1, "Data obrigatória"),
		observacao: z.string().optional(),
		novo_nome: z.string().optional(),
		novo_codigo: z.string().optional(),
		novo_custo_producao: z.string().optional(),
		novo_estoque_minimo: z.string().optional(),
	})
	.superRefine((val, ctx) => {
		if (val.modelo_id === NOVO_MODELO && !val.novo_nome?.trim()) {
			ctx.addIssue({
				code: "custom",
				message: "Nome do produto é obrigatório",
				path: ["novo_nome"],
			});
		}
	});

type FormValues = z.infer<typeof schema>;

interface ModeloOption {
	modelo_id: string;
	nome: string;
	codigo: string | null;
	custo_producao: number | null;
}

interface Props {
	readonly open: boolean;
	readonly onClose: () => void;
	readonly modelos: ModeloOption[];
}

export default function ProducaoModal({ open, onClose, modelos }: Props) {
	const { showToast } = useToast();
	const router = useRouter();
	const [loading, setLoading] = useState(false);

	const modeloOptions = useMemo(
		() => [
			{ value: NOVO_MODELO, label: "Criar novo produto" },
			...modelos.map(m => ({
				value: m.modelo_id,
				label: m.codigo ? `${m.codigo} - ${m.nome}` : m.nome,
			})),
		],
		[modelos]
	);

	const {
		register,
		handleSubmit,
		reset,
		watch,
		setValue,
		formState: { errors },
	} = useForm<FormValues>({
		resolver: zodResolver(schema),
		defaultValues: {
			modelo_id: "",
			quantidade: "",
			data_producao: hojeISO(),
			observacao: "",
			novo_nome: "",
			novo_codigo: "",
			novo_custo_producao: "",
			novo_estoque_minimo: "0",
		},
	});

	const modeloId = watch("modelo_id");
	const isNovo = modeloId === NOVO_MODELO;

	useEffect(() => {
		if (!open) return;
		reset({
			modelo_id: "",
			quantidade: "",
			data_producao: hojeISO(),
			observacao: "",
			novo_nome: "",
			novo_codigo: "",
			novo_custo_producao: "",
			novo_estoque_minimo: "0",
		});
	}, [open, reset]);

	const onSubmit = handleSubmit(async values => {
		const quantidade = Number.parseInt(values.quantidade, 10);

		if (!Number.isFinite(quantidade) || quantidade <= 0) {
			showToast("Quantidade inválida", "error");
			return;
		}

		setLoading(true);
		try {
			if (values.modelo_id === NOVO_MODELO) {
				await criarProdutoERegistrarProducao({
					produto: {
						nome: values.novo_nome!.trim(),
						codigo: values.novo_codigo || undefined,
						custo_producao: values.novo_custo_producao
							? parseNum(values.novo_custo_producao)
							: null,
						estoque_minimo: values.novo_estoque_minimo
							? Number.parseInt(values.novo_estoque_minimo, 10)
							: 0,
					},
					producao: {
						quantidade,
						data_producao: values.data_producao,
						observacao: values.observacao || undefined,
					},
				});
				showToast("Produto criado e produção registrada", "success");
			} else {
				await registrarProducao({
					modelo_id: values.modelo_id,
					quantidade,
					data_producao: values.data_producao,
					observacao: values.observacao || undefined,
				});
				showToast("Produção registrada", "success");
			}
			onClose();
			router.refresh();
		} catch (err) {
			showToast(
				mensagemDeErro(err, "Erro ao registrar produção"),
				"error"
			);
		} finally {
			setLoading(false);
		}
	});

	return (
		<Modal
			open={open}
			onClose={onClose}
			title="Registrar produção"
			footer={
				<>
					<Button variant="outline" onClick={onClose}>
						Cancelar
					</Button>
					<Button type="submit" form="producao-form" loading={loading}>
						Salvar
					</Button>
				</>
			}
		>
			<form
				id="producao-form"
				onSubmit={onSubmit}
				className="flex flex-col gap-3"
			>
				<Combobox
					label="Produto"
					required
					options={modeloOptions}
					placeholder="Selecione um produto"
					searchPlaceholder="Buscar por nome ou código"
					error={errors.modelo_id?.message}
					value={modeloId}
					onChange={v => setValue("modelo_id", v, { shouldValidate: true })}
				/>

				{isNovo && (
					<fieldset className="flex flex-col gap-3 rounded-nested bg-primary-soft px-3 py-3">
						<legend className="px-1 text-xs font-semibold tracking-wide text-accent uppercase">
							Novo produto
						</legend>
						<Input
							label="Nome"
							required
							placeholder="Ex: Chaveiro coração"
							error={errors.novo_nome?.message}
							{...register("novo_nome")}
						/>
						<div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
							<Input
								label="Código (opcional)"
								placeholder="Ex: M10"
								{...register("novo_codigo")}
							/>
							<Input
								label="Estoque mínimo"
								type="number"
								min={0}
								{...register("novo_estoque_minimo")}
							/>
						</div>
						<Input
							label="Custo de produção (R$)"
							type="number"
							step="0.01"
							min={0}
							placeholder="0,00"
							{...register("novo_custo_producao")}
						/>
					</fieldset>
				)}

				<Input
					label="Quantidade"
					type="number"
					required
					min={1}
					error={errors.quantidade?.message}
					{...register("quantidade")}
				/>
				<Input
					label="Data da produção"
					type="date"
					required
					error={errors.data_producao?.message}
					{...register("data_producao")}
				/>
				<div className="flex flex-col gap-1.5">
					<label className={LABEL} htmlFor="obs">
						Observação
					</label>
					<textarea
						id="obs"
						rows={3}
						className={TEXTAREA}
						placeholder="Detalhes da produção (opcional)"
						{...register("observacao")}
					/>
				</div>
			</form>
		</Modal>
	);
}
