"use client";

interface ChipProps {
	/** Ligado = este filtro está valendo. Vira `aria-pressed`. */
	readonly ativo: boolean;
	readonly aoClicar: () => void;
	readonly children: React.ReactNode;
	/**
	 * Cor do estado ligado. `marca` é o padrão; as outras existem para o chip
	 * que filtra por gravidade, em que a cor já está na própria informação
	 * ("3 no site, incompletos" em vermelho).
	 */
	readonly tom?: "marca" | "perigo" | "atencao";
	readonly className?: string;
}

const LIGADO: Record<NonNullable<ChipProps["tom"]>, string> = {
	marca: "bg-primary-soft text-ink",
	perigo: "bg-danger/15 text-danger-ink",
	atencao: "bg-warning/15 text-warning-ink",
};

/**
 * Filtro de uma linha só, que quebra sozinho no celular.
 *
 * Existe porque `SegmentedControl` é `inline-flex` com `flex-1` e `truncate`:
 * passando de quatro opções, a 375px os rótulos viram "Produ…" e o controle
 * deixa de dizer o que filtra. O chip embrulha em vez de truncar.
 *
 * Saiu de `insumos/filamentos/comprar/ComprarView` sem mudar nada de visual —
 * a segunda tela a precisar dele foi a de produtos do site.
 */
export default function Chip({
	ativo,
	aoClicar,
	children,
	tom = "marca",
	className = "",
}: ChipProps) {
	return (
		<button
			type="button"
			onClick={aoClicar}
			aria-pressed={ativo}
			className={`inline-flex min-h-8 cursor-pointer items-center rounded-control px-2.5 text-xs transition-colors ${
				ativo ? LIGADO[tom] : "text-mid-gray hover:text-ink"
			} ${className}`}
		>
			{children}
		</button>
	);
}
