"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { TabsNav, buttonClasses } from "@/components/ui";

const TABS = [
	{ value: "geral", label: "Visão geral" },
	{ value: "pedidos", label: "Pedidos" },
	{ value: "comissao", label: "Comissão" },
] as const;

type Tab = (typeof TABS)[number]["value"];

interface Props {
	readonly activeTab: Tab;
	readonly ano: number;
	readonly mes: number;
}

const MESES = [
	"Jan",
	"Fev",
	"Mar",
	"Abr",
	"Mai",
	"Jun",
	"Jul",
	"Ago",
	"Set",
	"Out",
	"Nov",
	"Dez",
];

/** Botão de seta: quadrado, 40px no toque e 36px a partir do tablet. */
const SETA = buttonClasses({ variant: "outline", className: "w-10 px-0 sm:w-9" });

export default function FinanceiroTabNav({ activeTab, ano, mes }: Props) {
	const searchParams = useSearchParams();

	function hrefTab(tab: Tab) {
		const p = new URLSearchParams(searchParams.toString());
		p.set("tab", tab);
		return `/financeiro?${p.toString()}`;
	}

	function hrefPeriodo(dano: number, dmes: number) {
		const p = new URLSearchParams(searchParams.toString());
		p.set("ano", String(dano));
		p.set("mes", String(dmes));
		return `/financeiro?${p.toString()}`;
	}

	const prevDate = new Date(ano, mes - 2, 1);
	const nextDate = new Date(ano, mes, 1);

	return (
		<div className="flex flex-wrap items-center justify-between gap-3">
			<TabsNav
				label="Seção do financeiro"
				ativa={hrefTab(activeTab)}
				abas={TABS.map(t => ({ label: t.label, href: hrefTab(t.value) }))}
				className="sm:border-b-0"
			/>

			{activeTab !== "comissao" && (
				<div className="flex items-center gap-1.5">
					<Link
						href={hrefPeriodo(prevDate.getFullYear(), prevDate.getMonth() + 1)}
						aria-label="Mês anterior"
						className={SETA}
					>
						<ChevronLeft aria-hidden />
					</Link>
					<span className="min-w-24 rounded-control bg-canvas px-3 py-1.5 text-center text-sm font-medium text-ink tabular-nums">
						{MESES[mes - 1]} {ano}
					</span>
					<Link
						href={hrefPeriodo(nextDate.getFullYear(), nextDate.getMonth() + 1)}
						aria-label="Próximo mês"
						className={SETA}
					>
						<ChevronRight aria-hidden />
					</Link>
				</div>
			)}
		</div>
	);
}
