import Link from "next/link";
import { CalendarClock } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { fmtBRL, fmtData, fmtQtd } from "@/lib/format";
import { ROTULO_VISITA, type SituacaoVisita } from "@/modules/consignado";
import type { LojaNaLista } from "@/lib/queries/consignado";

/**
 * As lojas que precisam de visita, no topo da lista.
 *
 * Loja de consignado não avisa que a prateleira esvaziou: quem não visita
 * descobre meses depois que o estoque acabou em março. Uma lista em ordem
 * alfabética não ajuda a decidir o dia de sair — esta mostra primeiro quem
 * está esperando há mais tempo.
 *
 * Só aparece quando há algo a fazer. Loja em dia não ocupa espaço.
 */

const COR: Record<SituacaoVisita, "success" | "warning" | "neutral"> = {
	ATRASADA: "warning",
	HOJE: "warning",
	EM_DIA: "success",
	SEM_AGENDA: "neutral",
};

export default function AgendaDeVisitas({ lojas }: { readonly lojas: readonly LojaNaLista[] }) {
	const pendentes = lojas.filter(
		l => l.ativo && (l.situacao === "ATRASADA" || l.situacao === "HOJE"),
	);
	if (pendentes.length === 0) return null;

	return (
		<Card
			title="Visitas pendentes"
			description={
				pendentes.length === 1
					? "Uma loja está esperando."
					: `${pendentes.length} lojas estão esperando.`
			}
		>
			<ul className="flex flex-col">
				{pendentes.map(l => (
					<li
						key={l.revendedorId}
						className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-hairline py-2.5 last:border-0"
					>
						<Link
							href={`/revendedores/${l.revendedorId}/saldo`}
							className="min-w-0 font-medium text-ink underline-offset-2 hover:underline"
						>
							{l.nome}
						</Link>
						<span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink/75 tabular-nums">
							<span className="inline-flex items-center gap-1.5">
								<CalendarClock className="size-3.5 text-mid-gray" aria-hidden />
								{l.proximaVisita ? fmtData(l.proximaVisita) : "sem data"}
							</span>
							<span>
								{fmtQtd(l.pecas)} peças · {fmtBRL(l.valorParado)}
							</span>
							<Badge variant={COR[l.situacao]}>
								{l.diasDeAtraso > 0
									? `${fmtQtd(l.diasDeAtraso)} dias de atraso`
									: ROTULO_VISITA[l.situacao]}
							</Badge>
						</span>
					</li>
				))}
			</ul>
		</Card>
	);
}
