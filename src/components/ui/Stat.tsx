import type { ReactNode } from "react";

interface StatProps {
	readonly rotulo: ReactNode;
	readonly valor: ReactNode;
	/** Comparação ou detalhe: "3 a mais que ontem", "em 4 lojas". */
	readonly nota?: ReactNode;
	/** Tamanho do número. `destaque` é o número principal da tela. */
	readonly tamanho?: "normal" | "destaque";
	readonly className?: string;
}

/**
 * Bloco de número: rótulo pequeno, valor grande, comparação embaixo.
 *
 * Fica solto ou dentro de um `Card`, conforme a tela — não força um card em
 * volta, porque uma fila de cards iguais é justamente o que a identidade evita.
 */
export default function Stat({
	rotulo,
	valor,
	nota,
	tamanho = "normal",
	className = "",
}: StatProps) {
	return (
		<div className={className}>
			<p className="text-sm font-medium text-mid-gray">{rotulo}</p>
			<p
				className={`mt-1 font-semibold tracking-tight text-ink tabular-nums ${
					tamanho === "destaque" ? "text-4xl" : "text-2xl"
				}`}
			>
				{valor}
			</p>
			{nota && <p className="mt-1 text-sm text-mid-gray">{nota}</p>}
		</div>
	);
}
