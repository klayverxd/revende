"use client";

import { useMemo, useState, useTransition } from "react";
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
import {
	frasearAtividade,
	montarLinhaDoTempo,
	type Atividade as LinhaAtividade,
} from "@/modules/pedido/atividade";
import type { Comentario } from "@/lib/queries/card";
import { comentar, removerComentario } from "../cardActions";
import { mensagemDeErro } from "@/lib/mensagem-erro";

/**
 * O que aconteceu com este card — comentários e histórico na mesma lista.
 *
 * Eram dois assuntos até a migration 035: o comentário ("a primeira placa
 * descolou") e o fato ("moveu para Imprimindo"). Separados em dois blocos,
 * entender a semana exigia cruzar horários com o olho. Juntos, a história se
 * lê de cima para baixo.
 *
 * Do mais recente primeiro, ao contrário do bloco de comentários antigo: a
 * pergunta é sempre "o que aconteceu agora", e com trinta linhas o mais novo
 * não pode ficar no fim.
 *
 * O autor vem de `criado_por` (DEFAULT auth.uid()), sem cadastro de perfil:
 * com equipe pequena, o começo do e-mail já identifica.
 */
export default function Atividade({
	pedidoId,
	comentarios,
	atividades,
	nomes,
}: {
	readonly pedidoId: string;
	readonly comentarios: Comentario[];
	readonly atividades: LinhaAtividade[];
	/** `id → nome` da equipe, para a frase dizer quem virou responsável. */
	readonly nomes: Record<string, string>;
}) {
	const [escrevendo, setEscrevendo] = useState(false);
	const [soComentarios, setSoComentarios] = useState(false);
	const [pendente, startTransition] = useTransition();
	const { showToast } = useToast();
	const router = useRouter();

	const linhas = useMemo(
		() => montarLinhaDoTempo(comentarios, soComentarios ? [] : atividades),
		[comentarios, atividades, soComentarios]
	);

	/** Quem dá para marcar com @ — e cujo @ sai destacado no comentário. */
	const pessoas = useMemo(
		() => Object.entries(nomes).map(([id, nome]) => ({ id, nome })),
		[nomes]
	);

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
					mensagemDeErro(e, "Não foi possível comentar"),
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
					mensagemDeErro(e, "Não foi possível remover"),
					"error"
				);
			}
		});
	}

	return (
		<Card
			title="Atividade"
			action={
				/*
				 * O filtro só aparece quando há o que filtrar: num card novo,
				 * "Tudo / Só comentários" seria um controle para escolher entre
				 * nada e nada.
				 */
				atividades.length > 0 && comentarios.length > 0 ? (
					<div className="flex items-center gap-1">
						{[
							{ rotulo: "Tudo", valor: false },
							{ rotulo: "Só comentários", valor: true },
						].map(o => (
							<button
								key={o.rotulo}
								type="button"
								onClick={() => setSoComentarios(o.valor)}
								aria-pressed={soComentarios === o.valor}
								className={`cursor-pointer rounded-full px-2.5 py-1 text-xs transition-colors ${
									soComentarios === o.valor
										? "bg-primary-soft text-ink"
										: "text-mid-gray hover:text-ink"
								}`}
							>
								{o.rotulo}
							</button>
						))}
					</div>
				) : comentarios.length > 0 ? (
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
						placeholder="O que aconteceu com este pedido? Use @ para avisar alguém."
						minRows={3}
						salvando={pendente}
						rotuloSalvar="Comentar"
						pessoas={pessoas}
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

				{linhas.length === 0 && !escrevendo && (
					<p className="text-xs text-mid-gray">
						{soComentarios
							? "Nenhum comentário ainda."
							: "Nada registrado ainda. Serve para lembrar o que foi combinado."}
					</p>
				)}

				<ul className="flex flex-col gap-3">
					{linhas.map(linha =>
						linha.tipo === "comentario" ? (
							<li key={linha.id} className="group flex gap-2.5">
								<Inicial nome={linha.dado.autor} />
								<div className="min-w-0 flex-1">
									<div className="flex items-center gap-2">
										<span className="text-xs font-medium text-ink">
											{linha.dado.autor ?? "—"}
										</span>
										<span className="text-[11px] text-mid-gray">
											{fmtDataHora(linha.created_at)}
										</span>
										<button
											type="button"
											onClick={() => remover(linha.id)}
											title="Remover comentário"
											aria-label="Remover comentário"
											className="ml-auto inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-nested text-ink/60 opacity-0 transition-opacity hover:text-danger group-hover:opacity-100 focus-visible:opacity-100"
										>
											<Trash2 aria-hidden className="size-3.5" />
										</button>
									</div>
									<div className="mt-0.5 rounded-nested bg-canvas px-2.5 py-1.5">
										<Markdown pessoas={pessoas}>{linha.dado.texto_md}</Markdown>
									</div>
								</div>
							</li>
						) : (
							/*
							 * O fato é uma linha só, sem caixa: ele não é conteúdo, é
							 * carimbo. Dar a ele a mesma moldura do comentário faria
							 * trinta carimbos afogarem os três comentários que importam.
							 */
							<li key={linha.id} className="flex items-start gap-2.5">
								<span
									aria-hidden
									className="mt-1.5 ml-2.5 size-1.5 shrink-0 rounded-full bg-hairline"
								/>
								<p className="min-w-0 flex-1 text-xs leading-relaxed text-mid-gray">
									<span className="font-medium text-ink">
										{linha.dado.autor ?? "Alguém"}
									</span>{" "}
									{frasearAtividade(linha.dado, nomes)}
									<span className="text-[11px]">
										{" · "}
										{fmtDataHora(linha.created_at)}
									</span>
								</p>
							</li>
						)
					)}
				</ul>
			</div>
		</Card>
	);
}

function Inicial({ nome }: { readonly nome: string | null }) {
	return (
		<span
			title={nome ?? "Autor desconhecido"}
			className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white"
		>
			{(nome ?? "?").trim().charAt(0).toUpperCase()}
		</span>
	);
}
