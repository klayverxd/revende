import type { HTMLAttributes } from "react";

type Variant = "success" | "warning" | "danger" | "info" | "neutral" | "outline";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
	readonly variant?: Variant;
	/** Mostra um ponto colorido antes do texto, no lugar de pintar o fundo. */
	readonly dot?: boolean;
}

/**
 * Pílula de status.
 *
 * Verde e laranja aparecem só como **ponto**, nunca como fundo de área: é a
 * regra da identidade (`design-sistema`), e também o que mantém o contraste do
 * texto alto. Vermelho continua com fundo porque erro precisa saltar.
 */
const VARIANTS: Record<Variant, string> = {
	neutral: "bg-canvas text-ink",
	outline: "border border-hairline text-ink",
	info: "bg-primary-soft text-primary",
	success: "bg-canvas text-ink",
	warning: "bg-canvas text-ink",
	danger: "bg-danger/10 text-danger",
};

const PONTOS: Partial<Record<Variant, string>> = {
	success: "bg-success",
	warning: "bg-warning",
	danger: "bg-danger",
	info: "bg-primary",
};

export default function Badge({
	variant = "neutral",
	dot,
	children,
	className = "",
	...rest
}: Readonly<BadgeProps>) {
	// Verde e laranja só existem como ponto, então sempre o mostram
	const mostrarPonto = dot ?? (variant === "success" || variant === "warning");

	return (
		<span
			className={[
				"inline-flex items-center gap-1.5 rounded-control px-2 py-0.5 text-xs font-medium",
				VARIANTS[variant],
				className,
			].join(" ")}
			{...rest}
		>
			{mostrarPonto && PONTOS[variant] && (
				<span aria-hidden className={`size-1.5 shrink-0 rounded-full ${PONTOS[variant]}`} />
			)}
			{children}
		</span>
	);
}
