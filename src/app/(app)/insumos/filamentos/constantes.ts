/**
 * A migration de que o módulo depende, num lugar só.
 *
 * As seis telas a citam, e o nome do arquivo é o que o usuário vai procurar
 * no projeto — um `"026"` solto numa tela e `"026_filamentos"` noutra é a
 * forma mais boba de mandar alguém abrir o arquivo errado.
 */
export const MIGRATION_FILAMENTOS = "026_filamentos.sql";

export const O_QUE_CRIA =
	"traz os rolos, as compras, as marcas, os grupos de cor e os limites de alerta e de compra";

/** A consulta que diz o que existe de fato quando a migration "já rodou". */
export const CONFERENCIA_FILAMENTOS = "supabase/consultas/conferir_filamentos.sql";

/**
 * O conserto de quem aplicou uma versão anterior da 026.
 *
 * O código lê colunas que entraram depois (as cores do tom); pedir coluna
 * inexistente dá o mesmo erro de tabela inexistente, e a tela acaba acusando
 * o motivo errado. Este arquivo põe o banco em dia e é seguro rodar sempre.
 */
export const ALINHAR_FILAMENTOS = "supabase/consultas/alinhar_filamentos.sql";
