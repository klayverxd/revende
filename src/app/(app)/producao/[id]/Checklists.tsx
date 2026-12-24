"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, X } from "lucide-react";
import { Button, Card, EmptyState, Input, useToast } from "@/components/ui";
import type { Checklist } from "@/lib/queries/card";
import {
	adicionarItemChecklist,
	criarChecklist,
	marcarItemChecklist,
	removerChecklist,
	removerItemChecklist,
} from "../cardActions";
import { mensagemDeErro } from "@/lib/mensagem-erro";

/**
 * Checklists do card, no padrão Trello: várias por card, cada uma com sua
 * barra de progresso.
 *
 * Serve para o que a impressão 3D pede — "Impressão", "Acabamento", "Envio" —
 * em vez de uma lista só e genérica.
 */
export default function Checklists({
	pedidoId,
	checklists,
}: {
	readonly pedidoId: string;
	readonly checklists: Checklist[];
}) {
	const [criando, setCriando] = useState(false);
	const [tituloNovo, setTituloNovo] = useState("");
	const [pendente, startTransition] = useTransition();
	const { showToast } = useToast();
	const router = useRouter();

	function agir(fn: () => Promise<unknown>, erro: string) {
		startTransition(async () => {
			try {
				await fn();
				router.refresh();
			} catch (e) {
				showToast(mensagemDeErro(e, erro), "error");
			}
		});
	}

	return (
		<Card
			title="Checklists"
			action={
				!criando ? (
					<Button variant="ghost" size="sm" onClick={() => setCriando(true)}>
						<Plus aria-hidden />
						Nova checklist
					</Button>
				) : undefined
			}
		>
			<div className="flex flex-col gap-4">
				{criando && (
					<div className="flex items-center gap-2">
						<Input
							autoFocus
							className="flex-1"
							value={tituloNovo}
							onChange={e => setTituloNovo(e.target.value)}
							onKeyDown={e => {
								if (e.key === "Enter" && tituloNovo.trim()) {
									agir(
										() => criarChecklist(pedidoId, tituloNovo.trim()),
										"Não foi possível criar"
									);
									setTituloNovo("");
									setCriando(false);
								}
								if (e.key === "Escape") {
									setTituloNovo("");
									setCriando(false);
								}
							}}
							placeholder="Ex: Acabamento"
							aria-label="Título da nova checklist"
						/>
						<Button
							size="sm"
							disabled={!tituloNovo.trim() || pendente}
							onClick={() => {
								agir(
									() => criarChecklist(pedidoId, tituloNovo.trim()),
									"Não foi possível criar"
								);
								setTituloNovo("");
								setCriando(false);
							}}
						>
							Criar
						</Button>
						<Button
							variant="ghost"
							size="sm"
							onClick={() => {
								setTituloNovo("");
								setCriando(false);
							}}
						>
							Cancelar
						</Button>
					</div>
				)}

				{checklists.length === 0 && !criando && (
					<EmptyState
						titulo="Nenhuma checklist ainda"
						descricao="Útil para quebrar o trabalho em etapas — impressão, acabamento, embalagem."
						acao={
							<Button variant="outline" size="sm" onClick={() => setCriando(true)}>
								<Plus aria-hidden />
								Criar a primeira
							</Button>
						}
					/>
				)}

				{checklists.map(cl => (
					<ChecklistBloco
						key={cl.checklist_id}
						checklist={cl}
						pendente={pendente}
						onAgir={agir}
					/>
				))}
			</div>
		</Card>
	);
}

function ChecklistBloco({
	checklist,
	pendente,
	onAgir,
}: {
	readonly checklist: Checklist;
	readonly pendente: boolean;
	readonly onAgir: (fn: () => Promise<unknown>, erro: string) => void;
}) {
	const [textoNovo, setTextoNovo] = useState("");

	const total = checklist.itens.length;
	const feitos = checklist.itens.filter(i => i.concluido).length;
	const pct = total > 0 ? Math.round((feitos / total) * 100) : 0;

	function adicionar() {
		const texto = textoNovo.trim();
		if (!texto) return;
		onAgir(
			() => adicionarItemChecklist(checklist.checklist_id, texto),
			"Não foi possível adicionar"
		);
		setTextoNovo("");
	}

	return (
		<div className="rounded-nested border border-hairline p-3">
			<div className="mb-2 flex items-center justify-between gap-2">
				<h3 className="text-sm font-medium text-ink">{checklist.titulo}</h3>
				<div className="flex shrink-0 items-center gap-2">
					<span className="text-xs text-mid-gray tabular-nums">
						{feitos}/{total}
					</span>
					<button
						type="button"
						onClick={() => {
							if (
								window.confirm(
									`Remover a checklist "${checklist.titulo}" e seus ${total} ${total === 1 ? "item" : "itens"}?`
								)
							) {
								onAgir(
									() => removerChecklist(checklist.checklist_id),
									"Não foi possível remover"
								);
							}
						}}
						title="Remover checklist"
						aria-label={`Remover a checklist ${checklist.titulo}`}
						className="inline-flex size-7 cursor-pointer items-center justify-center rounded-nested text-ink/60 transition-colors hover:bg-canvas hover:text-danger"
					>
						<Trash2 aria-hidden className="size-4" />
					</button>
				</div>
			</div>

			{total > 0 && (
				<div
					role="progressbar"
					aria-label={`Progresso de ${checklist.titulo}`}
					aria-valuenow={pct}
					aria-valuemin={0}
					aria-valuemax={100}
					className="mb-2.5 h-1.5 overflow-hidden rounded-full bg-canvas"
				>
					<div
						className={`h-full rounded-full transition-all ${
							pct === 100 ? "bg-success" : "bg-primary"
						}`}
						style={{ width: `${pct}%` }}
					/>
				</div>
			)}

			<ul className="flex flex-col gap-0.5">
				{checklist.itens.map(item => (
					<li key={item.item_id} className="group flex items-start gap-2">
						<input
							type="checkbox"
							checked={item.concluido}
							disabled={pendente}
							onChange={e =>
								onAgir(
									() => marcarItemChecklist(item.item_id, e.target.checked),
									"Não foi possível marcar"
								)
							}
							className="mt-1 size-4 shrink-0 cursor-pointer rounded-sm accent-primary"
						/>
						<span
							className={`flex-1 text-sm ${
								item.concluido ? "text-mid-gray line-through" : "text-ink"
							}`}
						>
							{item.texto}
						</span>
						<button
							type="button"
							onClick={() =>
								onAgir(
									() => removerItemChecklist(item.item_id),
									"Não foi possível remover"
								)
							}
							title="Remover item"
							aria-label={`Remover o item ${item.texto}`}
							className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-nested text-ink/60 opacity-0 transition-opacity hover:text-danger group-hover:opacity-100 focus-visible:opacity-100"
						>
							<X aria-hidden className="size-4" />
						</button>
					</li>
				))}
			</ul>

			<Input
				className="mt-2"
				value={textoNovo}
				onChange={e => setTextoNovo(e.target.value)}
				onKeyDown={e => {
					if (e.key === "Enter") {
						e.preventDefault();
						adicionar();
					}
				}}
				onBlur={adicionar}
				placeholder="Adicionar item"
				aria-label={`Adicionar item em ${checklist.titulo}`}
			/>
		</div>
	);
}
