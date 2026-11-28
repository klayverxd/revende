"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button, useToast } from "@/components/ui";
import type { ColunaEsteira } from "@/modules/pedido/status";
import { criarCardRapido } from "./actions";

/**
 * Captura rápida: um campo, Enter, pronto.
 *
 * É a correção direta da dor que motivou esta fase — pedido que passa sem
 * anotação porque abrir o formulário completo dá trabalho no meio do
 * atendimento. Só o título é obrigatório; cliente, itens, preço e custo entram
 * depois, no card.
 *
 * O campo NÃO fecha ao salvar: quem está anotando geralmente tem mais de uma
 * coisa para anotar.
 */
export default function CapturaRapida({
	coluna,
}: {
	readonly coluna: ColunaEsteira;
}) {
	const [aberto, setAberto] = useState(false);
	const [titulo, setTitulo] = useState("");
	const [salvando, startTransition] = useTransition();
	const inputRef = useRef<HTMLTextAreaElement>(null);
	const { showToast } = useToast();
	const router = useRouter();

	function salvar() {
		const texto = titulo.trim();
		if (!texto) return;

		startTransition(async () => {
			try {
				await criarCardRapido({ titulo: texto, colunaId: coluna.id });
				setTitulo("");
				inputRef.current?.focus();
				router.refresh();
			} catch (e) {
				showToast(
					e instanceof Error ? e.message : "Não foi possível criar o card",
					"error"
				);
			}
		});
	}

	function fechar() {
		setAberto(false);
		setTitulo("");
	}

	if (!aberto) {
		return (
			<button
				type="button"
				onClick={() => {
					setAberto(true);
					// O foco tem que esperar o textarea existir.
					requestAnimationFrame(() => inputRef.current?.focus());
				}}
				className="flex min-h-10 w-full cursor-pointer items-center gap-1.5 rounded-nested px-2 py-2 text-left text-xs font-medium text-ink/70 transition-colors hover:bg-primary-soft hover:text-primary"
			>
				<Plus aria-hidden className="size-4" />
				Adicionar card
			</button>
		);
	}

	return (
		<div className="rounded-nested border border-hairline bg-paper p-2 shadow-card">
			<textarea
				ref={inputRef}
				value={titulo}
				onChange={e => setTitulo(e.target.value)}
				onKeyDown={e => {
					// Enter salva; Shift+Enter quebra linha; Esc desiste.
					if (e.key === "Enter" && !e.shiftKey) {
						e.preventDefault();
						salvar();
					}
					if (e.key === "Escape") fechar();
				}}
				onBlur={() => {
					// Sai sem texto = desistiu. Com texto, mantém aberto para não
					// perder o que foi digitado por um clique fora acidental.
					if (!titulo.trim()) fechar();
				}}
				rows={2}
				placeholder={`Anotar em "${coluna.titulo}"…`}
				disabled={salvando}
				className="w-full resize-none text-sm text-ink outline-none placeholder:text-ink/60 disabled:opacity-60"
			/>
			<div className="mt-1.5 flex flex-wrap items-center gap-2">
				<Button
					size="sm"
					onClick={salvar}
					disabled={!titulo.trim()}
					loading={salvando}
				>
					{salvando ? "Salvando…" : "Adicionar"}
				</Button>
				<Button variant="ghost" size="sm" onClick={fechar}>
					Cancelar
				</Button>
				<span className="ml-auto text-[10px] text-mid-gray">Enter salva</span>
			</div>
		</div>
	);
}
