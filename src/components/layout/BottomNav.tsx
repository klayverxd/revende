"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Download, LayoutGrid } from "lucide-react";
import { PASSOS_INSTALACAO } from "@/modules/aparelho/instalacao";
import { bottomNavItems, isNavItemActive, navGroups } from "./nav-config";
import { useInstalarApp } from "./instalar-app";

/** Alvo de toque de 44px e rótulo de 11px: é a barra usada em pé, na loja. */
const ITEM = "flex flex-1 flex-col items-center justify-center gap-1 py-2.5 transition-colors";

export function BottomNav() {
	const pathname = usePathname();
	const [gavetaAberta, setGavetaAberta] = useState(false);
	const [passosAbertos, setPassosAbertos] = useState(false);
	const { como, instalar } = useInstalarApp();
	const passos = como === "iphone" || como === "menu-do-navegador" ? PASSOS_INSTALACAO[como] : null;

	return (
		<>
			{gavetaAberta && (
				<button
					type="button"
					aria-label="Fechar menu"
					className="fixed inset-0 z-40 w-full cursor-default bg-ink/40 md:hidden"
					onClick={() => setGavetaAberta(false)}
				/>
			)}

			<div
				className={`fixed inset-x-0 bottom-[57px] z-50 max-h-[calc(100dvh-72px)] overflow-y-auto overscroll-contain rounded-t-card border-t border-hairline bg-paper transition-transform duration-200 ease-out md:hidden motion-reduce:transition-none ${
					gavetaAberta ? "translate-y-0" : "translate-y-full"
				}`}
				aria-hidden={!gavetaAberta}
			>
				<div className="px-4 pt-3 pb-2">
					<div className="mx-auto mb-4 h-1 w-10 rounded-full bg-hairline" />
					{navGroups.map(group => (
						<div key={group.label} className="mb-3">
							<p className="mb-1.5 text-xs font-medium text-mid-gray">{group.label}</p>
							<div className="flex flex-col gap-0.5">
								{group.items.map(item => {
									const ativo = isNavItemActive(pathname, item.href);
									const Icone = item.icon;
									return (
										<Link
											key={item.href}
											href={item.href}
											onClick={() => setGavetaAberta(false)}
											aria-current={ativo ? "page" : undefined}
											tabIndex={gavetaAberta ? undefined : -1}
											className={`flex items-center gap-2.5 rounded-control px-3 py-2.5 text-sm font-medium transition-colors ${
												ativo ? "bg-primary-soft text-accent" : "text-ink hover:bg-canvas"
											}`}
										>
											<Icone
												aria-hidden
												className={`size-4 shrink-0 ${ativo ? "text-accent" : "text-mid-gray"}`}
											/>
											{item.label}
										</Link>
									);
								})}
							</div>
						</div>
					))}

					{/*
					 * Instalar como app. No Chrome um toque abre a instalação; no
					 * iPhone e nos navegadores sem esse caminho, o toque mostra o
					 * passo a passo — um botão que não faz nada ensinaria a pessoa
					 * a não confiar nele. Já instalado, some.
					 */}
					{como && como !== "instalado" && (
						<div className="mb-2 border-t border-hairline pt-3">
							<button
								type="button"
								onClick={() =>
									como === "botao" ? void instalar() : setPassosAbertos(v => !v)
								}
								aria-expanded={passos ? passosAbertos : undefined}
								tabIndex={gavetaAberta ? undefined : -1}
								className="flex w-full cursor-pointer items-center gap-2.5 rounded-control px-3 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-canvas"
							>
								<Download aria-hidden className="size-4 shrink-0 text-mid-gray" />
								<span className="flex-1 text-left">Instalar app</span>
								{passos && (
									<ChevronDown
										aria-hidden
										className={`size-4 shrink-0 text-mid-gray transition-transform motion-reduce:transition-none ${
											passosAbertos ? "rotate-180" : ""
										}`}
									/>
								)}
							</button>
							{passos && passosAbertos && (
								<ol className="mx-3 mt-1 mb-1 flex list-decimal flex-col gap-1 rounded-nested bg-canvas py-2.5 pr-3 pl-8 text-sm text-ink-soft">
									{passos.map(p => (
										<li key={p}>{p}</li>
									))}
								</ol>
							)}
						</div>
					)}
				</div>
			</div>

			<nav
				aria-label="Navegação"
				className="safe-area-inset-bottom fixed inset-x-0 bottom-0 z-60 flex border-t border-hairline bg-paper md:hidden"
			>
				{bottomNavItems.map(item => {
					const ativo = isNavItemActive(pathname, item.href);
					const Icone = item.icon;
					return (
						<Link
							key={item.href}
							href={item.href}
							aria-current={ativo ? "page" : undefined}
							className={`${ITEM} ${ativo ? "text-accent" : "text-mid-gray"}`}
						>
							<Icone aria-hidden className="size-5" />
							<span className="text-[11px] leading-none font-medium">{item.label}</span>
						</Link>
					);
				})}
				<button
					type="button"
					onClick={() => setGavetaAberta(v => !v)}
					aria-expanded={gavetaAberta}
					className={`${ITEM} cursor-pointer ${gavetaAberta ? "text-accent" : "text-mid-gray"}`}
				>
					<LayoutGrid aria-hidden className="size-5" />
					<span className="text-[11px] leading-none font-medium">Mais</span>
				</button>
			</nav>
		</>
	);
}
