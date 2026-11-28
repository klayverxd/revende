"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid } from "lucide-react";
import { bottomNavItems, isNavItemActive, navGroups } from "./nav-config";

/** Alvo de toque de 44px e rótulo de 11px: é a barra usada em pé, na loja. */
const ITEM = "flex flex-1 flex-col items-center justify-center gap-1 py-2.5 transition-colors";

export function BottomNav() {
	const pathname = usePathname();
	const [gavetaAberta, setGavetaAberta] = useState(false);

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
				className={`fixed inset-x-0 bottom-[57px] z-50 rounded-t-card border-t border-hairline bg-paper transition-transform duration-200 ease-out md:hidden motion-reduce:transition-none ${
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
												ativo ? "bg-primary-soft text-primary" : "text-ink hover:bg-canvas"
											}`}
										>
											<Icone
												aria-hidden
												className={`size-4 shrink-0 ${ativo ? "text-primary" : "text-mid-gray"}`}
											/>
											{item.label}
										</Link>
									);
								})}
							</div>
						</div>
					))}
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
							className={`${ITEM} ${ativo ? "text-primary" : "text-mid-gray"}`}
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
					className={`${ITEM} cursor-pointer ${gavetaAberta ? "text-primary" : "text-mid-gray"}`}
				>
					<LayoutGrid aria-hidden className="size-5" />
					<span className="text-[11px] leading-none font-medium">Mais</span>
				</button>
			</nav>
		</>
	);
}
