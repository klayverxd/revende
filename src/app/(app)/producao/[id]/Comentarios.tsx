"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import {
	Badge,
	Card,
	EditorMarkdown,
	Markdown,
	useToast,
} from "@/components/ui";
import { fmtDataHora } from "@/lib/format";
import type { Comentario } from "@/lib/queries/card";
import { comentar, removerComentario } from "../cardActions";

/**
 * Comentários do card, em Markdown e em ordem cronológica.
 *
 * O autor vem de `criado_por` (DEFAULT auth.uid()), então funciona sem
 * cadastro de perfil: com equipe pequena, o começo do e-mail já identifica.
 */
export default function Comentarios({
	pedidoId,
	comentarios,
}: {
	readonly pedidoId: string;
	readonly comentarios: Comentario[];
}) {
	const [escrevendo, setEscrevendo] = useState(false);
	const [pendente, startTransition] = useTransition();
	const { showToast } = useToast();
	const router = useRouter();

	function enviar(texto: string) {
		const limpo = texto.trim();
		if (!limpo) return;
		startTransition(async () => {
			try {
				await comentar(pedidoId, limpo);
				setEscrevendo(false);
				router.refresh();
			} catch (e) {
				showToast(
					e instanceof Error ? e.message : "Não foi possível comentar",
					"error"
				);
			}
		});
	}

	function remover(comentarioId: string) {
		if (!window.confirm("Remover este comentário?")) return;
		startTransition(async () => {
			try {
				await removerComentario(comentarioId);
				router.refresh();
			} catch (e) {
				showToast(
					e instanceof Error ? e.message : "Não foi possível remover",
					"error"
				);
			}
		});
	}

	return (
		<Card
			title="Comentários"
			action={
				comentarios.length > 0 ? (
					<Badge variant="neutral">{comentarios.length}</Badge>
				) : undefined
			}
		>
			<div className="flex flex-col gap-3">
				{escrevendo ? (
					<EditorMarkdown
						valor=""
						onSalvar={enviar}
						onCancelar={() => setEscrevendo(false)}
						placeholder="O que aconteceu com este pedido?"
						minRows={3}
						salvando={pendente}
						rotuloSalvar="Comentar"
					/>
				) : (
					<button
						type="button"
						onClick={() => setEscrevendo(true)}
						className="w-full cursor-pointer rounded-nested bg-canvas px-3 py-2.5 text-left text-sm text-ink/70 transition-colors hover:text-ink"
					>
						Escrever um comentário…
					</button>
				)}

				{comentarios.length === 0 && !escrevendo && (
					<p className="text-xs text-mid-gray">
						Nada registrado ainda. Serve para lembrar o que foi combinado.
					</p>
				)}

				<ul className="flex flex-col gap-3">
					{comentarios.map(c => (
						<li key={c.comentario_id} className="group flex gap-2.5">
							<span
								title={c.autor ?? "Autor desconhecido"}
								className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white"
							>
								{(c.autor ?? "?").trim().charAt(0).toUpperCase()}
							</span>
							<div className="min-w-0 flex-1">
								<div className="flex items-center gap-2">
									<span className="text-xs font-medium text-ink">
										{c.autor ?? "—"}
									</span>
									<span className="text-[11px] text-mid-gray">
										{fmtDataHora(c.created_at)}
									</span>
									<button
										type="button"
										onClick={() => remover(c.comentario_id)}
										title="Remover comentário"
										aria-label="Remover comentário"
										className="ml-auto inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-nested text-ink/60 opacity-0 transition-opacity hover:text-danger group-hover:opacity-100 focus-visible:opacity-100"
									>
										<Trash2 aria-hidden className="size-3.5" />
									</button>
								</div>
								<div className="mt-0.5 rounded-nested bg-canvas px-2.5 py-1.5">
									<Markdown>{c.texto_md}</Markdown>
								</div>
							</div>
						</li>
					))}
				</ul>
			</div>
		</Card>
	);
}
