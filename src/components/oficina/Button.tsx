import type { ButtonHTMLAttributes, Ref } from "react";
import { LoaderCircle } from "lucide-react";
import { buttonClasses, type ButtonSize, type ButtonVariant } from "./button-classes";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	variant?: ButtonVariant;
	size?: ButtonSize;
	loading?: boolean;
	ref?: Ref<HTMLButtonElement>;
}

/** Botão da identidade Oficina. Um `primary` por área de ação. */
export default function Button({
	variant,
	size,
	loading = false,
	disabled,
	className,
	type = "button",
	children,
	...rest
}: ButtonProps) {
	return (
		<button
			type={type}
			disabled={disabled || loading}
			aria-busy={loading || undefined}
			// Carregando, o spinner toma o lugar do ícone do botão
			className={buttonClasses({
				variant,
				size,
				className: `${loading ? "[&>svg~svg]:hidden" : ""} ${className ?? ""}`,
			})}
			{...rest}
		>
			{loading && <LoaderCircle className="animate-spin" aria-hidden />}
			{children}
		</button>
	);
}
