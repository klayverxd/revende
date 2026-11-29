"use client";

import { AnimatePresence, motion } from "motion/react";
import { Plus, X } from "lucide-react";
import { Button, Input, Select } from "@/components/ui";
import { LABEL } from "@/components/ui/field-classes";
import { fmtBRL } from "@/lib/format";
import type { LinhaEtapa, LinhaInsumo } from "@/modules/calculadora/acabamento";
import type {
	EmbalagemCadastrada,
	InsumoCadastrado,
	TipoMaoDeObra,
} from "@/lib/queries/calculadora";

/**
 * O que acontece depois que a impressora para: tirar suporte, lixar, pintar,
 * montar, embalar — mais os insumos que não são impressos (argola, ímã, LED)
 * e a modelagem.
 *
 * Existe porque o custo por peça ignorava tudo isto, e é aqui que está a
 * maior parte do tempo de uma peça. Uma peça de R$0,86 de filamento que leva
 * 9 minutos de acabamento custa R$3,86.
 */

interface Props {
	readonly tipos: readonly TipoMaoDeObra[];
	readonly insumosCadastrados: readonly InsumoCadastrado[];
	readonly embalagens: readonly EmbalagemCadastrada[];

	readonly etapas: readonly LinhaEtapa[];
	readonly onEtapas: (fn: (prev: readonly LinhaEtapa[]) => LinhaEtapa[]) => void;

	readonly insumos: readonly LinhaInsumo[];
	readonly onInsumos: (fn: (prev: readonly LinhaInsumo[]) => LinhaInsumo[]) => void;

	readonly embalagemId: string;
	readonly onEmbalagem: (id: string) => void;

	readonly modelagemHoras: string;
	readonly onModelagemHoras: (v: string) => void;
	readonly modelagemValorHora: string;
	readonly onModelagemValorHora: (v: string) => void;

	/** Quantas peças saem do lote — a modelagem é rateada por elas. */
	readonly unidades: number;
	/** Já calculados pelo motor, por peça. */
	readonly custoMaoDeObra: number;
	readonly custoInsumos: number;
	readonly custoEmbalagem: number;
	readonly custoModelagem: number;
}

const GRADE = "grid grid-cols-[minmax(0,1fr)_7rem_2.25rem] items-end gap-2";

