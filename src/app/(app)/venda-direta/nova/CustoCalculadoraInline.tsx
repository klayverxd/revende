"use client";

import { useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import { Button, Input, SegmentedControl, Select } from "@/components/ui";
import { LABEL } from "@/components/ui/field-classes";
import { fmtBRL, fmtQtd, parseNum } from "@/lib/format";
import {
	BASE_FALHAS,
	calcularCusto,
	normalizarQuantidade,
	precoPorPeca,
} from "@/modules/custo";

export interface EquipamentoConfig {
	equipamento_id: string;
	nome: string;
	potencia_watts: number;
	depreciacao_hora: number;
}

export interface MateriaPrimaConfig {
	materia_prima_id: string;
	nome: string;
	preco_por_unidade: number;
	unidade_medida: string;
}

export interface ConfigCalculadora {
	equipamentos: EquipamentoConfig[];
	materias: MateriaPrimaConfig[];
	preco_kwh: number;
	pct_falhas_padrao: number;
}

interface Props {
	config: ConfigCalculadora;
	quantidade: number;
	onUsarPreco: (preco: number) => void;
}

interface MateriaSelecionada {
	uid: string;
	materia_prima_id: string;
	quantidade: string;
}

function uid() {
	return `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

const MARGENS = [50, 100, 150, 200, 300];

const MARGEM_OPTIONS = MARGENS.map(m => ({ value: String(m), label: `${m}%` }));

export default function CustoCalculadoraInline({ config, quantidade, onUsarPreco }: Props) {
	const [equipId, setEquipId] = useState(config.equipamentos[0]?.equipamento_id ?? "");
	const [horas, setHoras] = useState("0");
	const [minutos, setMinutos] = useState("30");
	const [pctFalhas, setPctFalhas] = useState(String(config.pct_falhas_padrao));
	const [materias, setMaterias] = useState<MateriaSelecionada[]>([]);
	const [margem, setMargem] = useState(100);

	const equip = config.equipamentos.find(e => e.equipamento_id === equipId) ?? null;

	function addMateria() {
		const primeira = config.materias[0];
		if (!primeira) return;
		setMaterias(prev => [
			...prev,
			{ uid: uid(), materia_prima_id: primeira.materia_prima_id, quantidade: "1" },
		]);
	}

	function removeMateria(u: string) {
		setMaterias(prev => prev.filter(m => m.uid !== u));
	}

	function updateMateria(u: string, field: "materia_prima_id" | "quantidade", value: string) {
		setMaterias(prev => prev.map(m => (m.uid === u ? { ...m, [field]: value } : m)));
	}

	/**
	 * A conta é a do motor único (`@/modules/custo`), a mesma da calculadora.
	 *
	 * Antes esta tela tinha a sua própria, e elas não concordavam: aqui a
	 * quantidade digitada era multiplicada pelo preço SEM converter unidade,
	 * então 70 g de um PLA cobrado por kg davam R$7.350 em vez de R$7,35. A
	 * calculadora convertia; esta não.
	 */
	const custo = useMemo(() => {
		if (!equip) return null;

		const tempoHoras =
			Math.max(0, Number.parseFloat(horas) || 0) +
			Math.max(0, Number.parseFloat(minutos) || 0) / 60;

		return calcularCusto({
			placas: [
				{
					horas: tempoHoras,
					materiais: materias.map(m => {
						const mp = config.materias.find(x => x.materia_prima_id === m.materia_prima_id);
						return {
							quantidade: normalizarQuantidade(
								parseNum(m.quantidade),
								mp?.unidade_medida,
							),
							precoPorUnidade: mp?.preco_por_unidade ?? 0,
						};
					}),
				},
			],
			unidades: Math.max(1, quantidade),
			potenciaWatts: equip.potencia_watts,
			depreciacaoHora: equip.depreciacao_hora,
			precoKwh: config.preco_kwh,
			pctFalhas: Math.max(0, parseNum(pctFalhas)) / 100,
			baseFalhas: BASE_FALHAS,
		});
	}, [equip, horas, minutos, config, materias, pctFalhas, quantidade]);

	// Sem `toFixed` no meio: arredondar só na apresentação é regra da skill, e
	// aqui o valor arredondado ia direto para o campo de preço da venda.
	const precoSugerido = custo ? precoPorPeca(custo, margem).preco : 0;

	if (config.equipamentos.length === 0) {
		return (
			<p className="flex items-start gap-2 rounded-nested bg-canvas px-3 py-2 text-xs text-ink">
				<span aria-hidden className="mt-1.5 size-1.5 shrink-0 rounded-full bg-warning" />
				<span>
					Nenhum equipamento cadastrado. Configure em <strong>Calculadora</strong> antes de
					usar.
				</span>
			</p>
		);
	}

	const linhasCusto: { rotulo: string; valor: number }[] = custo
		? [
				{ rotulo: "Energia", valor: custo.lote.energia },
				{ rotulo: "Materiais", valor: custo.lote.material },
				{ rotulo: "Depreciação", valor: custo.lote.depreciacao },
				{ rotulo: `Falhas (${pctFalhas}%)`, valor: custo.lote.falhas },
			]
		: [];

	return (
		<div className="flex flex-col gap-3 rounded-nested border border-hairline bg-paper p-3">
			<Select
				label="Equipamento"
				options={config.equipamentos.map(e => ({
					value: e.equipamento_id,
					label: e.nome,
				}))}
				value={equipId}
				onChange={e => setEquipId(e.target.value)}
			/>

			{/* Tempo */}
			<div className="grid grid-cols-2 gap-2">
				<Input
					label="Horas"
					type="number"
					min={0}
					suffix="h"
					value={horas}
					onChange={e => setHoras(e.target.value)}
				/>
				<Input
					label="Minutos"
					type="number"
					min={0}
					max={59}
					suffix="min"
					value={minutos}
					onChange={e => setMinutos(e.target.value)}
				/>
			</div>

			{/* Matérias-primas */}
			<div className="flex flex-col gap-2">
				<div className="flex items-center justify-between gap-2">
					<span className={LABEL}>Matérias-primas</span>
					<Button variant="ghost" size="sm" onClick={addMateria}>
						<Plus aria-hidden />
						Adicionar
					</Button>
				</div>
				{materias.length === 0 && (
					<p className="text-xs text-mid-gray">Nenhuma matéria-prima adicionada.</p>
				)}
				{materias.map(m => {
					const mp = config.materias.find(x => x.materia_prima_id === m.materia_prima_id);
					return (
						<div key={m.uid} className="flex items-center gap-2">
							<Select
								aria-label="Matéria-prima"
								options={config.materias.map(x => ({
									value: x.materia_prima_id,
									label: x.nome,
								}))}
								value={m.materia_prima_id}
								onChange={e => updateMateria(m.uid, "materia_prima_id", e.target.value)}
								className="min-w-0 flex-1"
							/>
							<Input
								aria-label="Quantidade"
								type="number"
								min={0}
								step="0.01"
								value={m.quantidade}
								onChange={e => updateMateria(m.uid, "quantidade", e.target.value)}
								className="w-24 shrink-0"
							/>
							<span className="w-8 shrink-0 text-xs text-mid-gray">
								{mp?.unidade_medida ?? ""}
							</span>
							<button
								type="button"
								onClick={() => removeMateria(m.uid)}
								aria-label="Remover matéria-prima"
								className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-control text-mid-gray transition-colors duration-150 outline-none hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
							>
								<X className="size-4" aria-hidden />
							</button>
						</div>
					);
				})}
			</div>

			{/* % Falhas */}
			<Input
				label="Falhas / desperdício"
				type="number"
				min={0}
				max={100}
				step="0.1"
				suffix="%"
				value={pctFalhas}
				onChange={e => setPctFalhas(e.target.value)}
			/>

			{/* Resultado */}
			{custo && (
				<dl className="rounded-nested bg-canvas px-3 py-2 text-xs">
					{linhasCusto.map(linha => (
						<div
							key={linha.rotulo}
							className="flex items-baseline justify-between gap-3 py-1 text-ink/70"
						>
							<dt>{linha.rotulo}</dt>
							<dd className="tabular-nums">{fmtBRL(linha.valor)}</dd>
						</div>
					))}
					<div className="mt-1 flex items-baseline justify-between gap-3 border-t border-hairline pt-2 font-semibold text-ink">
						<dt>Custo total ({fmtQtd(quantidade)} un.)</dt>
						<dd className="tabular-nums">{fmtBRL(custo.lote.total)}</dd>
					</div>
					<div className="flex items-baseline justify-between gap-3 pt-1 font-semibold text-accent">
						<dt>Custo por unidade</dt>
						<dd className="tabular-nums">{fmtBRL(custo.unidade.total)}</dd>
					</div>
				</dl>
			)}

			{/* Margem e preço sugerido */}
			{custo && custo.unidade.total > 0 && (
				<div className="flex flex-col gap-2">
					<div className="flex flex-col gap-1.5">
						<span className={LABEL}>Margem de lucro</span>
						<SegmentedControl
							label="Margem de lucro"
							options={MARGEM_OPTIONS}
							value={String(margem)}
							onChange={v => setMargem(Number(v))}
						/>
					</div>
					<div className="flex flex-wrap items-center justify-between gap-2 rounded-nested bg-primary-soft px-3 py-2">
						<span className="text-sm text-accent">
							Preço sugerido:{" "}
							<strong className="font-semibold tabular-nums">{fmtBRL(precoSugerido)}</strong>
						</span>
						<Button size="sm" onClick={() => onUsarPreco(precoSugerido)}>
							Usar este preço
						</Button>
					</div>
				</div>
			)}
		</div>
	);
}
