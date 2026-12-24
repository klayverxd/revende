/**
 * O texto de um erro que voltou de uma Server Action, pronto para a tela.
 *
 * Em produção o Next não deixa a mensagem de um erro lançado numa action
 * chegar ao navegador: no lugar dela vem "An error occurred in the Server
 * Components render. The specific message is omitted in production builds…",
 * com um `digest`. É proteção — a mensagem poderia ter nome de coluna ou
 * detalhe do banco —, mas o `err.message` que as telas mostravam no aviso
 * virava esse parágrafo em inglês. Em desenvolvimento a mensagem original
 * passa, e por isso o defeito só aparecia no ar.
 *
 * Aqui a mensagem mascarada vira o texto da própria tela ("Não foi possível
 * salvar o item"), e qualquer outra passa como veio. O que o servidor
 * explicaria e não pode — "falta a descrição" — a tela confere antes de
 * mandar; ver `ItensDoCard`.
 */
export function mensagemDeErro(erro: unknown, padrao: string): string {
	if (!(erro instanceof Error)) return padrao;
	const texto = erro.message.trim();
	if (!texto || ehMensagemMascarada(texto)) return padrao;
	return texto;
}

/** A frase que o Next põe no lugar da mensagem de um erro em produção. */
export function ehMensagemMascarada(texto: string): boolean {
	return (
		texto.startsWith("An error occurred in the Server Components render") ||
		texto.includes("omitted in production builds")
	);
}
