"use client";

import Link from "next/link";
import {
	AlignLeft,
	ListChecks,
	MessageSquare,
	Paperclip,
	TriangleAlert,
} from "lucide-react";
import { Badge } from "@/components/ui";
import { fmtBRL, fmtData, fmtPct } from "@/lib/format";
import {
	situacaoPrazo,
	STATUS_LABEL,
	type SituacaoPrazo,
} from "@/modules/pedido/status";
import { sufixoDaBusca } from "@/modules/pedido/busca";
import type { CardEsteira as Card } from "@/lib/queries/esteira";
import MenuRapidoCard from "./MenuRapidoCard";

/**
 * A frente do card, na ordem de leitura:
 *   capa → etiquetas → título → badges → rodapé com dinheiro
 *
 * O que o Trello tem, mais o que só faz sentido aqui: valor e lucro. É
 * justamente o que se perdia quando o card vivia no Trello e o dinheiro não
 * ficava em lugar nenhum.
 */

type VarianteBadge = "success" | "warning" | "danger" | "info" | "neutral" | "outline";

const PRAZO_VARIANTE: Record<SituacaoPrazo, VarianteBadge> = {
	ATRASADO: "danger",
	HOJE: "warning",
	FUTURO: "outline",
	CUMPRIDO: "success",
	SEM_PRAZO: "neutral",
};

const PRIORIDADE_PONTO: Record<string, string> = {
	NORMAL: "",
	ALTA: "bg-warning",
	URGENTE: "bg-danger",
};

/**
 * A pressa tinge o card inteiro, não só o ponto ao lado do título.
 *
 * O ponto de 8px diz a mesma coisa, mas só para quem já está lendo aquele
 * card; de longe, varrendo a coluna, ele não existe. A tinta resolve isso
 * sem custar espaço nenhum.
 *
 * É tinta, não preenchimento: no tema escuro a tinta tem a MESMA luminância
 * do papel do card, senão o texto auxiliar (que ali já está em 4,8:1) cairia
 * abaixo do mínimo justamente nos cards que gritam mais alto. A borda, essa
 * sim, leva a cor do estado em cheio — é 1px, não há texto por cima dela.
 */
const PRIORIDADE_SUPERFICIE: Record<string, string> = {
	NORMAL: "border-hairline bg-paper hover:border-primary/50",
	ALTA: "border-warning bg-prioridade-alta",
	URGENTE: "border-danger bg-prioridade-urgente",
};

interface Props {
	readonly card: Card;
	readonly hoje: string;
	/** Nome do responsável, quando houver — resolvido pela página. */
	readonly responsavelNome?: string | null;
	/** `id → nome` da equipe, para o menu rápido trocar o responsável. */
	readonly nomesPorUsuario: Record<string, string>;
	/** A busca da esteira, que o card leva e devolve no "Voltar". */
	readonly busca?: string;
	readonly arrastando?: boolean;
	readonly onDragStart: (e: React.DragEvent) => void;
	readonly onDragEnd: () => void;
}

