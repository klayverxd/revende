"use client";

import { usePathname } from "next/navigation";
import { usePageHeader } from "./page-header-context";
import { getTitleFromPathname } from "./nav-config";

export function Topbar() {
	const pathname = usePathname();
	const { title, actionButton } = usePageHeader();

	const displayTitle = title || getTitleFromPathname(pathname);

	return (
		<header className="flex h-12 shrink-0 items-center justify-between gap-4 border-b border-hairline bg-paper px-4 md:px-6">
			<p className="truncate text-sm font-medium text-ink">{displayTitle}</p>
			{actionButton != null && <div className="shrink-0">{actionButton}</div>}
		</header>
	);
}
