/**
 * Busca de cards da esteira.
 *
 * Procura em tudo o que se lê na frente do card: número, título, cliente,
 * produtos e etiquetas. Cada palavra digitada precisa aparecer em algum
 * desses campos, não necessariamente no mesmo: "maria chaveiro" acha o
 * chaveiro da Maria, e não todo card que tem uma das duas palavras.
 *
 * Acento e maiúscula não contam, porque quem digita no celular quase nunca
 * acentua: "joao" acha "João".
 */

export interface CardBuscavel {
	readonly numero_pedido: string;
	readonly titulo: string | null;
	readonly cliente_nome: string | null;
	readonly produtos: readonly string[];
	readonly etiquetas: readonly { readonly nome: string }[];
}

export function normalizarBusca(texto: string): string {
	return texto
		.normalize("NFD")
		.replaceAll(/[̀-ͯ]/g, "")
		.toLowerCase()
		.replaceAll(/\s+/g, " ")
		.trim();
}

/** As palavras do termo, já normalizadas. Termo vazio dá lista vazia. */
export function palavrasDaBusca(termo: string): string[] {
	const limpo = normalizarBusca(termo);
	return limpo ? limpo.split(" ") : [];
}

/**
 * O `?q=` que leva a busca da esteira para o card e de volta.
 *
 * Sem ele, abrir um card e tocar em "Voltar para a esteira" apagava a busca,
 * e o caminho mais comum ("todos os cards da Maria": abre um, volta, abre o
 * próximo) exigia digitar de novo a cada card.
 */
export function sufixoDaBusca(termo: string): string {
	const limpo = termo.trim();
	return limpo ? `?q=${encodeURIComponent(limpo)}` : "";
}

export function cardCorresponde(card: CardBuscavel, termo: string): boolean {
	const palavras = palavrasDaBusca(termo);
	if (palavras.length === 0) return true;

	const campos = [
		card.numero_pedido,
		card.titulo ?? "",
		card.cliente_nome ?? "",
		...card.produtos,
		...card.etiquetas.map(e => e.nome),
	].map(normalizarBusca);

	return palavras.every(p => campos.some(c => c.includes(p)));
}