export default function SecaoAcabamento({
	tipos,
	insumosCadastrados,
	embalagens,
	etapas,
	onEtapas,
	insumos,
	onInsumos,
	embalagemId,
	onEmbalagem,
	modelagemHoras,
	onModelagemHoras,
	modelagemValorHora,
	onModelagemValorHora,
	unidades,
	custoMaoDeObra,
	custoInsumos,
	custoEmbalagem,
	custoModelagem,
}: Props) {
	const semCadastro = tipos.length === 0 && insumosCadastrados.length === 0;
	const total = custoMaoDeObra + custoInsumos + custoEmbalagem + custoModelagem;

	return (
		<div className="flex flex-col gap-6">
			{semCadastro && (
				<p className="rounded-nested bg-canvas px-4 py-3 text-sm text-ink/75">
					Cadastre as etapas de acabamento e os insumos em Configurar custos para somá-los
					ao custo da peça.
				</p>
			)}

			{/* ── Mão de obra ─────────────────────────────────────────────── */}
			{tipos.length > 0 && (
				<section>
					<div className="flex items-baseline justify-between gap-3">
						<h3 className="text-sm font-medium text-ink">Mão de obra, por peça</h3>
						{custoMaoDeObra > 0 && (
							<span className="text-sm text-ink/75 tabular-nums">
								{fmtBRL(custoMaoDeObra)}/peça
							</span>
						)}
					</div>

					<ul className="mt-3 flex flex-col gap-2">
						<AnimatePresence initial={false} mode="popLayout">
							{etapas.map((linha, idx) => {
								const tipo = tipos.find(t => t.tipo_id === linha.tipoId);
								return (
									<motion.li
										key={linha.id}
										layout
										initial={{ opacity: 0, y: -4 }}
										animate={{ opacity: 1, y: 0 }}
										exit={{ opacity: 0 }}
										transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
										className={GRADE}
									>
										<Select
											aria-label={`Etapa ${idx + 1}`}
											value={linha.tipoId}
											onChange={e =>
												onEtapas(prev =>
													prev.map(l =>
														l.id === linha.id ? { ...l, tipoId: e.target.value } : l,
													),
												)
											}
											options={[
												{ value: "", label: "Escolha a etapa" },
												...tipos.map(t => ({
													value: t.tipo_id,
													label: `${t.nome} · ${fmtBRL(t.valor_hora)}/h`,
												})),
											]}
											hint={
												tipo
													? `${fmtBRL(tipo.valor_hora)} por hora`
													: undefined
											}
										/>
										<Input
											aria-label={`Minutos da etapa ${idx + 1}`}
											type="number"
											suffix="min"
											value={linha.minutos}
											onChange={e =>
												onEtapas(prev =>
													prev.map(l =>
														l.id === linha.id ? { ...l, minutos: e.target.value } : l,
													),
												)
											}
										/>
										<button
											type="button"
											onClick={() => onEtapas(prev => prev.filter(l => l.id !== linha.id))}
											aria-label={`Remover etapa ${idx + 1}`}
											className="grid size-9 cursor-pointer place-items-center rounded-control text-mid-gray transition-colors duration-150 outline-none hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-primary"
										>
											<X className="size-4" aria-hidden />
										</button>
									</motion.li>
								);
							})}
						</AnimatePresence>
					</ul>

					<Button
						variant="outline"
						size="sm"
						className="mt-3"
						onClick={() =>
							onEtapas(prev => [
								...prev,
								{ id: globalThis.crypto.randomUUID(), tipoId: "", minutos: "0" },
							])
						}
					>
						<Plus aria-hidden />
						Adicionar etapa
					</Button>
				</section>
			)}

			{/* ── Insumos ─────────────────────────────────────────────────── */}
			{insumosCadastrados.length > 0 && (
				<section className="border-t border-hairline pt-5">
					<div className="flex items-baseline justify-between gap-3">
						<h3 className="text-sm font-medium text-ink">Insumos, por peça</h3>
						{custoInsumos > 0 && (
							<span className="text-sm text-ink/75 tabular-nums">
								{fmtBRL(custoInsumos)}/peça
							</span>
						)}
					</div>
					<p className="mt-0.5 text-sm text-mid-gray">
						O que entra na peça e não é impresso: argola, corrente, ímã, LED.
					</p>

					<ul className="mt-3 flex flex-col gap-2">
						<AnimatePresence initial={false} mode="popLayout">
							{insumos.map((linha, idx) => (
								<motion.li
									key={linha.id}
									layout
									initial={{ opacity: 0, y: -4 }}
									animate={{ opacity: 1, y: 0 }}
									exit={{ opacity: 0 }}
									transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
									className={GRADE}
								>
									<Select
										aria-label={`Insumo ${idx + 1}`}
										value={linha.insumoId}
										onChange={e =>
											onInsumos(prev =>
												prev.map(l =>
													l.id === linha.id ? { ...l, insumoId: e.target.value } : l,
												),
											)
										}
										options={[
											{ value: "", label: "Escolha o insumo" },
											...insumosCadastrados.map(i => ({
												value: i.insumo_id,
												label: `${i.nome} · ${fmtBRL(i.custo_unitario)}`,
											})),
										]}
									/>
									<Input
										aria-label={`Quantidade do insumo ${idx + 1}`}
										type="number"
										step="0.5"
										value={linha.quantidade}
										onChange={e =>
											onInsumos(prev =>
												prev.map(l =>
													l.id === linha.id ? { ...l, quantidade: e.target.value } : l,
												),
											)
										}
									/>
									<button
										type="button"
										onClick={() => onInsumos(prev => prev.filter(l => l.id !== linha.id))}
										aria-label={`Remover insumo ${idx + 1}`}
										className="grid size-9 cursor-pointer place-items-center rounded-control text-mid-gray transition-colors duration-150 outline-none hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-primary"
									>
										<X className="size-4" aria-hidden />
									</button>
								</motion.li>
							))}
						</AnimatePresence>
					</ul>

					<Button
						variant="outline"
						size="sm"
						className="mt-3"
						onClick={() =>
							onInsumos(prev => [
								...prev,
								{ id: globalThis.crypto.randomUUID(), insumoId: "", quantidade: "1" },
							])
						}
					>
						<Plus aria-hidden />
						Adicionar insumo
					</Button>
				</section>
			)}

			{/* ── Embalagem e modelagem ───────────────────────────────────── */}
			<section className="grid grid-cols-1 gap-4 border-t border-hairline pt-5 @lg:grid-cols-2">
				{embalagens.length > 0 && (
					<Select
						label="Embalagem"
						value={embalagemId}
						onChange={e => onEmbalagem(e.target.value)}
						hint={custoEmbalagem > 0 ? `${fmtBRL(custoEmbalagem)} por peça` : undefined}
						options={[
							{ value: "", label: "Sem embalagem" },
							...embalagens.map(e => ({
								value: e.embalagem_id,
								label: `${e.nome} · ${fmtBRL(e.custo)}`,
							})),
						]}
					/>
				)}

				<fieldset className="flex flex-col gap-1.5 @lg:col-span-2">
					<legend className={`${LABEL} mb-1.5`}>Modelagem deste produto</legend>
					<div className="grid grid-cols-2 gap-2">
						<Input
							aria-label="Horas de modelagem"
							type="number"
							step="0.5"
							suffix="h"
							value={modelagemHoras}
							onChange={e => onModelagemHoras(e.target.value)}
						/>
						<Input
							aria-label="Valor da hora de modelagem"
							type="number"
							step="1"
							suffix="R$/h"
							value={modelagemValorHora}
							onChange={e => onModelagemValorHora(e.target.value)}
						/>
					</div>
					<p className="text-sm text-mid-gray">
						{custoModelagem > 0 ? (
							<>
								Rateada pelas {unidades} peças do lote:{" "}
								<strong className="font-medium text-ink">
									{fmtBRL(custoModelagem)}
								</strong>{" "}
								por peça. Num lote maior ela dilui.
							</>
						) : (
							"É o único trabalho que não é por peça: modelar uma vez serve o lote inteiro."
						)}
					</p>
				</fieldset>
			</section>

			{total > 0 && (
				<p className="rounded-nested bg-canvas px-4 py-3 text-sm text-ink">
					Acabamento soma{" "}
					<strong className="font-semibold tabular-nums">{fmtBRL(total)}</strong> por peça —
					já incluído no custo ao lado.
				</p>
			)}
		</div>
	);
}
