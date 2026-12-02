"use client";

import { useEffect, useState, useTransition } from "react";
import { CalendarDays, Check, Ellipsis, Trash2, X } from "lucide-react";
import { useToast } from "@/components/ui";
import { fmtData, hojeISO, somarDias } from "@/lib/format";
import { PRIORIDADE } from "@/modules/pedido/status";
import { arquivarCard, atualizarCard } from "./actions";

/**
 * O menu de três pontinhos do card, no canto de cima.
 *
 * É o que o Trello tem e aqui faltava: as decisões que se tomam OLHANDO a
 * esteira — quando entrega, qual a pressa, de quem é — exigiam abrir o card,
 * decidir e voltar. Numa coluna de doze cards isso é doze idas e voltas para
 * marcar prazo, e marcar prazo é justamente o que se faz em lote.
 *
 * As quatro opções são as que mudam de lugar na esteira. Editar título,
 * descrição, itens e checklist continua sendo assunto do card aberto: ali há
 * espaço, e não é decisão de relance.
 *
 * O painel abre centralizado, como o `RowActionsMenu` do sistema, e não
 * ancorado no botão. O quadro rola de lado — inclusive sozinho, enquanto se
 * arrasta um card —, e um painel preso a um botão que anda sai de lugar no
 * meio do gesto.
 */

const ROTULO_PRIORIDADE: Record<string, string> = {
	NORMAL: "Normal",
	ALTA: "Alta",
	URGENTE: "Urgente",
};

const COR_PRIORIDADE: Record<string, string> = {
	NORMAL: "bg-mid-gray",
	ALTA: "bg-warning",
	URGENTE: "bg-danger",
};

interface Props {
	readonly pedidoId: string;
	readonly titulo: string;
	readonly dataPrazo: string | null;
	readonly prazoConcluido: boolean;
	readonly prioridade: string;
	readonly responsavelId: string | null;
	/** `id → nome`, o mesmo mapa que resolve a inicial do card. */
	readonly nomesPorUsuario: Record<string, string>;
}

