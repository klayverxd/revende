"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { Download, LogOut } from "lucide-react";
import { APP_NOME, isNavItemActive, navGroups } from "./nav-config";
import { signOutAction } from "@/app/(app)/actions";

type Props = {
	user: User;
	/** Logo horizontal para fundo escuro, quando já tiver sido enviada. */
	logo?: { url: string; descricao: string | null } | null;
	nomeCurto?: string;
	lema?: string;
};

interface BeforeInstallPromptEvent extends Event {
	prompt: () => Promise<void>;
	userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const ITEM_BASE =
	"flex items-center gap-2.5 rounded-control px-3 py-2 text-sm transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export function Sidebar({ user, logo, nomeCurto, lema }: Props) {
	const pathname = usePathname();
	const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

	useEffect(() => {
		const handler = (e: Event) => {
			e.preventDefault();
			setInstallPrompt(e as BeforeInstallPromptEvent);
		};
		window.addEventListener("beforeinstallprompt", handler);
		return () => window.removeEventListener("beforeinstallprompt", handler);
	}, []);

	async function handleInstall() {
		if (!installPrompt) return;
		await installPrompt.prompt();
		const { outcome } = await installPrompt.userChoice;
		if (outcome === "accepted") setInstallPrompt(null);
	}

	return (
		<aside className="fixed inset-y-0 left-0 z-30 hidden w-[196px] flex-col bg-rail md:flex">
			<div className="shrink-0 px-5 py-5">
				{logo ? (
					/*
					 * Sem `next/image`: o domínio do Storage muda de projeto para
					 * projeto e teria de entrar na configuração do Next. São poucos KB.
					 */
					/* eslint-disable-next-line @next/next/no-img-element */
					<img
						src={logo.url}
						alt={logo.descricao ?? nomeCurto ?? APP_NOME}
						className="h-7 w-auto max-w-full object-contain object-left"
					/>
				) : (
					<p className="text-base leading-none font-semibold tracking-tight text-ink">
						{nomeCurto ?? APP_NOME}
					</p>
				)}
				<p className="mt-1.5 text-xs text-mid-gray">{lema ?? "Gestão da oficina"}</p>
			</div>

			<nav aria-label="Navegação principal" className="flex-1 overflow-y-auto px-2 py-2">
				{navGroups.map(group => (
					<div key={group.label} className="mb-4 last:mb-0">
						<p className="mb-1 px-3 text-xs font-medium text-mid-gray select-none">
							{group.label}
						</p>
						{group.items.map(item => {
							const ativo = isNavItemActive(pathname, item.href);
							const Icone = item.icon;
							return (
								<Link
									key={item.href}
									href={item.href}
									aria-current={ativo ? "page" : undefined}
									className={`${ITEM_BASE} mb-0.5 ${
										ativo
											? "bg-primary font-medium text-white"
											: "text-ink hover:bg-canvas"
									}`}
								>
									<Icone
										aria-hidden
										className={`size-4 shrink-0 ${ativo ? "text-white" : "text-mid-gray"}`}
									/>
									{item.label}
								</Link>
							);
						})}
					</div>
				))}
			</nav>

			<div className="shrink-0 px-2 py-3">
				<p className="mb-1 truncate px-3 text-xs text-mid-gray" title={user.email}>
					{user.email}
				</p>
				{installPrompt && (
					<button
						type="button"
						onClick={handleInstall}
						className={`${ITEM_BASE} w-full cursor-pointer text-ink hover:bg-canvas`}
					>
						<Download aria-hidden className="size-4 shrink-0 text-mid-gray" />
						Instalar app
					</button>
				)}
				<form action={signOutAction}>
					<button
						type="submit"
						className={`${ITEM_BASE} w-full cursor-pointer text-ink hover:bg-canvas`}
					>
						<LogOut aria-hidden className="size-4 shrink-0 text-mid-gray" />
						Sair
					</button>
				</form>
			</div>
		</aside>
	);
}
