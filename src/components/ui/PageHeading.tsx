import type { ReactNode } from "react";

interface PageHeadingProps {
	readonly titulo: string;
	/** Uma linha dizendo o que a tela resolve. */
	readonly descricao?: ReactNode;
	/** A ação principal da tela — um botão, um link estilizado de botão. */
	readonly acao?: ReactNode;
	readonly className?: string;
}

/**
 * Cabeçalho de uma tela do sistema: título, uma linha de contexto e a ação
 * principal à direita.
 *
 * Não confunda com `layout/PageHeader`, que define o título da barra
 * superior. Este é o cabeçalho dentro do conteúdo.
 */
export default function PageHeading({
	titulo,
	descricao,
	acao,
	className = "",
}: PageHeadingProps) {
	return (
		<header className={`flex flex-wrap items-end justify-between gap-x-6 gap-y-3 ${className}`}>
			<div className="min-w-0">
				<h1 className="text-2xl font-semibold tracking-tight text-ink">{titulo}</h1>
				{descricao && <p className="mt-1 text-sm text-ink/70">{descricao}</p>}
			</div>
			{acao && <div className="shrink-0">{acao}</div>}
		</header>
	);
}
