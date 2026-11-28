"use client";

import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { buttonClasses } from "./button-classes";

interface ModalProps {
	readonly open: boolean;
	readonly onClose: () => void;
	readonly title?: string;
	readonly children: ReactNode;
	readonly footer?: ReactNode;
}

export default function Modal({
	open,
	onClose,
	title,
	children,
	footer,
}: Readonly<ModalProps>) {
	const painelRef = useRef<HTMLDivElement>(null);

	const aoTeclar = useCallback(
		(e: KeyboardEvent) => {
			if (e.key === "Escape") onClose();
		},
		[onClose]
	);

	useEffect(() => {
		if (!open) return;
		document.addEventListener("keydown", aoTeclar);
		document.body.style.overflow = "hidden";
		// Sem isto o foco fica no botão que abriu o modal, atrás do overlay
		painelRef.current?.focus();
		return () => {
			document.removeEventListener("keydown", aoTeclar);
			document.body.style.overflow = "";
		};
	}, [open, aoTeclar]);

	if (!open) return null;

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center">
			<button
				type="button"
				aria-label="Fechar"
				tabIndex={-1}
				onClick={onClose}
				className="absolute inset-0 cursor-default bg-ink/40"
			/>

			<div
				ref={painelRef}
				role="dialog"
				aria-modal="true"
				aria-label={title}
				tabIndex={-1}
				className="relative z-10 m-auto mx-4 flex max-h-[90vh] w-full min-w-0 flex-col rounded-card border border-hairline bg-paper shadow-[0_0_0_1px_rgb(23_23_23/0.05),0_24px_48px_-12px_rgb(0_0_0/0.25)] outline-none sm:max-w-lg"
			>
				{title && (
					<div className="flex items-center justify-between gap-3 border-b border-hairline px-5 py-4">
						<h2 className="text-base font-semibold text-ink">{title}</h2>
						<button
							type="button"
							onClick={onClose}
							aria-label="Fechar"
							className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-control text-mid-gray outline-none transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
						>
							<X className="size-4" aria-hidden />
						</button>
					</div>
				)}

				<div className="flex-1 overflow-x-hidden overflow-y-auto px-5 py-4">{children}</div>

				{footer && (
					<div className="flex items-center justify-end gap-2 border-t border-hairline px-5 py-4">
						{footer}
					</div>
				)}
			</div>
		</div>
	);
}

/** Botão de fechar pronto, para usar no `footer`. */
export function BotaoCancelar({ onClick }: Readonly<{ onClick: () => void }>) {
	return (
		<button type="button" onClick={onClick} className={buttonClasses({ variant: "outline" })}>
			Cancelar
		</button>
	);
}
