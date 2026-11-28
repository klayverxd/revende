"use client";

import { useId } from "react";

interface Option<T extends string> {
	value: T;
	label: string;
}

interface SegmentedControlProps<T extends string> {
	/** Nome do grupo para o leitor de tela. */
	label: string;
	options: readonly Option<T>[];
	value: T;
	onChange: (value: T) => void;
	className?: string;
}

/**
 * Escolha entre poucas opções exclusivas. São rádios nativos por baixo:
 * as setas do teclado trocam a opção sem nenhum código a mais.
 */
export default function SegmentedControl<T extends string>({
	label,
	options,
	value,
	onChange,
	className = "",
}: SegmentedControlProps<T>) {
	const name = useId();

	return (
		<div
			role="radiogroup"
			aria-label={label}
			className={`inline-flex rounded-control bg-canvas p-1 ${className}`}
		>
			{options.map(opt => (
				<label key={opt.value} className="min-w-0 flex-1">
					<input
						type="radio"
						name={name}
						value={opt.value}
						checked={value === opt.value}
						onChange={() => onChange(opt.value)}
						className="peer sr-only"
					/>
					<span
						className={[
							"flex h-9 cursor-pointer items-center justify-center truncate rounded-control px-3 text-sm font-medium sm:h-8",
							"text-ink/65 transition-[background-color,color,box-shadow] duration-150 hover:text-ink",
							"peer-checked:bg-paper peer-checked:text-ink peer-checked:shadow-card",
							"peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary",
						].join(" ")}
					>
						{opt.label}
					</span>
				</label>
			))}
		</div>
	);
}
