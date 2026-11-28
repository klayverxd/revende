"use client";

import { useId, type InputHTMLAttributes, type Ref } from "react";
import { CircleQuestionMark } from "lucide-react";
import { ERROR, FIELD, HINT, LABEL, describedBy } from "./field-classes";

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "className"> {
	label?: string;
	hint?: string;
	error?: string;
	/** Explicação curta num balão ao lado do rótulo. */
	tooltip?: string;
	/** Unidade mostrada dentro do campo, à direita: "g", "min", "%". */
	suffix?: string;
	/** Classes do contêiner — é aqui que se define a largura do campo. */
	className?: string;
	ref?: Ref<HTMLInputElement>;
}

/**
 * Campo de texto.
 *
 * `type="number"` vira texto com teclado numérico: o campo numérico do
 * navegador não deixa apagar nem selecionar direito no celular. Passe um
 * `step` com casa decimal ("0.01") para o teclado ter vírgula.
 */
export default function Input({
	label,
	hint,
	error,
	tooltip,
	suffix,
	id,
	className = "",
	type,
	step,
	inputMode,
	ref,
	...rest
}: InputProps) {
	const autoId = useId();
	const inputId = id ?? autoId;
	const hintId = hint && !error ? `${inputId}-dica` : undefined;
	const errorId = error ? `${inputId}-erro` : undefined;
	const tooltipId = tooltip ? `${inputId}-ajuda` : undefined;

	const numerico = type === "number";
	let modo = inputMode;
	if (numerico) modo = String(step ?? "").includes(".") ? "decimal" : "numeric";

	return (
		<div className={`flex flex-col gap-1.5 ${className}`}>
			{label && (
				<label htmlFor={inputId} className={`${LABEL} inline-flex items-center gap-1`}>
					{label}
					{rest.required && (
						<span className="text-danger" aria-hidden>
							*
						</span>
					)}
					{tooltip && (
						<span className="group relative inline-flex cursor-default items-center">
							<CircleQuestionMark
								aria-hidden
								className="size-3.5 text-mid-gray transition-colors group-hover:text-primary"
							/>
							<span
								id={tooltipId}
								role="tooltip"
								className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 w-max max-w-50 -translate-x-1/2 rounded-nested bg-ink-soft px-2.5 py-1.5 text-center text-xs leading-snug font-normal text-white opacity-0 transition-opacity group-hover:opacity-100"
							>
								{tooltip}
							</span>
						</span>
					)}
				</label>
			)}
			<div className="relative">
				<input
					ref={ref}
					id={inputId}
					type={numerico ? "text" : type}
					inputMode={modo}
					aria-invalid={error ? true : undefined}
					aria-describedby={describedBy(tooltipId, hintId, errorId)}
					className={`${FIELD} pl-3 ${suffix ? "" : "pr-3"}`}
					style={suffix ? { paddingRight: `calc(${suffix.length}ch + 1.25rem)` } : undefined}
					{...rest}
				/>
				{suffix && (
					<span
						aria-hidden
						className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-ink/60"
					>
						{suffix}
					</span>
				)}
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