export default function CardEsteira({
	card,
	hoje,
	responsavelNome,
	nomesPorUsuario,
	busca = "",
	arrastando,
	onDragStart,
	onDragEnd,
}: Props) {
	const prazo = situacaoPrazo(card.data_prazo, hoje, {
		prazoConcluido: card.prazo_concluido,
		status: card.status,
	});

	const titulo =
		card.titulo?.trim() ||
		card.cliente_nome?.trim() ||
		card.produtos[0] ||
		card.numero_pedido;

	const temChecklist = card.checklist_total > 0;
	const checklistCompleto =
		temChecklist && card.checklist_concluidos === card.checklist_total;

	const { financeiro } = card;

	return (
		<article
			draggable
			onDragStart={onDragStart}
			onDragEnd={onDragEnd}
			className={`group relative cursor-grab rounded-nested border shadow-card transition-colors active:cursor-grabbing ${
				PRIORIDADE_SUPERFICIE[card.prioridade] ?? PRIORIDADE_SUPERFICIE.NORMAL
			} ${arrastando ? "card-arrastando" : ""}`}
		>
			<MenuRapidoCard
				pedidoId={card.pedido_id}
				titulo={titulo}
				dataPrazo={card.data_prazo}
				prazoConcluido={card.prazo_concluido}
				prioridade={card.prioridade}
				responsavelId={card.responsavel_id}
				nomesPorUsuario={nomesPorUsuario}
			/>
			<Link href={`/producao/${card.pedido_id}${sufixoDaBusca(busca)}`} className="block p-2.5">
				{card.capa_url && (
					// eslint-disable-next-line @next/next/no-img-element
					<img
						src={card.capa_url}
						alt=""
						className="mb-2 h-24 w-full rounded-nested object-cover"
					/>
				)}

				{card.etiquetas.length > 0 && (
					<div className="mb-1.5 flex flex-wrap gap-1">
						{card.etiquetas.map(e => (
							<span
								key={e.etiqueta_id}
								title={e.nome}
								style={{ backgroundColor: e.cor }}
								className="h-2 w-8 rounded-full"
							/>
						))}
					</div>
				)}

				<div className="flex items-start gap-1.5">
					{card.prioridade !== "NORMAL" && (
						<span
							title={card.prioridade === "URGENTE" ? "Urgente" : "Alta"}
							className={`mt-1 size-2 shrink-0 rounded-full ${PRIORIDADE_PONTO[card.prioridade]}`}
						/>
					)}
					<h3 className="line-clamp-3 text-sm leading-snug font-medium text-ink">
						{titulo}
					</h3>
				</div>

				{card.cliente_nome && titulo !== card.cliente_nome && (
					<p className="mt-0.5 truncate text-xs text-mid-gray">
						{card.cliente_nome}
					</p>
				)}

				<div className="mt-2 flex flex-wrap items-center gap-1">
					{prazo !== "SEM_PRAZO" && (
						<Badge
							variant={PRAZO_VARIANTE[prazo]}
							className={prazo === "CUMPRIDO" ? "line-through" : ""}
							title={(() => {
								if (prazo === "ATRASADO") return "Prazo vencido";
								if (prazo === "HOJE") return "Entrega hoje";
								if (prazo === "CUMPRIDO") return "Prazo cumprido";
								return "No prazo";
							})()}
						>
							{prazo === "ATRASADO" && (
								<TriangleAlert aria-hidden className="size-3" />
							)}
							{fmtData(card.data_prazo)}
						</Badge>
					)}

					{temChecklist && (
						<Badge
							variant={checklistCompleto ? "success" : "neutral"}
							title="Itens de checklist concluídos"
						>
							{/* Completa, o ponto verde já diz tudo; o ícone só atrapalharia. */}
							{!checklistCompleto && <ListChecks aria-hidden className="size-3" />}
							{card.checklist_concluidos}/{card.checklist_total}
						</Badge>
					)}

					{card.tem_descricao && (
						<Badge variant="neutral" title="Tem descrição">
							<AlignLeft aria-hidden className="size-3" />
							<span className="sr-only">Tem descrição</span>
						</Badge>
					)}

					{card.comentarios > 0 && (
						<Badge variant="neutral" title="Comentários">
							<MessageSquare aria-hidden className="size-3" />
							{card.comentarios}
						</Badge>
					)}

					{card.anexos > 0 && (
						<Badge variant="neutral" title="Anexos">
							<Paperclip aria-hidden className="size-3" />
							{card.anexos}
						</Badge>
					)}
				</div>

				<div className="mt-2 flex items-center justify-between gap-2 border-t border-hairline pt-2">
					<div className="min-w-0">
						{financeiro.receita > 0 ? (
							<p className="text-sm leading-none font-semibold text-ink">
								{fmtBRL(financeiro.receita)}
							</p>
						) : (
							<p className="text-xs leading-none text-mid-gray">Sem valor</p>
						)}
						{financeiro.temCustos && (
							<p
								className={`mt-1 text-[11px] leading-none ${
									financeiro.lucro >= 0 ? "text-mid-gray" : "text-danger"
								}`}
								title={`Custo ${fmtBRL(financeiro.custoTotal)} · margem ${fmtPct(financeiro.margemPct, { fracao: false })}`}
							>
								lucro {fmtBRL(financeiro.lucro)}
							</p>
						)}
					</div>

					{/*
					 * O canal saiu daqui em 2026-12-02.
					 *
					 * Era um rótulo cortado em quatro letras ("Inst", "What") no canto
					 * de todo card, e não decide nada na esteira: a coluna é o que
					 * fazer agora, e de onde veio o pedido só importa ao cobrar e ao
					 * entregar — que é onde o card aberto mostra, por extenso.
					 */}
					{responsavelNome && (
						<span
							title={`Responsável: ${responsavelNome}`}
							className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-white"
						>
							{responsavelNome.trim().charAt(0).toUpperCase()}
						</span>
					)}
				</div>

				<p className="mt-1.5 text-[10px] leading-none text-ink/60">
					{card.numero_pedido}
					{/* O status importa quando a coluna agrupa vários. */}
					{card.status !== "NOVO" && ` · ${STATUS_LABEL[card.status]}`}
				</p>
			</Link>
		</article>
	);
}
