"use client";

import { useId, type Ref, type SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { ERROR, FIELD, HINT, LABEL, describedBy } from "./field-classes";

export interface SelectOption {
	value: string;
	label: string;
}

interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "className"> {
	label?: string;
	hint?: string;
	error?: string;
	options: SelectOption[];
	placeholder?: string;
	/** Classes do contêiner — é aqui que se define a largura do campo. */
	className?: string;
	ref?: Ref<HTMLSelectElement>;
}

/**
 * Seleção. É o `<select>` nativo de propósito: teclado, formulário e leitor de
 * tela vêm do navegador. A lista de opções ganha o visual do `Combobox` onde o
 * navegador deixa estilizá-la (`.campo-select` no globals.css); nos outros,
 * abre a lista do sistema.
 */
export default function Select({
	label,
	hint,
	error,
	options,
	placeholder,
	id,
	className = "",
	ref,
	...rest
}: SelectProps) {
	const autoId = useId();
	const selectId = id ?? autoId;
	const hintId = hint && !error ? `${selectId}-dica` : undefined;
	const errorId = error ? `${selectId}-erro` : undefined;

	return (
		<div className={`flex flex-col gap-1.5 ${className}`}>
			{label && (
				<label htmlFor={selectId} className={LABEL}>
					{label}
					{rest.required && (
						<span className="ml-1 text-danger" aria-hidden>
							*
						</span>
					)}
				</label>
			)}
			<div className="relative">
				<select
					ref={ref}
					id={selectId}
					aria-invalid={error ? true : undefined}
					aria-describedby={describedBy(hintId, errorId)}
					className={`${FIELD} campo-select cursor-pointer appearance-none truncate pl-3 pr-9`}
					{...rest}
				>
					{/*
					 * O placeholder só é bloqueado num campo OBRIGATÓRIO, onde ele é
					 * um convite ("Selecione um revendedor") e não um valor.
					 *
					 * Num filtro ele é um valor de verdade — "Todos os tipos" — e
					 * precisa poder ser escolhido de novo. Bloqueado sempre, como
					 * estava, filtrar por PLA no estoque de filamento virava uma
					 * armadilha: não havia como voltar a ver todos.
					 */}
					{placeholder && (
						<option value="" disabled={rest.required}>
							{placeholder}
						</option>
					)}
					{options.map(opt => (
						<option key={opt.value} value={opt.value}>
							{opt.label}
						</option>
					))}
				</select>
				<ChevronDown
					aria-hidden
					className="campo-select-seta pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink/60 transition-transform duration-150"
				/>
			</div>
			{errorId && (
				<p id={errorId} className={ERROR}>
					{error}
				</p>
			)}
			{hintId && (
				<p id={hintId} className={HINT}>
					{hint}
				</p>
			)}
		</div>
	);
}
