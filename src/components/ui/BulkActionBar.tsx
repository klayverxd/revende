"use client";

import { buttonClasses } from "./button-classes";

interface BulkActionBarProps {
	readonly selectedCount: number;
	readonly onDelete?: () => void;
	readonly onActivate?: () => void;
	readonly onDeactivate?: () => void;
	readonly onClear: () => void;
}

export default function BulkActionBar({
	selectedCount,
	onDelete,
	onActivate,
	onDeactivate,
	onClear,
}: Readonly<BulkActionBarProps>) {
	if (selectedCount === 0) return null;

	return (
		<div
			role="status"
			className="flex flex-wrap items-center gap-3 rounded-control border border-hairline bg-primary-soft px-4 py-2.5 motion-safe:animate-[slideDown_0.15s_ease-out]"
		>
			<span className="text-sm font-medium text-primary">
				{selectedCount} {selectedCount === 1 ? "item selecionado" : "itens selecionados"}
			</span>

			<div className="ml-auto flex items-center gap-2">
				{onActivate && (
					<button
						type="button"
						onClick={onActivate}
						className={buttonClasses({ variant: "outline", size: "sm" })}
					>
						Ativar
					</button>
				)}
				{onDeactivate && (
					<button
						type="button"
						onClick={onDeactivate}
						className={buttonClasses({ variant: "outline", size: "sm" })}
					>
						Desativar
					</button>
				)}
				{onDelete && (
					<button
						type="button"
						onClick={onDelete}
						className={buttonClasses({ variant: "danger", size: "sm" })}
					>
						Excluir
					</button>
				)}
				<button
					type="button"
					onClick={onClear}
					className={buttonClasses({ variant: "ghost", size: "sm" })}
				>
					Cancelar
				</button>
			</div>
		</div>
	);
}