export default function MenuRapidoCard({
	pedidoId,
	titulo,
	dataPrazo,
	prazoConcluido,
	prioridade,
	responsavelId,
	nomesPorUsuario,
}: Props) {
	const [aberto, setAberto] = useState(false);
	const [pendente, iniciar] = useTransition();
	const { showToast } = useToast();
	const hoje = hojeISO();

	useEffect(() => {
		if (!aberto) return;
		function aoTeclar(e: KeyboardEvent) {
			if (e.key === "Escape") setAberto(false);
		}
		document.addEventListener("keydown", aoTeclar);
		return () => document.removeEventListener("keydown", aoTeclar);
	}, [aberto]);

	function salvar(campos: Parameters<typeof atualizarCard>[1], aviso: string) {
		iniciar(async () => {
			try {
				await atualizarCard(pedidoId, campos);
				showToast(aviso, "success");
			} catch (e) {
				showToast(e instanceof Error ? e.message : "Não foi possível salvar", "error");
			}
		});
	}

	function definirPrazo(data: string | null) {
		setAberto(false);
		salvar(
			{ data_prazo: data },
			data ? `Entrega em ${fmtData(data)}` : "Prazo removido"
		);
	}

	const membros = Object.entries(nomesPorUsuario);

	return (
		<>
			{/*
			 * Fica FORA do <Link> do card: botão dentro de link é HTML inválido
			 * e no celular o toque vira loteria. E `draggable={false}` para o
			 * gesto de abrir o menu não virar arrasto do card.
			 */}
			<button
				type="button"
				draggable={false}
				onPointerDown={e => e.stopPropagation()}
				onClick={e => {
					e.preventDefault();
					e.stopPropagation();
					setAberto(true);
				}}
				aria-label={`Ações rápidas de ${titulo}`}
				className="absolute top-1 right-1 z-10 inline-flex size-7 cursor-pointer items-center justify-center rounded-nested bg-paper/85 text-mid-gray opacity-100 backdrop-blur-sm transition-[color,opacity,background-color] hover:bg-canvas hover:text-ink focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:opacity-0 sm:group-hover:opacity-100"
			>
				<Ellipsis aria-hidden className="size-4" />
			</button>

			{aberto && (
				<div
					className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
					onClick={() => setAberto(false)}
					aria-hidden
				>
					<div
						onClick={e => e.stopPropagation()}
						className="flex w-72 max-w-full flex-col overflow-hidden rounded-card border border-hairline bg-paper shadow-lg"
					>
						<div className="flex items-start gap-2 border-b border-hairline px-3 py-2.5">
							<p className="min-w-0 flex-1 truncate text-xs font-medium tracking-wide text-mid-gray uppercase">
								{titulo}
							</p>
							<button
								type="button"
								onClick={() => setAberto(false)}
								aria-label="Fechar"
								className="-m-1 cursor-pointer rounded-nested p-1 text-mid-gray hover:text-ink"
							>
								<X aria-hidden className="size-4" />
							</button>
						</div>

						<div className="flex flex-col gap-3 p-3">
							{/* ── entrega ───────────────────────────────────── */}
							<section className="flex flex-col gap-1.5">
								<p className="text-xs font-medium text-ink/70">Entrega</p>
								<label className="flex items-center gap-2 rounded-nested bg-canvas px-2 py-1.5">
									<CalendarDays aria-hidden className="size-4 shrink-0 text-mid-gray" />
									<span className="sr-only">Data de entrega</span>
									<input
										type="date"
										value={dataPrazo?.slice(0, 10) ?? ""}
										disabled={pendente}
										onChange={e => definirPrazo(e.target.value || null)}
										className="w-full bg-transparent text-sm text-ink outline-none"
									/>
								</label>
								<div className="flex flex-wrap gap-1">
									{[
										{ rotulo: "Hoje", data: hoje },
										{ rotulo: "Amanhã", data: somarDias(hoje, 1) },
										{ rotulo: "Em 7 dias", data: somarDias(hoje, 7) },
									].map(a => (
										<button
											key={a.rotulo}
											type="button"
											disabled={pendente}
											onClick={() => definirPrazo(a.data)}
											className="cursor-pointer rounded-full border border-hairline px-2.5 py-1 text-xs text-ink transition-colors hover:bg-canvas disabled:opacity-50"
										>
											{a.rotulo}
										</button>
									))}
									{dataPrazo && (
										<button
											type="button"
											disabled={pendente}
											onClick={() => definirPrazo(null)}
											className="cursor-pointer rounded-full px-2.5 py-1 text-xs text-mid-gray transition-colors hover:text-ink disabled:opacity-50"
										>
											Sem prazo
										</button>
									)}
								</div>
								{dataPrazo && (
									<button
										type="button"
										disabled={pendente}
										onClick={() => {
											setAberto(false);
											salvar(
												{ prazo_concluido: !prazoConcluido },
												prazoConcluido ? "Prazo reaberto" : "Prazo cumprido"
											);
										}}
										className="flex cursor-pointer items-center gap-1.5 self-start text-xs text-mid-gray transition-colors hover:text-ink disabled:opacity-50"
									>
										<span
											className={`flex size-4 items-center justify-center rounded border ${
												prazoConcluido
													? "border-success bg-success text-white"
													: "border-hairline"
											}`}
										>
											{prazoConcluido && <Check aria-hidden className="size-3" />}
										</span>
										Entrega cumprida
									</button>
								)}
							</section>

							{/* ── prioridade ────────────────────────────────── */}
							<section className="flex flex-col gap-1.5">
								<p className="text-xs font-medium text-ink/70">Prioridade</p>
								<div className="flex gap-1">
									{PRIORIDADE.map(p => (
										<button
											key={p}
											type="button"
											disabled={pendente}
											onClick={() => {
												setAberto(false);
												salvar({ prioridade: p }, `Prioridade ${ROTULO_PRIORIDADE[p]}`);
											}}
											className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-nested border px-2 py-1.5 text-xs transition-colors disabled:opacity-50 ${
												prioridade === p
													? "border-primary bg-primary-soft text-ink"
													: "border-hairline text-ink/80 hover:bg-canvas"
											}`}
										>
											<span
												aria-hidden
												className={`size-2 rounded-full ${COR_PRIORIDADE[p]}`}
											/>
											{ROTULO_PRIORIDADE[p]}
										</button>
									))}
								</div>
							</section>

							{/* ── responsável ───────────────────────────────── */}
							{membros.length > 0 && (
								<section className="flex flex-col gap-1.5">
									<p className="text-xs font-medium text-ink/70">Responsável</p>
									<div className="flex flex-wrap gap-1">
										{membros.map(([id, nome]) => (
											<button
												key={id}
												type="button"
												disabled={pendente}
												onClick={() => {
													setAberto(false);
													salvar(
														{ responsavel_id: responsavelId === id ? null : id },
														responsavelId === id
															? "Sem responsável"
															: `Responsável: ${nome}`
													);
												}}
												title={nome}
												className={`flex max-w-full cursor-pointer items-center gap-1.5 rounded-full border py-1 pr-2.5 pl-1 text-xs transition-colors disabled:opacity-50 ${
													responsavelId === id
														? "border-primary bg-primary-soft text-ink"
														: "border-hairline text-ink/80 hover:bg-canvas"
												}`}
											>
												<span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-white">
													{nome.trim().charAt(0).toUpperCase()}
												</span>
												<span className="truncate">{nome}</span>
											</button>
										))}
									</div>
								</section>
							)}
						</div>

						<div className="border-t border-hairline px-1 py-1">
							<button
								type="button"
								disabled={pendente}
								onClick={() => {
									setAberto(false);
									iniciar(async () => {
										try {
											await arquivarCard(pedidoId);
											showToast("Card arquivado", "success");
										} catch (e) {
											showToast(
												e instanceof Error ? e.message : "Não foi possível arquivar",
												"error"
											);
										}
									});
								}}
								className="flex w-full cursor-pointer items-center gap-2 rounded-nested px-3 py-2 text-left text-sm font-medium text-danger transition-colors hover:bg-danger/10 disabled:opacity-50"
							>
								<Trash2 aria-hidden className="size-4" />
								Arquivar card
							</button>
						</div>
					</div>
				</div>
			)}
		</>
	);
}
