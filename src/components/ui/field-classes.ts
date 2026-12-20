/**
 * Estilo dos campos da identidade do sistema: fundo `canvas` sem borda em
 * repouso; no foco, fundo branco, borda fina e anel azul.
 *
 * Sem padding horizontal de propósito — cada campo põe o seu (o select
 * precisa de espaço para a seta, o campo com unidade para o sufixo), e
 * duas classes de padding na mesma lista brigam pela ordem do CSS.
 *
 * Fonte de 16px no celular: abaixo disso o Safari do iPhone dá zoom na
 * página ao focar o campo.
 */
export const FIELD = [
	"w-full rounded-control border border-transparent bg-canvas text-ink tabular-nums",
	"h-10 text-base sm:h-9 sm:text-sm",
	// `mid-gray` sobre `canvas` fica em 4,35:1; o placeholder precisa de 4,5
	"placeholder:text-ink/60",
	"outline-none transition-[background-color,border-color,box-shadow] duration-150",
	"focus:border-hairline focus:bg-paper focus:ring-[3px] focus:ring-primary-ring",
	"disabled:cursor-not-allowed disabled:opacity-50",
	"aria-invalid:border-danger aria-invalid:focus:ring-danger/20",
].join(" ");

export const LABEL = "text-sm font-medium text-ink";
export const HINT = "text-xs text-mid-gray";
export const ERROR = "text-xs text-danger";

/** Liga o campo à dica e ao erro, para o leitor de tela ler os dois. */
export function describedBy(...ids: (string | false | undefined)[]): string | undefined {
	const lista = ids.filter(Boolean).join(" ");
	return lista || undefined;
}
