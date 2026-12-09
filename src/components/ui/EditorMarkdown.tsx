"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
	consultaDeMencao,
	filtrarPessoas,
	inserirMencao,
	type Pessoa,
} from "@/modules/aviso/mencao";
import Markdown from "./Markdown";

/**
 * Editor de Markdown com abas Escrever / Visualizar.
 *
 * `Ctrl+Enter` (ou `Cmd+Enter`) salva, `Esc` descarta — os atalhos que quem
 * escreve em campo de texto espera. O textarea cresce com o conteúdo para não
 * obrigar a rolar dentro de um campo pequeno.
 *
 * Com `pessoas`, digitar @ abre a lista da equipe logo abaixo do texto:
 * setas escolhem, Enter ou Tab completam, Esc fecha só a lista. A lista fica
 * embaixo do campo, não colada no cursor — no celular o teclado cobre o que
 * estiver perto do cursor, e embaixo do campo ela continua à vista.
 */
export default function EditorMarkdown({
	valor,
	onSalvar,
	onCancelar,
	placeholder = "Escreva aqui. Markdown funciona: **negrito**, listas, tabelas…",
	minRows = 4,
	salvando = false,
	rotuloSalvar = "Salvar",
	pessoas,
}: {
	readonly valor: string;
	readonly onSalvar: (texto: string) => void;
	readonly onCancelar?: () => void;
	readonly placeholder?: string;
	readonly minRows?: number;
	readonly salvando?: boolean;
	readonly rotuloSalvar?: string;
	/** Quem pode ser marcado com @. Sem isto, o @ é só um caractere. */
	readonly pessoas?: readonly Pessoa[];
}) {
	const [texto, setTexto] = useState(valor);
	const [aba, setAba] = useState<"escrever" | "visualizar">("escrever");
	const ref = useRef<HTMLTextAreaElement>(null);
	const idLista = useId();

	// O @ que está sendo digitado (null = não há lista aberta) e a opção ativa.
	const [consulta, setConsulta] = useState<string | null>(null);
	const [ativa, setAtiva] = useState(0);
	const cursorPendente = useRef<number | null>(null);

	const sugestoes =
		pessoas && pessoas.length > 0 && consulta !== null ? filtrarPessoas(pessoas, consulta) : [];
	const listaAberta = sugestoes.length > 0;

	/** Relê o @ antes do cursor — a cada tecla, clique ou toque no texto. */
	function lerConsulta(el: HTMLTextAreaElement) {
		if (!pessoas || pessoas.length === 0) return;
		const nova =
			el.selectionStart === el.selectionEnd
				? consultaDeMencao(el.value.slice(0, el.selectionStart))
				: null;
		if (nova === consulta) return;
		setConsulta(nova);
		setAtiva(0);
	}

	function escolher(pessoa: Pessoa) {
		const el = ref.current;
		if (!el) return;
		const r = inserirMencao(texto, el.selectionStart, pessoa.nome);
		cursorPendente.current = r.cursor;
		setTexto(r.texto);
		setConsulta(null);
	}

	// O cursor vai para depois do nome escolhido, não para o fim do texto.
	useEffect(() => {
		const el = ref.current;
		if (!el || cursorPendente.current === null) return;
		el.focus();
		el.setSelectionRange(cursorPendente.current, cursorPendente.current);
		cursorPendente.current = null;
	}, [texto]);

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
					{pessoas && pessoas.length > 0 ? "@ marca alguém · " : ""}Ctrl+Enter salva
				</span>
			</div>

			{aba === "escrever" ? (
				<textarea
					ref={ref}
					value={texto}
					onChange={e => {
						setTexto(e.target.value);
						lerConsulta(e.target);
					}}
					onSelect={e => lerConsulta(e.currentTarget)}
					onBlur={() => setConsulta(null)}
					aria-autocomplete={pessoas ? "list" : undefined}
					aria-controls={listaAberta ? idLista : undefined}
					aria-activedescendant={listaAberta ? `${idLista}-${ativa}` : undefined}
					onKeyDown={e => {
						if (listaAberta && !e.ctrlKey && !e.metaKey) {
							if (e.key === "ArrowDown" || e.key === "ArrowUp") {
								e.preventDefault();
								const passo = e.key === "ArrowDown" ? 1 : -1;
								setAtiva(a => (a + passo + sugestoes.length) % sugestoes.length);
								return;
							}
							if (e.key === "Enter" || e.key === "Tab") {
								e.preventDefault();
								escolher(sugestoes[Math.min(ativa, sugestoes.length - 1)]!);
								return;
							}
							if (e.key === "Escape") {
								// Fecha só a lista: o rascunho continua aberto.
								e.preventDefault();
								setConsulta(null);
								return;
							}
						}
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
						<Markdown pessoas={pessoas}>{texto}</Markdown>
					) : (
						<p className="text-sm text-mid-gray">Nada para visualizar.</p>
					)}
				</div>
			)}

			{aba === "escrever" && listaAberta && (
				<ul
					id={idLista}
					role="listbox"
					aria-label="Marcar alguém da equipe"
					className="flex flex-col gap-0.5 border-t border-hairline bg-canvas p-1"
				>
					{sugestoes.map((p, i) => (
						<li
							key={p.id}
							id={`${idLista}-${i}`}
							role="option"
							aria-selected={i === ativa}
							// mousedown, não click: o click viria depois do blur do texto,
							// que já teria fechado a lista.
							onMouseDown={e => {
								e.preventDefault();
								escolher(p);
							}}
							onMouseEnter={() => setAtiva(i)}
							className={`flex min-h-9 cursor-pointer items-center gap-2 rounded-nested px-2.5 text-sm ${
								i === ativa ? "bg-primary-soft text-ink" : "text-ink-soft"
							}`}
						>
							<span
								aria-hidden
								className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white"
							>
								{p.nome.charAt(0).toUpperCase()}
							</span>
							<span className="truncate">@{p.nome}</span>
						</li>
					))}
				</ul>
			)}

			<div className="flex items-center gap-2 border-t border-hairline px-2 py-1.5">
				<button
					type="button"
					onClick={() => onSalvar(texto)}
					disabled={salvando || !mudou}
					className="text-xs font-medium bg-primary text-white rounded px-2.5 py-1 hover:bg-primary-hover disabled:opacity-50 transition-colors"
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
