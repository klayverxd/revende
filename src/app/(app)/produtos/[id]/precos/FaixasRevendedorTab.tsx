"use client";

import { useState } from "react";
import {
	Combobox, Badge, Button, Card, Input, useToast } from "@/components/ui";
import { fmtBRL, parseNum } from "@/lib/format";
import { salvarPrecoRevendedor } from "./actions";

export interface FaixaRevendedor {
	precoUnit: number | null;
	valorMinimo: number | null;
}

export interface RevendedorOpcao {
	revendedor_id: string;
	nome: string;
	modelo_acerto: string;
}

interface Props {
	readonly modeloId: string;
	readonly revendedores: RevendedorOpcao[];
	readonly precosPorRevendedor: Record<string, FaixaRevendedor>;
}

function numStr(v: number | null) {
	return v !== null ? v.toString() : "";
}

/** Botão de ação destrutiva discreto: sem fundo em repouso, vermelho só no texto. */
const BOTAO_PERIGO = [
	"inline-flex h-8 cursor-pointer items-center gap-2 rounded-control px-3 text-sm font-medium",
	"text-danger outline-none transition-colors duration-150 not-disabled:hover:bg-danger/10",
	"focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
	"disabled:cursor-not-allowed disabled:opacity-50",
].join(" ");

/** Campo vazio (ou sem dígito nenhum) significa "sem personalização". */
function parseVal(s: string): number | null {
	if (!/\d/.test(s)) return null;
	return parseNum(s);
}

export default function FaixasRevendedorTab({
	modeloId,
	revendedores,
	precosPorRevendedor,
}: Props) {
	const { showToast } = useToast();
	const [selectedId, setSelectedId] = useState("");
	const [unit, setUnit] = useState("");
	const [valMin, setValMin] = useState("");
	const [saving, setSaving] = useState(false);

	const selected = revendedores.find(r => r.revendedor_id === selectedId);
	const isComissao = selected?.modelo_acerto === "COMISSAO";
	const existente = selectedId
		? (precosPorRevendedor[selectedId] ?? null)
		: null;
	const temPersonalizacao = Boolean(existente);

	function handleSelect(id: string) {
		setSelectedId(id);
		const atual = precosPorRevendedor[id] ?? null;
		setUnit(numStr(atual?.precoUnit ?? null));
		setValMin(numStr(atual?.valorMinimo ?? null));
	}

	async function handleSave() {
		if (!selectedId) return;
		setSaving(true);
		try {
			const pu = isComissao ? parseVal(unit) : null;
			const vm = !isComissao ? parseVal(valMin) : null;
			await salvarPrecoRevendedor(selectedId, modeloId, pu, vm);
			showToast("Preço personalizado salvo", "success");
		} catch {
			showToast("Erro ao salvar", "error");
		} finally {
			setSaving(false);
		}
	}

	async function handleRemover() {
		if (!selectedId) return;
		setSaving(true);
		try {
			await salvarPrecoRevendedor(selectedId, modeloId, null, null);
			setUnit("");
			setValMin("");
			showToast("Personalização removida — usando preços padrão", "success");
		} catch {
			showToast("Erro ao remover", "error");
		} finally {
			setSaving(false);
		}
	}

	return (
		<div className="flex flex-col gap-4">
			<h2 className="text-base font-semibold text-ink">Preços por revendedor</h2>

			<Combobox
				label="Revendedor"
				options={revendedores.map(r => ({
					value: r.revendedor_id,
					label: r.nome,
				}))}
				placeholder="Selecione um revendedor..."
				searchPlaceholder="Buscar loja"
				value={selectedId}
				onChange={handleSelect}
			/>

			{selected && (
				<Card className="flex flex-col gap-5">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div className="flex items-center gap-2 text-sm text-mid-gray">
							Modelo de acerto:
							<Badge variant={isComissao ? "neutral" : "info"}>
								{isComissao ? "Comissão" : "Valor por produto"}
							</Badge>
						</div>
						{temPersonalizacao && (
							<button
								type="button"
								onClick={handleRemover}
								disabled={saving}
								className={BOTAO_PERIGO}
							>
								Remover personalização
							</button>
						)}
					</div>

					{!temPersonalizacao && (
						<p className="rounded-nested bg-primary-soft px-4 py-3 text-sm text-accent">
							Usando os preços padrão do produto para este revendedor.
						</p>
					)}

					{isComissao ? (
						<div className="max-w-xs">
							<Input
								label="Preço unitário (R$)"
								type="number"
								step="0.01"
								min={0}
								placeholder={
									existente?.precoUnit != null
										? numStr(existente.precoUnit)
										: "Padrão do produto"
								}
								value={unit}
								onChange={e => setUnit(e.target.value)}
							/>
						</div>
					) : (
						<div className="max-w-xs">
							<Input
								label="Valor por produto por unidade (R$)"
								type="number"
								step="0.01"
								min={0}
								placeholder="Ex: 5,00"
								value={valMin}
								onChange={e => setValMin(e.target.value)}
							/>
							<p className="mt-1 text-xs text-mid-gray">
								Valor que o revendedor deve repassar por unidade vendida.
							</p>
						</div>
					)}

					{/* Resumo dos valores efetivos */}
					{temPersonalizacao && (
						<div className="flex flex-wrap gap-6 rounded-nested bg-canvas px-4 py-3 text-sm text-ink/80">
							{isComissao ? (
								<span>
									Unitário:{" "}
									<strong className="font-medium text-ink tabular-nums">
										{fmtBRL(existente?.precoUnit ?? null)}
									</strong>
								</span>
							) : (
								<span>
									Valor por produto/un:{" "}
									<strong className="font-medium text-ink tabular-nums">
										{fmtBRL(existente?.valorMinimo ?? null)}
									</strong>
								</span>
							)}
						</div>
					)}

					<div>
						<Button onClick={handleSave} loading={saving}>
							Salvar preço personalizado
						</Button>
					</div>
				</Card>
			)}
		</div>
	);
}
