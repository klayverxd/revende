"use client";

import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button, Card, Input, SegmentedControl, useToast } from "@/components/ui";
import { fmtBRL } from "@/lib/format";
import { atualizarRevendedor, aplicarValorMinimoPadrao } from "../../actions";
import { mensagemDeErro } from "@/lib/mensagem-erro";

const schema = z.object({
	nome: z.string().min(1, "Nome obrigatório"),
	telefone: z.string().optional(),
	email: z.string().optional(),
	endereco: z.string().optional(),
	modelo_acerto: z.enum(["COMISSAO", "VALOR_MINIMO"]),
	comissao_fixa: z.string().optional(),
	comissao_pct: z.string().optional(),
	valor_minimo_padrao: z.string().optional(),
	aplicar_todos: z.boolean().optional(),
	sobrescrever: z.boolean().optional(),
});
type FormValues = z.infer<typeof schema>;

export interface RevendedorCadastro {
	revendedor_id: string;
	nome: string;
	telefone: string | null;
	email: string | null;
	endereco: string | null;
	modelo_acerto: "COMISSAO" | "VALOR_MINIMO";
	comissao_fixa: number | null;
	comissao_pct: number | null;
	valor_minimo_padrao: number | null;
}

export default function CadastroRevendedorForm({ revendedor }: { revendedor: RevendedorCadastro }) {
	const { showToast } = useToast();

	const {
		register,
		handleSubmit,
		reset,
		control,
		setValue,
		formState: { errors, isSubmitting, isDirty },
	} = useForm<FormValues>({
		resolver: zodResolver(schema),
		defaultValues: {
			nome: revendedor.nome,
			telefone: revendedor.telefone ?? "",
			email: revendedor.email ?? "",
			endereco: revendedor.endereco ?? "",
			modelo_acerto: revendedor.modelo_acerto,
			comissao_fixa: String(revendedor.comissao_fixa ?? 0),
			comissao_pct: String(Math.round((revendedor.comissao_pct ?? 0) * 100 * 100) / 100),
			valor_minimo_padrao: revendedor.valor_minimo_padrao ? String(revendedor.valor_minimo_padrao) : "",
			aplicar_todos: false,
			sobrescrever: false,
		},
	});

	const modeloAcerto = useWatch({ control, name: "modelo_acerto" });
	const comissaoFixa = useWatch({ control, name: "comissao_fixa" });
	const comissaoPct = useWatch({ control, name: "comissao_pct" });
	const valorMinimoPadrao = useWatch({ control, name: "valor_minimo_padrao" });
	const aplicarTodos = useWatch({ control, name: "aplicar_todos" });

	const exemploVenda = 100;
	const fixaNum = parseFloat((comissaoFixa ?? "0").replace(",", ".")) || 0;
	const pctNum = parseFloat((comissaoPct ?? "0").replace(",", ".")) || 0;
	const comissaoCalc = fixaNum + (exemploVenda * pctNum) / 100;
	const voceRecebe = exemploVenda - comissaoCalc;

	// Reset form when server data changes (after revalidation)
	useEffect(() => {
		reset({
			nome: revendedor.nome,
			telefone: revendedor.telefone ?? "",
			email: revendedor.email ?? "",
			endereco: revendedor.endereco ?? "",
			modelo_acerto: revendedor.modelo_acerto,
			comissao_fixa: String(revendedor.comissao_fixa ?? 0),
			comissao_pct: String(Math.round((revendedor.comissao_pct ?? 0) * 100 * 100) / 100),
			valor_minimo_padrao: revendedor.valor_minimo_padrao ? String(revendedor.valor_minimo_padrao) : "",
			aplicar_todos: false,
			sobrescrever: false,
		});
	}, [revendedor, reset]);

	const onSubmit = handleSubmit(async values => {
		const valorMinimo = values.valor_minimo_padrao
			? parseFloat(values.valor_minimo_padrao.replace(",", ".")) || null
			: null;

		try {
			await atualizarRevendedor(revendedor.revendedor_id, {
				nome: values.nome,
				telefone: values.telefone || undefined,
				email: values.email || undefined,
				endereco: values.endereco || undefined,
				modelo_acerto: values.modelo_acerto,
				comissao_fixa:
					values.modelo_acerto === "COMISSAO"
						? parseFloat((values.comissao_fixa ?? "0").replace(",", ".")) || 0
						: 0,
				comissao_pct:
					values.modelo_acerto === "COMISSAO"
						? (parseFloat((values.comissao_pct ?? "0").replace(",", ".")) || 0) / 100
						: 0,
				valor_minimo_padrao:
					values.modelo_acerto === "VALOR_MINIMO" ? valorMinimo : null,
			});

			if (values.modelo_acerto === "VALOR_MINIMO" && valorMinimo && values.aplicar_todos) {
				await aplicarValorMinimoPadrao(revendedor.revendedor_id, valorMinimo, values.sobrescrever ?? false);
			}

			showToast("Cadastro atualizado", "success");
		} catch (err) {
			showToast(mensagemDeErro(err, "Erro ao salvar"), "error");
		}
	});

	return (
		<form onSubmit={onSubmit} className="flex max-w-lg flex-col gap-4">
			<Card title="Dados básicos" className="flex flex-col gap-4">
				<Input
					label="Nome"
					required
					error={errors.nome?.message}
					{...register("nome")}
				/>
				<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
					<Input
						label="Telefone"
						placeholder="(11) 99999-9999"
						{...register("telefone")}
					/>
					<Input
						label="E-mail"
						type="email"
						placeholder="email@exemplo.com"
						error={errors.email?.message}
						{...register("email")}
					/>
				</div>
				<Input
					label="Endereço"
					placeholder="Rua, número, bairro..."
					{...register("endereco")}
				/>
			</Card>

			<Card title="Modelo de acerto" className="flex flex-col gap-4">
				<SegmentedControl<"COMISSAO" | "VALOR_MINIMO">
					label="Modelo de acerto"
					value={modeloAcerto}
					onChange={valor => setValue("modelo_acerto", valor, { shouldDirty: true })}
					className="w-full"
					options={[
						{ value: "COMISSAO", label: "Comissão" },
						{ value: "VALOR_MINIMO", label: "Valor por produto" },
					]}
				/>

				{modeloAcerto === "COMISSAO" ? (
					<div className="flex flex-col gap-3">
						<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
							<Input
								label="Comissão fixa (R$)"
								type="number"
								step="0.01"
								min={0}
								placeholder="0,00"
								{...register("comissao_fixa")}
							/>
							<Input
								label="Comissão (%)"
								type="number"
								step="0.1"
								min={0}
								max={100}
								placeholder="0"
								{...register("comissao_pct")}
							/>
						</div>
						<p className="rounded-nested bg-canvas px-3 py-2 text-sm text-ink/75">
							Em uma venda de{" "}
							<span className="font-semibold text-ink">{fmtBRL(exemploVenda)}</span>, o
							revendedor recebe{" "}
							<span className="font-semibold text-ink">{fmtBRL(comissaoCalc)}</span> e você
							recebe{" "}
							<span className="font-semibold text-ink">{fmtBRL(Math.max(0, voceRecebe))}</span>
						</p>
					</div>
				) : (
					<div className="flex flex-col gap-3">
						<Input
							label="Valor por produto padrão por unidade (R$)"
							type="number"
							step="0.01"
							min={0}
							placeholder="Ex: 12,00"
							hint="Será aplicado como base para todos os produtos"
							{...register("valor_minimo_padrao")}
						/>
						{valorMinimoPadrao && (
							<div className="flex flex-col gap-2 rounded-nested bg-canvas px-3 py-2">
								<label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-ink/75">
									<input
										type="checkbox"
										className="size-4 rounded-sm border-hairline accent-primary"
										{...register("aplicar_todos")}
									/>
									Aplicar este valor a todos os produtos agora
								</label>
								{aplicarTodos && (
									<label className="ml-6 flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-ink/75">
										<input
											type="checkbox"
											className="size-4 rounded-sm border-hairline accent-primary"
											{...register("sobrescrever")}
										/>
										Sobrescrever preços já personalizados
									</label>
								)}
							</div>
						)}
					</div>
				)}
			</Card>

			<div className="flex justify-end">
				<Button type="submit" loading={isSubmitting} disabled={!isDirty}>
					Salvar alterações
				</Button>
			</div>
		</form>
	);
}
