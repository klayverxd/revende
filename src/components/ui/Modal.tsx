"use client";

import { useEffect, useRef, type ReactNode } from "react";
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

	/**
	 * O `onClose` do chamador quase sempre é uma arrow function escrita no JSX,
	 * então ele é uma função NOVA a cada render. Guardá-lo numa ref é o que
	 * permite o efeito abaixo depender só de `open`.
	 *
	 * Sem isso: o efeito dependia de `onClose`, re-rodava a cada render e
	 * chamava `painelRef.current?.focus()` de novo — o que roubava o foco do
	 * campo a cada tecla digitada. Era por isso que, editando uma categoria,
	 * só dava para digitar uma letra de cada vez.
	 */
	const fecharRef = useRef(onClose);
	fecharRef.current = onClose;

	useEffect(() => {
		if (!open) return;

		const aoTeclar = (e: KeyboardEvent) => {
			if (e.key === "Escape") fecharRef.current();
		};

		document.addEventListener("keydown", aoTeclar);
		document.body.style.overflow = "hidden";
		// Sem isto o foco fica no botão que abriu o modal, atrás do overlay.
		// Só na abertura: repetir seria tirar o foco de onde o usuário pôs.
		painelRef.current?.focus();

		return () => {
			document.removeEventListener("keydown", aoTeclar);
			document.body.style.overflow = "";
		};
	}, [open]);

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
				className="relative z-10 m-auto mx-4 flex max-h-[90dvh] w-full min-w-0 flex-col rounded-card border border-hairline bg-paper shadow-[0_0_0_1px_rgb(23_23_23/0.05),0_24px_48px_-12px_rgb(0_0_0/0.25)] outline-none sm:max-w-lg"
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

				<div className="flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-5 py-4">{children}</div>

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
