import type { HTMLAttributes, ReactNode } from "react";

interface CardProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
	title?: ReactNode;
	description?: ReactNode;
	/** Ação no canto do cabeçalho — de preferência um botão de contorno. */
	action?: ReactNode;
}

/**
 * Card da identidade do sistema: papel branco, borda fina obrigatória e sombra
 * discreta. Serve para indicadores e agrupamentos de formulário — dado
 * tabular vai em tabela, não numa grade de cards iguais.
 */
export default function Card({
	title,
	description,
	action,
	className = "",
	children,
	...rest
}: CardProps) {
	return (
		<section
			className={`rounded-card border border-hairline bg-paper p-4 shadow-card sm:p-5 ${className}`}
			{...rest}
		>
			{(title || action) && (
				<header className="mb-4 flex items-start justify-between gap-3">
					<div className="min-w-0">
						{title && <h2 className="text-base font-semibold text-ink">{title}</h2>}
						{description && <p className="mt-0.5 text-sm text-mid-gray">{description}</p>}
					</div>
					{action && <div className="shrink-0">{action}</div>}
				</header>
			)}
			{children}
		</section>
	);
}
