"use client";

import { useRouter } from "next/navigation";
import { SegmentedControl } from "@/components/ui";

const OPCOES = [
	{ value: "7", label: "7 dias" },
	{ value: "30", label: "30 dias" },
	{ value: "90", label: "90 dias" },
] as const;

type Periodo = (typeof OPCOES)[number]["value"];

/**
 * Seletor de janela do dashboard.
 *
 * Existe como componente de cliente só porque `SegmentedControl` precisa de
 * um `onChange`, e a página é um Server Component. O destino continua sendo
 * `/dashboard?period=N`, como nos links que ele substituiu.
 */
export default function PeriodoSelector({ periodo }: { readonly periodo: number }) {
	const router = useRouter();

	return (
		<SegmentedControl
			label="Período do resumo"
			options={OPCOES}
			value={String(periodo) as Periodo}
			onChange={valor => router.push(`/dashboard?period=${valor}`)}
		/>
	);
}
