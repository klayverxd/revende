/**
 * A conexão de LEITURA PÚBLICA com o banco — a mesma para as cores e para o
 * catálogo. Só no servidor.
 *
 * `fetch` puro, sem o cliente do Supabase: são leituras de view, e o cliente
 * custaria uma dependência e dezenas de kB por uma linha de URL.
 *
 * Variáveis, no projeto da Vitrine na Vercel:
 *
 *   SUPABASE_URL         o endereço do projeto (o mesmo do sistema)
 *   SUPABASE_ANON_KEY    a chave pública: a "anon" antiga (eyJ…) ou a
 *                        "publishable" nova (sb_publishable_…). NUNCA a
 *                        service_role nem a secret
 *   VITRINE_LOJA_SLUG    o `loja_slug` de Vitrine → Configuração (opcional
 *                        enquanto só uma loja estiver publicada)
 *
 * Sem o prefixo `NEXT_PUBLIC_` de propósito: a leitura é só no servidor, e
 * nada aqui precisa ir para o JavaScript do navegador. Os nomes com prefixo,
 * que são os do sistema, também valem — dá para copiar de lá sem renomear.
 */
export interface ConexaoPublica {
	url: string;
	chave: string;
	loja: string | undefined;
}

/** As três variáveis, já limpas. `url` e `chave` vazias quando faltam. */
export function variaveisPublicas(): ConexaoPublica {
	const endereco = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
	// Colado sem o "https://", o `new URL` falhava e a seção sumia sem dizer nada.
	const url = endereco && !/^https?:\/\//.test(endereco) ? `https://${endereco}` : endereco;
	const chave = (process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();
	const loja = process.env.VITRINE_LOJA_SLUG?.trim() || undefined;
	return { url, chave, loja };
}

/** O endereço da leitura de uma view na API REST, já filtrado pela loja. */
export function enderecoDaView(
	c: ConexaoPublica,
	view: string,
	colunas: string,
	ordem?: string,
): URL {
	const consulta = new URL(`/rest/v1/${view}`, c.url);
	consulta.searchParams.set("select", colunas);
	if (ordem) consulta.searchParams.set("order", ordem);
	if (c.loja) consulta.searchParams.set("loja_slug", `eq.${c.loja}`);
	return consulta;
}

/**
 * A chave vai sempre no `apikey`. No `Authorization` só a chave antiga, que é
 * um JWT (começa com "eyJ"). A nova chave pública do Supabase
 * (`sb_publishable_…`) não é JWT, e mandada como `Bearer` a leitura é
 * recusada.
 */
export function cabecalhos(chave: string): Record<string, string> {
	return chave.startsWith("eyJ")
		? { apikey: chave, Authorization: `Bearer ${chave}` }
		: { apikey: chave };
}

/**
 * Dez minutos. Só a resposta 200 entra no cache do Next, e a lista vazia
 * também é 200: com uma hora, a loja posta no ar depois do deploy ficava uma
 * hora sem cores (2026-12-07). Seis leituras por hora não pesam em nada.
 */
export const RENOVAR_EM_SEGUNDOS = 600;

/**
 * A etiqueta das leituras do banco (catálogo e cores). O aviso do sistema
 * (`/api/revalidar`) limpa por ela e a próxima visita já busca de novo; os
 * dez minutos acima ficam só como rede, para quando o aviso não chegar.
 */
export const TAG_DADOS = "vitrine-dados";

/** Quantas lojas diferentes vieram nas linhas — mais de uma, sem slug, é erro. */
export function lojasNasLinhas(linhas: readonly unknown[]): number {
	return new Set(linhas.map(l => (l as { loja_slug?: unknown }).loja_slug)).size;
}
