/**
 * Classes do botão, separadas do componente para estilizar também um `<Link>`
 * sem aninhar `<button>` dentro de `<a>`.
 *
 * Sem "use client": precisa ser chamável de Server Components.
 */

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const BASE = [
	"inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control font-medium",
	"cursor-pointer select-none transition-colors duration-150",
	// Anel sólido e afastado: o anel translúcido do token não passa de 3:1
	// sobre fundo branco, e botão não tem cursor de texto para denunciar o foco.
	"outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
	"disabled:cursor-not-allowed disabled:opacity-50",
	"[&_svg]:size-4 [&_svg]:shrink-0",
].join(" ");

/**
 * `secondary` é o botão de contorno de propósito.
 *
 * As telas antigas chamavam de `secondary` o botão branco com borda e texto
 * azul; a identidade nova chama isso de `outline` e reserva `secondary` para o
 * cinza. Manter os dois nomes apontando para o contorno evita que dezenas de
 * botões virem cinza de uma vez só por causa da renomeação. Use `neutro` (via
 * `className`) quando quiser mesmo o cinza.
 */
const VARIANTS: Record<ButtonVariant, string> = {
	// O anel interno só existe no escuro: lá o azul de ação fica em 2,9:1
	// contra o canvas, abaixo dos 3:1 que o limite de um controle precisa.
	// No claro o contraste já passa e o anel só sujaria a borda.
	primary:
		"bg-primary text-white not-disabled:hover:bg-primary-hover escuro:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.18)]",
	secondary: "border border-hairline bg-paper text-ink not-disabled:hover:bg-surface-alt",
	outline: "border border-hairline bg-paper text-ink not-disabled:hover:bg-surface-alt",
	ghost: "text-ink not-disabled:hover:bg-canvas",
	danger: "bg-danger text-white not-disabled:hover:bg-danger/90",
};

// 40px no toque, 36px a partir do tablet
const SIZES: Record<ButtonSize, string> = {
	sm: "h-8 px-3 text-sm",
	md: "h-10 px-4 text-sm sm:h-9",
	lg: "h-11 px-6 text-base",
};

export function buttonClasses({
	variant = "primary",
	size = "md",
	className = "",
}: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}): string {
	return [BASE, VARIANTS[variant], SIZES[size], className].filter(Boolean).join(" ");
}
