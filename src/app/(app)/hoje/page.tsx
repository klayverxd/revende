import Link from "next/link";
import type { ReactNode } from "react";
import {
	Boxes,
	CalendarClock,
	CircleCheck,
	ClipboardCheck,
	Columns3,
	ListChecks,
	Printer,
	Sparkles,
	Truck,
	TriangleAlert,
} from "lucide-react";
import { buscarPainelHoje } from "@/lib/queries/hoje";
import { fmtBRL, fmtData } from "@/lib/format";
import { STATUS_LABEL } from "@/modules/pedido/status";
import type { CardEsteira } from "@/lib/queries/esteira";
import { Badge, Card, EmptyState, PageHeading, Stat } from "@/components/ui";
import { buttonClasses } from "@/components/ui/button-classes";

export const metadata = { title: "Hoje · Imprimimos 3D" };

/**
 * "Hoje" — o que fazer agora.
 *
 * Substitui a varredura mental que se fazia no Trello: em vez de abrir cinco
 * telas e cruzar de cabeça, uma lista só, ordenada por urgência. Tudo aqui é
 * derivado; nenhuma tabela nova.
 */
export default async function HojePage() {
	const painel = await buscarPainelHoje();

	const emProducao = painel.aImprimir.length + painel.acabamento.length;

	return (
		<div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
			<PageHeading
				titulo="Hoje"
				descricao={`${fmtData(painel.hoje)} — o que precisa da sua atenção.`}
				acao={
					<Link href="/producao" className={buttonClasses({ variant: "outline" })}>
						<Columns3 aria-hidden />
						Abrir a esteira
					</Link>
				}
			/>

			{painel.tudoEmDia ? (
				<EmptyState
					icone={<CircleCheck aria-hidden />}
					titulo="Nada pendente"
					descricao="Nenhum atraso, nenhuma conferência vencida, estoque em ordem. Bom momento para adiantar uma ideia."
				/>
			) : (
				<Card>
					<div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
						<Stat
							rotulo="Atrasados"
							valor={painel.atrasados.length}
							nota="prazo vencido"
						/>
						<Stat
							rotulo="Para hoje"
							valor={painel.paraHoje.length}
							nota="prazo é hoje"
						/>
						<Stat
							rotulo="Em produção"
							valor={emProducao}
							nota="a imprimir e acabamento"
						/>
						<Stat
							rotulo="A entregar"
							valor={painel.aEntregar.length}
							nota="prontos, esperando sair"
						/>
					</div>
				</Card>
			)}

			<Secao
				titulo="Atrasados"
				descricao="O prazo já passou e o pedido não foi concluído."
				icone={<TriangleAlert aria-hidden className="size-4" />}
				cards={painel.atrasados}
				variante="danger"
			/>

			<Secao
				titulo="Para hoje"
				descricao="Prazo é hoje."
				icone={<CalendarClock aria-hidden className="size-4" />}
				cards={painel.paraHoje}
				variante="warning"
			/>

			<Secao
				titulo="A imprimir"
				descricao="Na fila de produção, do prazo mais curto ao mais longo."
				icone={<Printer aria-hidden className="size-4" />}
				cards={painel.aImprimir}
			/>

			<Secao
				titulo="Acabamento e mídia"
				descricao="Impresso, falta o trabalho manual ou a foto."
				icone={<Sparkles aria-hidden className="size-4" />}
				cards={painel.acabamento}
			/>

			<Secao
				titulo="A entregar"
				descricao="Pronto, esperando sair."
				icone={<Truck aria-hidden className="size-4" />}
				cards={painel.aEntregar}
			/>

			{painel.enviosVencidos.length > 0 && (
				<Card
					title={
						<TituloSecao icone={<ClipboardCheck aria-hidden className="size-4" />}>
							Conferências vencidas
						</TituloSecao>
					}
					description="Consignação aberta há mais de três semanas — vale conferir com o revendedor."
					action={
						<Badge variant="warning">
							{painel.enviosVencidos.length}
						</Badge>
					}
				>
					<ul className="-mx-4 flex flex-col divide-y divide-hairline sm:-mx-5">
						{painel.enviosVencidos.map(e => (
							<li key={e.envio_id}>
								<Link
									href={`/conferencias/revendedor/${e.revendedor_id}`}
									className="flex items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-surface-alt sm:px-5"
								>
									<div className="min-w-0">
										<p className="truncate text-sm font-medium text-ink">
											{e.revendedor_nome}
										</p>
										<p className="text-xs text-mid-gray">
											{e.unidades}{" "}
											{e.unidades === 1 ? "unidade" : "unidades"} desde{" "}
											{fmtData(e.data_envio)}
										</p>
									</div>
									<Badge variant="warning" className="shrink-0 tabular-nums">
										{e.dias} dias
									</Badge>
								</Link>
							</li>
						))}
					</ul>
				</Card>
			)}

			{painel.estoqueCritico.length > 0 && (
				<Card
					title={
						<TituloSecao icone={<Boxes aria-hidden className="size-4" />}>
							Estoque crítico
						</TituloSecao>
					}
					description="Zerado ou abaixo do mínimo."
					action={
						<Link
							href="/estoque"
							className={buttonClasses({ variant: "outline", size: "sm" })}
						>
							Ver estoque
						</Link>
					}
				>
					<ul className="-mx-4 flex flex-col divide-y divide-hairline sm:-mx-5">
						{painel.estoqueCritico.map(p => (
							<li
								key={p.modelo_id}
								className="flex items-center justify-between gap-3 px-4 py-2.5 sm:px-5"
							>
								<div className="min-w-0">
									<p className="truncate text-sm font-medium text-ink">
										{p.nome}
									</p>
									<p className="text-xs text-mid-gray">
										{p.em_consignacao > 0
											? `${p.em_consignacao} em consignação`
											: p.codigo}
									</p>
								</div>
								<div className="flex shrink-0 items-center gap-2">
									<Badge
										variant={p.status === "SEM_ESTOQUE" ? "danger" : "warning"}
										className="tabular-nums"
									>
										{p.disponivel} un
									</Badge>
									{p.estoque_minimo > 0 && (
										<span className="text-xs text-mid-gray tabular-nums">
											mín {p.estoque_minimo}
										</span>
									)}
								</div>
							</li>
						))}
					</ul>
				</Card>
			)}
		</div>
	);
}

