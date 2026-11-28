import type { ReactNode } from "react";

interface EmptyStateProps {
	/** Diz o que não existe ainda, sem rodeio: "Nenhum envio nesta loja". */
	readonly titulo: string;
	/** Convida a agir e diz como: "Registre o primeiro envio." */
	readonly descricao?: ReactNode;
	/** Um botão ou link — a ação que resolve o vazio. */
	readonly acao?: ReactNode;
	readonly icone?: ReactNode;
	readonly className?: string;
}

/**
 * Estado vazio. A regra da identidade é que ele **convide a agir**, em vez de
 * só informar que a lista está vazia.
 */
export default function EmptyState({
	titulo,
	descricao,
	acao,
	icone,
	className = "",
}: EmptyStateProps) {
	return (
		<div
			className={`flex flex-col items-center gap-3 rounded-nested bg-canvas px-6 py-10 text-center ${className}`}
		>
			{icone && <div className="text-mid-gray [&_svg]:size-6">{icone}</div>}
			<div>
				<p className="text-sm font-medium text-ink">{titulo}</p>
				{descricao && <p className="mt-1 text-sm text-ink/70">{descricao}</p>}
			</div>
			{acao}
		</div>
	);
}
