/**
 * `@nome` no comentário do card: achar, sugerir e completar.
 *
 * O nome é o começo do e-mail ("klayver" em klayver@…), o mesmo que o campo
 * de responsável já mostra. Sem cadastro de perfil, é o único nome que o
 * sistema conhece — e numa equipe de duas ou três pessoas ele identifica.
 *
 * Puro: o servidor usa para saber quem avisar, a tela usa para sugerir
 * enquanto se digita e para destacar a marcação no comentário salvo. As três
 * coisas precisam concordar sobre o que é uma marcação, e por isso moram no
 * mesmo lugar.
 */

/** Uma pessoa do workspace, como a tela e o servidor a conhecem. */
export interface Pessoa {
	readonly id: string;
	readonly nome: string;
}

/** Um pedaço do texto: texto comum ou uma marcação de alguém. */
export type TrechoComMencao =
	| { readonly tipo: "texto"; readonly valor: string }
	| { readonly tipo: "mencao"; readonly valor: string; readonly ids: readonly string[] };

/** O nome que o sistema mostra: o começo do e-mail. */
export function nomeDaPessoa(email: string | null | undefined): string {
	const limpo = (email ?? "").trim();
	return limpo.split("@")[0] || limpo || "alguém";
}

/** Letra, número e `_` — o que continua uma palavra. */
const LETRA = /[\p{L}\p{N}_]/u;
/** O que pode vir depois do @ enquanto se digita: inclui `.` e `-` do e-mail. */
const CARACTERES_DO_NOME = "[\\p{L}\\p{N}_.\\-]";

function normalizar(texto: string): string {
	return texto
		.normalize("NFD")
		.replaceAll(/[̀-ͯ]/g, "")
		.toLowerCase();
}

/**
 * O que está sendo digitado depois de um @, ou `null` quando o cursor não
 * está numa marcação.
 *
 * O @ precisa começar a palavra: em "ana@gmail" o @ é de e-mail, e abrir a
 * lista de pessoas ali seria atrapalhar quem está escrevendo um endereço.
 */
export function consultaDeMencao(antesDoCursor: string): string | null {
	const m = new RegExp(`(?:^|[^\\p{L}\\p{N}_@])@(${CARACTERES_DO_NOME}*)$`, "u").exec(
		antesDoCursor
	);
	return m ? m[1]! : null;
}

/**
 * As pessoas que combinam com o que foi digitado depois do @.
 *
 * Quem COMEÇA com o digitado vem antes de quem só CONTÉM: "@an" deve
 * sugerir "ana" antes de "juliana". Sem acento e sem caixa — no celular
 * quase ninguém digita acento.
 */
export function filtrarPessoas(
	pessoas: readonly Pessoa[],
	consulta: string,
	limite = 6
): Pessoa[] {
	const q = normalizar(consulta);
	const comecam: Pessoa[] = [];
	const contem: Pessoa[] = [];
	for (const p of pessoas) {
		const n = normalizar(p.nome);
		if (n.startsWith(q)) comecam.push(p);
		else if (n.includes(q)) contem.push(p);
	}
	return [...comecam, ...contem].slice(0, limite);
}

/**
 * Troca o @ que está sendo digitado pelo nome escolhido, com um espaço
 * depois, e devolve onde o cursor deve ficar.
 *
 * O resto da palavra depois do cursor sai junto: escolher "klayver" com o
 * cursor em "@kla|yver" daria "@klayver yver".
 */
export function inserirMencao(
	texto: string,
	cursor: number,
	nome: string
): { texto: string; cursor: number } {
	const consulta = consultaDeMencao(texto.slice(0, cursor));
	if (consulta === null) return { texto, cursor };

	const inicio = cursor - consulta.length - 1;
	const restoDaPalavra = new RegExp(`^${CARACTERES_DO_NOME}*`, "u").exec(
		texto.slice(cursor)
	)![0];
	let depois = texto.slice(cursor + restoDaPalavra.length);
	if (!depois.startsWith(" ")) depois = ` ${depois}`;

	return {
		texto: `${texto.slice(0, inicio)}@${nome}${depois}`,
		cursor: inicio + 1 + nome.length + 1,
	};
}

/**
 * A marcação termina onde o nome termina. "@ana." no fim da frase é a Ana;
 * "@ana.silva" é outra pessoa, e não pode avisar a Ana.
 */
function terminaAqui(texto: string, posicao: number): boolean {
	const proximo = texto.charAt(posicao);
	if (!proximo) return true;
	if (LETRA.test(proximo)) return false;
	if (proximo === "." || proximo === "-") return !LETRA.test(texto.charAt(posicao + 1));
	return true;
}

/**
 * O texto em pedaços: texto comum e marcações de pessoas conhecidas.
 *
 * Só vira marcação o @ seguido do nome de alguém do workspace. Um "@sábado"
 * qualquer continua texto — não há ninguém para avisar, e destacá-lo faria
 * parecer que houve.
 *
 * Nome mais comprido primeiro: com "ana" e "ana.paula" na equipe,
 * "@ana.paula" é a Ana Paula.
 */
export function dividirMencoes(
	texto: string,
	pessoas: readonly Pessoa[]
): TrechoComMencao[] {
	const nomes = [...new Set(pessoas.map(p => p.nome).filter(Boolean))].sort(
		(a, b) => b.length - a.length
	);
	if (nomes.length === 0 || !texto.includes("@")) {
		return texto ? [{ tipo: "texto", valor: texto }] : [];
	}

	const trechos: TrechoComMencao[] = [];
	let comum = "";
	let i = 0;

	while (i < texto.length) {
		const anterior = texto.charAt(i - 1);
		const podeComecar =
			texto.charAt(i) === "@" && (i === 0 || (!LETRA.test(anterior) && anterior !== "@"));

		const nome = podeComecar
			? nomes.find(n => {
					const pedaco = texto.slice(i + 1, i + 1 + n.length);
					return (
						normalizar(pedaco) === normalizar(n) && terminaAqui(texto, i + 1 + n.length)
					);
				})
			: undefined;

		if (nome) {
			if (comum) trechos.push({ tipo: "texto", valor: comum });
			comum = "";
			const ids = pessoas
				.filter(p => normalizar(p.nome) === normalizar(nome))
				.map(p => p.id);
			trechos.push({
				tipo: "mencao",
				valor: texto.slice(i, i + 1 + nome.length),
				ids,
			});
			i += 1 + nome.length;
		} else {
			comum += texto.charAt(i);
			i += 1;
		}
	}

	if (comum) trechos.push({ tipo: "texto", valor: comum });
	return trechos;
}

/** Quem foi marcado no texto, sem repetir, na ordem em que aparece. */
export function extrairMencoes(texto: string, pessoas: readonly Pessoa[]): string[] {
	const ids: string[] = [];
	for (const t of dividirMencoes(texto, pessoas)) {
		if (t.tipo !== "mencao") continue;
		for (const id of t.ids) if (!ids.includes(id)) ids.push(id);
	}
	return ids;
}
