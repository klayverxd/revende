import { deLinhas, type CorFilamento } from "./cores";
import desenvolvimento from "./cores-desenvolvimento.json";

/**
 * Lê as cores de filamento do sistema — a view `cores_publicas` (migration
 * 036) — pela API REST do Supabase, com a chave ANÔNIMA. Só no servidor.
 *
 * `fetch` puro, sem o cliente do Supabase: é uma leitura só, e o cliente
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
 *
 * QUALQUER FALHA ESCONDE A SEÇÃO, nunca a home: sem variável, sem a 036
 * aplicada, loja não publicada, rede fora — tudo vira lista vazia, e a home
 * sai sem o leque. Por isso o código pode ir para o ar antes da migration.
 *
 * No `next dev` sem as variáveis, o leque usa `cores-desenvolvimento.json`,
 * que é a mesma view rodada sobre a planilha importada — para dar para
 * trabalhar na tela sem banco. No build de produção a amostra nunca entra.
 */
/** As três variáveis, já limpas. Exportado para o diagnóstico. */
export function variaveisDasCores() {
	const endereco = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
	// Colado sem o "https://", o `new URL` falhava e a seção sumia sem dizer nada.
	const url = endereco && !/^https?:\/\//.test(endereco) ? `https://${endereco}` : endereco;
	const chave = (process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();
	const loja = process.env.VITRINE_LOJA_SLUG?.trim() || undefined;
	return { url, chave, loja };
}

/** O endereço da leitura na API REST. Exportado para o diagnóstico. */
export function consultaDasCores(url: string, loja: string | undefined): URL {
	const consulta = new URL("/rest/v1/cores_publicas", url);
	consulta.searchParams.set(
		"select",
		"loja_slug,nome,grupo,cor_hex,cor_hex2,cor_hex3,ordem_grupo,ordem_tom,tipos",
	);
	consulta.searchParams.set("order", "ordem_grupo,ordem_tom,nome");
	if (loja) consulta.searchParams.set("loja_slug", `eq.${loja}`);
	return consulta;
}

export async function carregarCores(): Promise<CorFilamento[]> {
	const { url, chave, loja } = variaveisDasCores();

	if (!url || !chave) {
		if (process.env.NODE_ENV !== "development") {
			console.error("[cores] faltam SUPABASE_URL e/ou SUPABASE_ANON_KEY");
		}
		return process.env.NODE_ENV === "development" ? deLinhas(desenvolvimento) : [];
	}

	const consulta = consultaDasCores(url, loja);

	try {
		const resposta = await fetch(consulta, {
			headers: cabecalhos(chave),
			// Dez minutos. Só a resposta 200 entra no cache do Next, e a lista
			// vazia também é 200: com uma hora, a loja posta no ar depois do
			// deploy ficava uma hora sem cores (2026-12-07). Seis leituras por
			// hora não pesam em nada.
			next: { revalidate: 600 },
			signal: AbortSignal.timeout(5000),
		});
		if (!resposta.ok) {
			// Some da home sem barulho, mas fica no log da Vercel: 401 é a chave,
			// 404 é a 036 que não rodou.
			console.error(`[cores] a leitura de cores_publicas respondeu ${resposta.status}`);
			return [];
		}
		const linhas: unknown = await resposta.json();
		if (Array.isArray(linhas) && linhas.length === 0) {
			console.warn(
				`[cores] cores_publicas veio vazia${loja ? ` para ${loja}` : ""}: loja fora do ar ou sem rolo ativo`,
			);
		}

		// Sem o slug, só vale se houver uma loja publicada: misturar as cores
		// de duas lojas seria mostrar rolo que não é nosso.
		if (!loja && Array.isArray(linhas)) {
			const lojas = new Set(linhas.map(l => (l as { loja_slug?: unknown }).loja_slug));
			if (lojas.size > 1) return [];
		}
		return deLinhas(linhas);
	} catch (erro) {
		console.error("[cores] a leitura de cores_publicas falhou:", erro);
		return [];
	}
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
