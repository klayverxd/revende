"use client";

import {
	createContext,
	useContext,
	useState,
	useCallback,
	useMemo,
	ReactNode,
	ReactElement,
} from "react";

type ToastType = "success" | "error" | "info";

interface Toast {
	id: string;
	message: string;
	type: ToastType;
}

interface ToastContextValue {
	showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

// Fundo neutro com um ponto colorido: a identidade reserva verde e laranja
// para pontos e badges, nunca para fundo de área.
const typeClasses: Record<ToastType, string> = {
	success: "border-hairline bg-paper text-ink",
	error: "border-danger/30 bg-danger/5 text-ink",
	info: "border-hairline bg-paper text-ink",
};

const iconColors: Record<ToastType, string> = {
	success: "text-success",
	error: "text-danger",
	info: "text-primary",
};

const typeIcons: Record<ToastType, ReactElement> = {
	success: (
		<svg
			width="16"
			height="16"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
		>
			<path d="M20 6L9 17l-5-5" />
		</svg>
	),
	error: (
		<svg
			width="16"
			height="16"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
		>
			<circle cx="12" cy="12" r="10" />
			<path d="M12 8v4m0 4h.01" />
		</svg>
	),
	info: (
		<svg
			width="16"
			height="16"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
		>
			<circle cx="12" cy="12" r="10" />
			<path d="M12 16v-4m0-4h.01" />
		</svg>
	),
};

export function ToastProvider({ children }: { readonly children: ReactNode }) {
	const [toasts, setToasts] = useState<Toast[]>([]);

	const removeToast = useCallback((id: string) => {
		setToasts(prev => prev.filter(t => t.id !== id));
	}, []);

	const showToast = useCallback(
		(message: string, type: ToastType = "info") => {
			const id = Math.random().toString(36).slice(2);
			setToasts(prev => [...prev, { id, message, type }]);
			setTimeout(() => {
				removeToast(id);
			}, 3000);
		},
		[removeToast]
	);

	const contextValue = useMemo(() => ({ showToast }), [showToast]);

	return (
		<ToastContext.Provider value={contextValue}>
			{children}
			<div
				aria-live="polite"
				aria-atomic="false"
				className="pointer-events-none fixed top-4 right-4 z-100 flex flex-col gap-2"
			>
				{toasts.map(toast => (
					<div
						key={toast.id}
						className={[
							"pointer-events-auto flex items-center gap-3 rounded-control border px-4 py-3 text-sm min-w-65 max-w-xs",
							"shadow-[0_0_0_1px_rgb(23_23_23/0.05),0_8px_24px_-8px_rgb(0_0_0/0.2)]",
							"motion-safe:animate-[slideIn_0.2s_ease-out]",
							typeClasses[toast.type],
						].join(" ")}
					>
						<span className={`shrink-0 ${iconColors[toast.type]}`}>{typeIcons[toast.type]}</span>
						<span className="flex-1">{toast.message}</span>
						<button
							onClick={() => removeToast(toast.id)}
							className="shrink-0 cursor-pointer text-mid-gray transition-colors hover:text-ink"
							aria-label="Fechar"
						>
							<svg
								width="14"
								height="14"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								strokeWidth="2"
							>
								<path d="M18 6L6 18M6 6l12 12" />
							</svg>
						</button>
					</div>
				))}
			</div>
		</ToastContext.Provider>
	);
}

export function useToast() {
	const ctx = useContext(ToastContext);
	if (!ctx) throw new Error("useToast must be used inside ToastProvider");
	return ctx;
}
