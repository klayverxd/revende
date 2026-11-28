"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export interface AbaNav {
	label: string;
	href: string;
	/**
	 * Por padrão a aba acende quando a rota começa pelo `href`. Use `exata`
	 * na aba raiz, senão ela fica acesa junto com todas as filhas.
	 */
	exata?: boolean;
}

interface TabsNavProps {
	readonly abas: readonly AbaNav[];
	/** Para o leitor de tela: "Seções do produto", "Seções do revendedor". */
	readonly label: string;
	/** Quando a aba ativa não vem da rota, e sim de um parâmetro de busca. */
	readonly ativa?: string;
	readonly className?: string;
}

/**
 * Abas que **navegam entre rotas**.
 *
 * São links de propósito, não botões: prefetch, abrir em nova aba e copiar o
 * endereço continuam funcionando. Para escolher algo **dentro** da mesma tela
 * (um filtro, um modo de exibição), use `SegmentedControl`.
 */
export default function TabsNav({ abas, label, ativa, className = "" }: TabsNavProps) {
	const pathname = usePathname();

	function estaAtiva(aba: AbaNav): boolean {
		if (ativa !== undefined) return aba.href === ativa || aba.label === ativa;
		if (aba.exata) return pathname === aba.href;
		return pathname === aba.href || pathname.startsWith(`${aba.href}/`);
	}

	return (
		<nav
			aria-label={label}
			className={`-mx-4 flex gap-0 overflow-x-auto border-b border-hairline px-4 sm:mx-0 sm:px-0 ${className}`}
		>
			{abas.map(aba => {
				const atual = estaAtiva(aba);
				return (
					<Link
						key={aba.href}
						href={aba.href}
						aria-current={atual ? "page" : undefined}
						className={[
							"-mb-px shrink-0 border-b-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors duration-150",
							"outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
							atual
								? "border-primary text-primary"
								: "border-transparent text-mid-gray hover:border-hairline hover:text-ink",
						].join(" ")}
					>
						{aba.label}
					</Link>
				);
			})}
		</nav>
	);
}
