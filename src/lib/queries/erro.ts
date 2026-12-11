/**
 * Falha de query vira erro de verdade — nunca lista vazia.
 *
 * O padrão `const { data } = await supabase...` descarta o `error`, e a tela
 * trata "a query falhou" como "não há registros". Foi o que aconteceu com a
 * esteira rodando contra um banco sem a migration 023: a página carregou
 * vazia, com 200, dizendo "nada em andamento" — quando na verdade havia
 * pedidos e a coluna `ordem_esteira` não existia.
 *
 * Com esta checagem a falha sobe para o `error.tsx` da rota, e em
 * desenvolvimento a mensagem já diz o que fazer.
 */

interface ErroSupabase {
	message: string;
	code?: string;
}

/**
 * Códigos que significam "o código espera algo que o banco não tem":
 * coluna ou tabela inexistente, no PostgreSQL ou no cache do PostgREST.
 */
const SCHEMA_DESATUALIZADO = new Set([
	"42703", // undefined_column
	"42P01", // undefined_table
	"PGRST204", // coluna não encontrada no schema cache
	"PGRST205", // tabela não encontrada no schema cache
]);

/**
 * "O banco ainda não tem a coluna (ou a tabela) que esta leitura pede."
 *
 * Para a leitura OPCIONAL: a parte da tela que depende de uma migration nova
 * cai no comportamento antigo, em vez de derrubar a tela inteira.
 */
export function ehSchemaDesatualizado(error: ErroSupabase | null | undefined): boolean {
	return Boolean(error && SCHEMA_DESATUALIZADO.has(error.code ?? ""));
}

export function exigirSemErro(
	error: ErroSupabase | null | undefined,
	contexto: string
): void {
	if (!error) return;

	if (SCHEMA_DESATUALIZADO.has(error.code ?? "")) {
		throw new MigrationFaltando(contexto, error.message);
	}

	throw new Error(`${contexto}: ${error.message}`);
}

/**
 * "O banco está sem a migration que esta tela usa."
 *
 * Tem classe própria porque é o único erro que a tela consegue **resolver
 * dizendo o que fazer** — todos os outros viram o `error.tsx`, que mostra só
 * um código. Uma tela nova, cuja migration ainda não rodou, é o caso mais
 * comum deste projeto: as migrations são aplicadas à mão, e o código chega
 * antes delas com frequência.
 */
export class MigrationFaltando extends Error {
	readonly contexto: string;
	readonly detalhe: string;

	constructor(contexto: string, detalhe: string) {
		super(`${contexto}: ${detalhe} — falta aplicar uma migration.`);
		this.name = "MigrationFaltando";
		this.contexto = contexto;
		this.detalhe = detalhe;
	}
}

export function ehMigrationFaltando(e: unknown): e is MigrationFaltando {
	return e instanceof MigrationFaltando;
}

/**
 * Carrega os dados de uma tela e separa "o banco ainda não tem isto" de
 * "deu erro". O primeiro a tela resolve com uma instrução; o segundo sobe
 * para o `error.tsx`, como qualquer falha.
 */
export async function carregarOuPedirMigration<T>(
	carregar: () => Promise<T>
): Promise<{ pronto: true; dados: T } | { pronto: false; detalhe: string }> {
	try {
		return { pronto: true, dados: await carregar() };
	} catch (e) {
		if (ehMigrationFaltando(e)) return { pronto: false, detalhe: e.detalhe };
		throw e;
	}
}
