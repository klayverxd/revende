import { cache } from "react";
import type { Catalogo, Categoria, Produto, Rotulo, Secao } from "./loja";
import {
	COLUNAS,
	montarCatalogo,
	type LinhaCategoria,
	type LinhaCapa,
	type LinhaFotos,
	type LinhaProduto,
	type LinhaSecao,
	type LinhaTag,
} from "./catalogo-banco";
import dados from "./produtos.json";
import {
	cabecalhos,
	enderecoDaView,
	lojasNasLinhas,
	RENOVAR_EM_SEGUNDOS,
	TAG_DADOS,
	variaveisPublicas,
	type ConexaoPublica,
} from "./supabase-publico";

/**
 * O catálogo da loja. Só no servidor.
 *
 * Duas fontes, e quem escolhe é a variável `CATALOGO_DO_BANCO`:
 *
 *   "1"          as views públicas do sistema (migration 025), com a chave
 *                anônima — os produtos que vocês cadastram em Vitrine.
 *   qualquer
 *   outra coisa  o `produtos.json`, o catálogo de demonstração.
 *
 * A CHAVE EXISTE PARA O CÓDIGO PODER IR AO AR ANTES DOS PRODUTOS. Ligar o
 * banco com o cadastro vazio poria no ar um site sem nada à venda; com a
 * chave desligada, a produção continua igual até alguém virar a chave na
 * Vercel — depois de cadastrar.
 *
 * DIFERENTE DAS CORES, AQUI A FALHA QUEBRA, de propósito. O leque some e a
 * home continua; o catálogo vazio é a loja vazia. Lançando o erro:
 *
 *   - no build, o deploy falha e o site anterior continua no ar;
 *   - na renovação (a cada 10 minutos), o Next mantém a última página boa.
 *
 * O motivo fica no log da Vercel com o prefixo `[catalogo]`.
 *
 * A GALERIA É A EXCEÇÃO: a `fotos_publicas` (migration 037) é lida à parte e
 * a falha dela só avisa. Sem ela, cada produto mostra a capa — que já vem na
 * `catalogo_publico` —, e a loja continua inteira. Assim a Vitrine pode ir
 * ao ar antes da 037 sem derrubar o build. A `capas_publicas` (041), a foto
 * escolhida para cada nicho, segue a mesma regra: sem ela, o nicho escolhe
 * a foto sozinho.
 *
 * `cache` do React: a home, o layout e o mapa do site pedem o catálogo no
 * mesmo render, e quatro leituras viram uma.
 */
export const carregarCatalogo = cache(async (): Promise<Catalogo> => {
	if (process.env.CATALOGO_DO_BANCO?.trim() !== "1") return catalogoDoArquivo();

	const conexao = variaveisPublicas();
	if (!conexao.url || !conexao.chave) {
		throw new Error(
			"[catalogo] CATALOGO_DO_BANCO=1, mas faltam SUPABASE_URL e/ou SUPABASE_ANON_KEY",
		);
	}

	const [produtos, secoes, categorias, tags, fotos, capas] = await Promise.all([
		lerView<LinhaProduto>(conexao, "catalogo_publico", "nome"),
		lerView<LinhaSecao>(conexao, "secoes_publicas", "ordem"),
		lerView<LinhaCategoria>(conexao, "categorias_publicas", "ordem,nome"),
		lerView<LinhaTag>(conexao, "tags_publicas", "tipo,ordem,nome"),
		lerView<LinhaFotos>(conexao, "fotos_publicas", "slug").catch((erro: unknown) => {
			console.warn(`${erro instanceof Error ? erro.message : String(erro)} — cada produto fica só com a capa`);
			return [];
		}),
		lerView<LinhaCapa>(conexao, "capas_publicas", "categoria").catch((erro: unknown) => {
			console.warn(`${erro instanceof Error ? erro.message : String(erro)} — cada nicho escolhe a foto sozinho`);
			return [];
		}),
	]);

	// Sem o slug, só vale com uma loja publicada: misturar duas seria vender
	// peça de outra conta.
	if (!conexao.loja && [produtos, secoes, categorias, tags].some(l => lojasNasLinhas(l) > 1)) {
		throw new Error("[catalogo] há mais de uma loja publicada: defina VITRINE_LOJA_SLUG");
	}
	if (produtos.length === 0) {
		console.warn(
			`[catalogo] catalogo_publico veio vazio${conexao.loja ? ` para ${conexao.loja}` : ""}: nenhum produto visível no site, com slug e preço`,
		);
	}

	return montarCatalogo({ produtos, secoes, categorias, tags, fotos, capas });
});

/** As fichas que o build gera. Com o banco, as novas saem na primeira visita. */
export async function idsDosProdutos(): Promise<string[]> {
	return (await carregarCatalogo()).produtos.map(p => p.id);
}

async function lerView<T>(
	conexao: ConexaoPublica,
	view: keyof typeof COLUNAS,
	ordem: string,
): Promise<T[]> {
	const resposta = await fetch(enderecoDaView(conexao, view, COLUNAS[view], ordem), {
		headers: cabecalhos(conexao.chave),
		next: { revalidate: RENOVAR_EM_SEGUNDOS, tags: [TAG_DADOS] },
		signal: AbortSignal.timeout(8000),
	});
	if (!resposta.ok) {
		// 401 é a chave; 404 é a view que não existe (025, ou 037 na galeria);
		// 400 é coluna que mudou.
		throw new Error(`[catalogo] a leitura de ${view} respondeu ${resposta.status}`);
	}
	const linhas: unknown = await resposta.json();
	if (!Array.isArray(linhas)) throw new Error(`[catalogo] ${view} não devolveu uma lista`);
	return linhas as T[];
}

/** O catálogo de demonstração, com a mesma forma do que vem do banco. */
function catalogoDoArquivo(): Catalogo {
	return {
		produtos: dados.produtos as Produto[],
		categorias: dados.categorias as Categoria[],
		ocasioes: dados.ocasioes as Rotulo[],
		temasProduto: dados.temasProduto as Rotulo[],
		secoes: dados.secoes as Secao[],
		heroi: dados.heroi,
	};
}
