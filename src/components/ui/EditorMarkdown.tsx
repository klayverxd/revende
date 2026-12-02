"use client";

import { useEffect, useRef, useState } from "react";
import Markdown from "./Markdown";

/**
 * Editor de Markdown com abas Escrever / Visualizar.
 *
 * `Ctrl+Enter` (ou `Cmd+Enter`) salva, `Esc` descarta — os atalhos que quem
 * escreve em campo de texto espera. O textarea cresce com o conteúdo para não
 * obrigar a rolar dentro de um campo pequeno.
 */
export default function EditorMarkdown({
	valor,
	onSalvar,
	onCancelar,
	placeholder = "Escreva aqui. Markdown funciona: **negrito**, listas, tabelas…",
	minRows = 4,
	salvando = false,
	rotuloSalvar = "Salvar",
}: {
	readonly valor: string;
	readonly onSalvar: (texto: string) => void;
	readonly onCancelar?: () => void;
	readonly placeholder?: string;
	readonly minRows?: number;
	readonly salvando?: boolean;
	readonly rotuloSalvar?: string;
}) {
	const [texto, setTexto] = useState(valor);
	const [aba, setAba] = useState<"escrever" | "visualizar">("escrever");
	const ref = useRef<HTMLTextAreaElement>(null);

	useEffect(() => {
		setTexto(valor);
	}, [valor]);

	/**
	 * O foco vai para o texto assim que o editor aparece.
	 *
	 * Ele nunca está na tela por conta própria: só existe depois de um clique
	 * em "Adicionar uma descrição", em "Escrever um comentário" ou na aba
	 * Escrever. Sem isto o clique abria o campo e não o ativava, e escrever
	 * custava dois cliques — um para abrir, outro para pôr o cursor dentro.
	 *
	 * O cursor vai para o FIM do que já está escrito. Editar uma descrição é
	 * quase sempre continuar, e cursor antes da primeira letra faz quem digita
	 * empurrar o texto antigo para a frente.
	 *
	 * Depende de `aba` e não só da montagem porque voltar de Visualizar para
	 * Escrever tem o mesmo problema: o foco ficaria no botão da aba.
	 */
	useEffect(() => {
		if (aba !== "escrever") return;
		const el = ref.current;
		if (!el) return;
		el.focus();
		const fim = el.value.length;
		el.setSelectionRange(fim, fim);
	}, [aba]);

	// Cresce com o conteúdo.
	useEffect(() => {
		const el = ref.current;
		if (!el || aba !== "escrever") return;
		el.style.height = "auto";
		el.style.height = `${el.scrollHeight}px`;
	}, [texto, aba]);

	const mudou = texto !== valor;

	return (
		<div className="border border-hairline rounded-lg overflow-hidden bg-paper">
			<div className="flex items-center gap-1 border-b border-hairline bg-canvas px-1.5 py-1">
				{(["escrever", "visualizar"] as const).map(a => (
					<button
						key={a}
						type="button"
						onClick={() => setAba(a)}
						className={`text-xs px-2 py-1 rounded font-medium transition-colors ${
							aba === a
								? "bg-paper text-ink shadow-sm"
								: "text-mid-gray hover:text-ink"
						}`}
					>
						{a === "escrever" ? "Escrever" : "Visualizar"}
					</button>
				))}
				<span className="ml-auto text-[10px] text-mid-gray pr-1 hidden sm:inline">
					Ctrl+Enter salva
				</span>
			</div>

			{aba === "escrever" ? (
				<textarea
					ref={ref}
					value={texto}
					onChange={e => setTexto(e.target.value)}
					onKeyDown={e => {
						if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
							e.preventDefault();
							onSalvar(texto);
						}
						if (e.key === "Escape" && onCancelar) {
							e.preventDefault();
							onCancelar();
						}
					}}
					rows={minRows}
					placeholder={placeholder}
					disabled={salvando}
					className="w-full px-3 py-2 text-sm resize-none outline-none min-h-24 disabled:opacity-60 placeholder:text-mid-gray"
				/>
			) : (
				<div className="px-3 py-2 min-h-24">
					{texto.trim() ? (
						<Markdown>{texto}</Markdown>
					) : (
						<p className="text-sm text-mid-gray">Nada para visualizar.</p>
					)}
				</div>
			)}

			<div className="flex items-center gap-2 border-t border-hairline px-2 py-1.5">
				<button
					type="button"
					onClick={() => onSalvar(texto)}
					disabled={salvando || !mudou}
					className="text-xs font-medium bg-canvas0 text-white rounded px-2.5 py-1 hover:bg-primary-hover disabled:opacity-50 transition-colors"
				>
					{salvando ? "Salvando…" : rotuloSalvar}
				</button>
				{onCancelar && (
					<button
						type="button"
						onClick={onCancelar}
						className="text-xs text-mid-gray hover:text-ink"
					>
						Cancelar
					</button>
				)}
			</div>
		</div>
	);
}
