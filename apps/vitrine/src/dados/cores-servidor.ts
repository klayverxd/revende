import { deLinhas, type CorFilamento } from "./cores";
import desenvolvimento from "./cores-desenvolvimento.json";
import {
	cabecalhos,
	enderecoDaView,
	lojasNasLinhas,
	RENOVAR_EM_SEGUNDOS,
	TAG_DADOS,
	variaveisPublicas,
} from "./supabase-publico";

/**
 * Lê as cores de filamento do sistema — a view `cores_publicas` (migration
 * 036) — com a chave ANÔNIMA. Só no servidor. As variáveis e a forma da
 * leitura estão em `supabase-publico.ts`, que o catálogo também usa.
 *
 * QUALQUER FALHA ESCONDE A SEÇÃO, nunca a home: sem variável, sem a 036
 * aplicada, loja não publicada, rede fora — tudo vira lista vazia, e a home
 * sai sem o leque. Por isso o código pode ir para o ar antes da migration.
 *
 * No `next dev` sem as variáveis, o leque usa `cores-desenvolvimento.json`,
 * que é a mesma view rodada sobre a planilha importada — para dar para
 * trabalhar na tela sem banco. No build de produção a amostra nunca entra.
 */
export async function carregarCores(): Promise<CorFilamento[]> {
	const conexao = variaveisPublicas();
	const { url, chave, loja } = conexao;

	if (!url || !chave) {
		if (process.env.NODE_ENV !== "development") {
			console.error("[cores] faltam SUPABASE_URL e/ou SUPABASE_ANON_KEY");
		}
		return process.env.NODE_ENV === "development" ? deLinhas(desenvolvimento) : [];
	}

	const consulta = enderecoDaView(
		conexao,
		"cores_publicas",
		"loja_slug,nome,grupo,cor_hex,cor_hex2,cor_hex3,ordem_grupo,ordem_tom,tipos",
		"ordem_grupo,ordem_tom,nome",
	);

	try {
		const resposta = await fetch(consulta, {
			headers: cabecalhos(chave),
			next: { revalidate: RENOVAR_EM_SEGUNDOS, tags: [TAG_DADOS] },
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
		if (!loja && Array.isArray(linhas) && lojasNasLinhas(linhas) > 1) return [];
		return deLinhas(linhas);
	} catch (erro) {
		console.error("[cores] a leitura de cores_publicas falhou:", erro);
		return [];
	}
}
