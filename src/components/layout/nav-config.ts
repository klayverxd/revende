/**
 * Navegação — fonte única.
 *
 * Organizada **por módulo**, na ordem da skill `design-sistema`. Rotas que
 * ainda não existem não aparecem: nada de item "em breve". Por isso os grupos
 * Geradores, previsto na skill, ainda não está aqui.
 */

import {
	Boxes,
	Calculator,
	ChartColumn,
	ClipboardCheck,
	Columns3,
	Package,
	Settings,
	Sparkles,
	ShoppingCart,
	Store,
	Sun,
	MonitorSmartphone,
	Layers,
	Wallet,
	type LucideIcon,
} from "lucide-react";

import { MARCA } from "@imprimimos/tokens";

/**
 * O nome enquanto a barra lateral não recebeu o que veio do banco.
 *
 * Vem de `@imprimimos/tokens` em vez de ser escrito aqui: o valor estava em
 * dois lugares e os dois discordavam. Quem manda de verdade é
 * `marca_config.nome_curto` (migration 027), que a `Sidebar` recebe por
 * propriedade — este é o fallback.
 */
export const APP_NOME = MARCA.nomeCurto;

export type NavItem = {
	href: string;
	label: string;
	/** Descrição curta para a busca global (Ctrl+K). */
	descricao?: string;
	icon: LucideIcon;
};

export type NavGroup = { label: string; items: NavItem[] };

export const navGroups: NavGroup[] = [
	{
		label: "Trabalho",
		items: [
			{ href: "/hoje", label: "Hoje", descricao: "O que fazer agora", icon: Sun },
			{
				href: "/producao",
				label: "Produção",
				descricao: "Esteira de pedidos em kanban",
				icon: Columns3,
			},
		],
	},
	{
		label: "Catálogo",
		items: [
			{
				href: "/produtos",
				label: "Produtos",
				descricao: "Catálogo por categoria",
				icon: Package,
			},
			{ href: "/estoque", label: "Estoque", descricao: "Peças prontas", icon: Boxes },
			{
				href: "/calculadora",
				label: "Calculadora",
				descricao: "Custo de impressão e preço de venda",
				icon: Calculator,
			},
			{
				href: "/vitrine",
				label: "Site de vendas",
				descricao: "Seções, categorias e o que aparece no site",
				icon: MonitorSmartphone,
			},
		],
	},
	{
		label: "Insumos",
		items: [
			{
				href: "/insumos/filamentos",
				label: "Filamentos",
				descricao: "Rolos por número, compras a caminho e consumo",
				icon: Layers,
			},
		],
	},
	{
		label: "Consignado",
		items: [
			{
				href: "/revendedores",
				label: "Revendedores",
				descricao: "Lojas parceiras, saldo e conferência",
				icon: Store,
			},
			/*
			 * "Envios" saiu do menu em 2026-12-02. A rota continua de pé como
			 * histórico, e a página da loja leva até ela — mas no menu ela
			 * convidava a lançar num modelo que não move mais o saldo.
			 */
			{
				href: "/conferencias",
				label: "Acertos",
				descricao: "O que cada loja tem a acertar",
				icon: ClipboardCheck,
			},
		],
	},
	{
		label: "Financeiro",
		items: [
			{ href: "/financeiro", label: "Financeiro", descricao: "Receita, custo e lucro", icon: Wallet },
			{
				href: "/venda-direta",
				label: "Venda direta",
				descricao: "Vendas fora da esteira",
				icon: ShoppingCart,
			},
			{
				href: "/dashboard",
				label: "Visão geral",
				descricao: "Resumo do mês e do consignado",
				icon: ChartColumn,
			},
		],
	},
	{
		label: "Config",
		items: [
			{ href: "/configuracoes", label: "Configurações", icon: Settings },
			{
				href: "/configuracoes/marca",
				label: "Identidade",
				descricao: "Logos e lema, usados no sistema e no site",
				icon: Sparkles,
			},
		],
	},
];

/** Barra inferior do celular: cinco itens, o resto fica no botão "Mais". */
export const bottomNavItems: NavItem[] = [
	{ href: "/hoje", label: "Hoje", icon: Sun },
	{ href: "/producao", label: "Produção", icon: Columns3 },
	{ href: "/produtos", label: "Produtos", icon: Package },
	{ href: "/revendedores", label: "Lojas", icon: Store },
	{ href: "/financeiro", label: "Financeiro", icon: Wallet },
];

/** Todos os itens, achatados — usado pela busca global. */
export const todosNavItems: NavItem[] = navGroups.flatMap(g => g.items);

export function getTitleFromPathname(pathname: string): string {
	// Mais específico primeiro: "/produtos/x/precos" deve casar com o item mais
	// longo que for prefixo, não com o primeiro da lista.
	const match = [...todosNavItems]
		.sort((a, b) => b.href.length - a.href.length)
		.find(item => pathname === item.href || pathname.startsWith(`${item.href}/`));
	return match?.label ?? APP_NOME;
}

export function isNavItemActive(pathname: string, href: string): boolean {
	if (pathname === href) return true;
	// Só marca sub-rota se nenhum irmão for um casamento mais específico —
	// senão "/financeiro" acenderia junto com "/financeiro/fluxo".
	const irmaoMaisEspecifico = todosNavItems.some(
		item =>
			item.href !== href &&
			item.href.length > href.length &&
			(pathname === item.href || pathname.startsWith(`${item.href}/`))
	);
	if (irmaoMaisEspecifico) return false;
	return pathname.startsWith(`${href}/`);
}
