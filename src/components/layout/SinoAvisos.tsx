"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell } from "lucide-react";
import {
	carregarAvisos,
	marcarAvisoLido,
	marcarTodosLidos,
	type Avisos,
} from "@/app/(app)/avisos/actions";
import { quandoFoi } from "@/modules/aviso/aviso";
import AparelhoAvisos, { sincronizarEsteAparelho } from "./AparelhoAvisos";

/**
 * O sininho da barra de cima: quem marcou você, quem passou um card para
 * você.
 *
 * O número se atualiza sozinho ao trocar de página, ao voltar para a aba,
 * a cada minuto com a aba à vista e na hora em que chega um aviso no
 * aparelho (o service worker avisa as abas abertas). Sem Realtime do
 * Supabase: para duas pessoas, um minuto de atraso no número não muda nada,
 * e a notificação do aparelho já chega na hora.
 *
 * Sem a migration 038 o sininho não aparece — melhor que um sino que
 * nunca toca.
 */

const INTERVALO = 60_000;

export function SinoAvisos() {
	const [dados, setDados] = useState<Avisos | null>(null);
	const [aberto, setAberto] = useState(false);
	const caixa = useRef<HTMLDivElement>(null);
	const botao = useRef<HTMLButtonElement>(null);
	const pathname = usePathname();

	const atualizar = useCallback(async () => {
		try {
			setDados(await carregarAvisos());
		} catch {
			// Sem rede: fica o que já estava na tela.
		}
	}, []);

	useEffect(() => {
		void atualizar();
	}, [atualizar, pathname]);

	useEffect(() => {
		void sincronizarEsteAparelho();

		const seVisivel = () => {
			if (document.visibilityState === "visible") void atualizar();
		};
		const doServiceWorker = (e: MessageEvent) => {
			if ((e.data as { tipo?: string } | null)?.tipo === "aviso") void atualizar();
		};
		document.addEventListener("visibilitychange", seVisivel);
		navigator.serviceWorker?.addEventListener("message", doServiceWorker);
		const relogio = setInterval(seVisivel, INTERVALO);
		return () => {
			document.removeEventListener("visibilitychange", seVisivel);
			navigator.serviceWorker?.removeEventListener("message", doServiceWorker);
			clearInterval(relogio);
		};
	}, [atualizar]);

	// Fecha com Esc (devolvendo o foco ao sino) e com toque fora.
	useEffect(() => {
		if (!aberto) return;
		const fora = (e: PointerEvent) => {
			if (!caixa.current?.contains(e.target as Node)) setAberto(false);
		};
		const esc = (e: KeyboardEvent) => {
			if (e.key !== "Escape") return;
			setAberto(false);
			botao.current?.focus();
		};
		document.addEventListener("pointerdown", fora);
		document.addEventListener("keydown", esc);
		return () => {
			document.removeEventListener("pointerdown", fora);
			document.removeEventListener("keydown", esc);
		};
	}, [aberto]);

	if (dados && !dados.disponivel) return null;

	const naoLidos = dados?.naoLidos ?? 0;

	function abrir(id: string, lido: boolean) {
		setAberto(false);
		if (lido) return;
		// Na tela já sai como lido; o servidor confirma depois.
		setDados(d =>
			d
				? {
						...d,
						naoLidos: Math.max(0, d.naoLidos - 1),
						avisos: d.avisos.map(a => (a.id === id ? { ...a, lido: true } : a)),
					}
				: d
		);
		marcarAvisoLido(id).catch(() => void atualizar());
	}

	function lerTodos() {
		setDados(d =>
			d ? { ...d, naoLidos: 0, avisos: d.avisos.map(a => ({ ...a, lido: true })) } : d
		);
		marcarTodosLidos().catch(() => void atualizar());
	}

	return (
		<div ref={caixa} className="relative">
			<button
				ref={botao}
				type="button"
				onClick={() => {
					setAberto(a => !a);
					if (!aberto) void atualizar();
				}}
				aria-expanded={aberto}
				aria-haspopup="dialog"
				aria-label={naoLidos > 0 ? `Avisos: ${naoLidos} não lidos` : "Avisos"}
				title="Avisos"
				className="relative inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-control text-mid-gray transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
			>
				<Bell aria-hidden className="size-4" />
				{naoLidos > 0 && (
					<span
						aria-hidden
						className="absolute top-1 right-1 h-4 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] leading-4 font-semibold text-white tabular-nums"
					>
						{naoLidos > 9 ? "9+" : naoLidos}
					</span>
				)}
			</button>

			{aberto && (
				<PainelAvisos dados={dados} onAbrir={abrir} onLerTodos={lerTodos} />
			)}
		</div>
	);
}

/**
 * A lista que o sino abre. Separada do sino para a lista poder ser vista
 * com dados de exemplo, sem banco.
 */
export function PainelAvisos({
	dados,
	onAbrir,
	onLerTodos,
}: {
	readonly dados: Avisos | null;
	readonly onAbrir: (id: string, lido: boolean) => void;
	readonly onLerTodos: () => void;
}) {
	const naoLidos = dados?.naoLidos ?? 0;
	return (
		<div
			role="dialog"
			aria-label="Avisos"
			className="fixed inset-x-2 top-14 z-50 flex max-h-[min(75vh,560px)] flex-col overflow-hidden rounded-card border border-hairline bg-paper shadow-card md:absolute md:inset-x-auto md:top-full md:right-0 md:mt-2 md:w-96"
		>
			<div className="flex items-center justify-between gap-3 px-4 pt-3 pb-2">
				<h2 className="text-sm font-semibold text-ink">Avisos</h2>
				{naoLidos > 0 && (
					<button
						type="button"
						onClick={onLerTodos}
						className="cursor-pointer text-xs text-accent hover:underline"
					>
						Marcar todos como lidos
					</button>
				)}
			</div>

			<div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
				{dados === null ? (
					<p className="px-2 py-6 text-center text-xs text-mid-gray">Carregando…</p>
				) : dados.avisos.length === 0 ? (
					<p className="px-2 py-6 text-center text-xs leading-relaxed text-mid-gray">
						Nenhum aviso ainda. Quando alguém marcar você num comentário ou passar um
						card para você, aparece aqui.
					</p>
				) : (
					<ul className="flex flex-col">
						{dados.avisos.map(a => (
							<li key={a.id}>
								<Link
									href={a.url}
									onClick={() => onAbrir(a.id, a.lido)}
									className="flex gap-2.5 rounded-nested px-2 py-2 transition-colors hover:bg-canvas focus-visible:outline-2 focus-visible:outline-primary"
								>
									<span
										aria-hidden
										className={`mt-1.5 size-2 shrink-0 rounded-full ${a.lido ? "" : "bg-primary"}`}
									/>
									<span className="min-w-0 flex-1">
										<span
											className={`block text-sm ${a.lido ? "text-ink-soft" : "font-medium text-ink"}`}
										>
											{a.titulo}
											{!a.lido && <span className="sr-only"> (não lido)</span>}
										</span>
										{a.corpo && (
											<span className="mt-0.5 line-clamp-2 block text-xs text-mid-gray">
												{a.corpo}
											</span>
										)}
										<span className="mt-0.5 block text-[11px] text-mid-gray">
											{quandoFoi(a.criadoEm)}
										</span>
									</span>
								</Link>
							</li>
						))}
					</ul>
				)}
			</div>

			<AparelhoAvisos />
		</div>
	);
}