function TituloSecao({
	icone,
	children,
}: {
	readonly icone: ReactNode;
	readonly children: ReactNode;
}) {
	return (
		<span className="flex items-center gap-2">
			{icone}
			{children}
		</span>
	);
}

function Secao({
	titulo,
	descricao,
	icone,
	cards,
	variante = "neutral",
}: {
	readonly titulo: string;
	readonly descricao: string;
	readonly icone: ReactNode;
	readonly cards: CardEsteira[];
	/** Urgência da seção: pinta o contador e a data de cada linha. */
	readonly variante?: "danger" | "warning" | "neutral";
}) {
	// Seção vazia não aparece: a tela é sobre o que falta fazer.
	if (cards.length === 0) return null;

	return (
		<Card
			title={<TituloSecao icone={icone}>{titulo}</TituloSecao>}
			description={descricao}
			action={<Badge variant={variante}>{cards.length}</Badge>}
		>
			<ul className="-mx-4 flex flex-col divide-y divide-hairline sm:-mx-5">
				{cards.map(c => (
					<li key={c.pedido_id}>
						<Link
							href={`/producao/${c.pedido_id}`}
							className="flex items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-surface-alt sm:px-5"
						>
							<div className="min-w-0">
								<div className="flex items-center gap-1.5">
									{c.prioridade !== "NORMAL" && (
										<span
											title={c.prioridade === "URGENTE" ? "Urgente" : "Alta"}
											className={`size-1.5 shrink-0 rounded-full ${
												c.prioridade === "URGENTE" ? "bg-danger" : "bg-warning"
											}`}
										/>
									)}
									<p className="truncate text-sm font-medium text-ink">
										{c.titulo?.trim() ||
											c.cliente_nome?.trim() ||
											c.numero_pedido}
									</p>
								</div>
								<p className="mt-0.5 flex items-center gap-2 text-xs text-mid-gray">
									<span className="truncate">
										{STATUS_LABEL[c.status]}
										{c.cliente_nome && c.titulo ? ` · ${c.cliente_nome}` : ""}
									</span>
									{c.checklist_total > 0 && (
										<span className="inline-flex shrink-0 items-center gap-1 tabular-nums">
											<ListChecks aria-hidden className="size-3.5" />
											{c.checklist_concluidos}/{c.checklist_total}
										</span>
									)}
								</p>
							</div>
							<div className="shrink-0 text-right">
								{c.data_prazo &&
									(variante === "neutral" ? (
										<p className="text-xs font-medium tabular-nums text-mid-gray">
											{fmtData(c.data_prazo)}
										</p>
									) : (
										<Badge variant={variante} className="tabular-nums">
											{fmtData(c.data_prazo)}
										</Badge>
									))}
								{c.financeiro.receita > 0 && (
									<p className="mt-0.5 text-[11px] tabular-nums text-mid-gray">
										{fmtBRL(c.financeiro.receita)}
									</p>
								)}
							</div>
						</Link>
					</li>
				))}
			</ul>
		</Card>
	);
}
