/**
 * As quatro views do site (migration 025) lidas do jeito que a VITRINE lê.
 *
 * A Vitrine pede as colunas pelo nome (`COLUNAS`, em
 * `apps/vitrine/src/dados/catalogo-banco.ts`). Se uma view mudar e uma
 * coluna sumir, a API REST responde 400 — e o build da Vitrine com
 * `CATALOGO_DO_BANCO=1` quebra no deploy. Este teste pega isso antes:
 * aplica todas as migrations num Postgres de verdade, faz o `SELECT` com a
 * lista da Vitrine e passa o resultado pelo mesmo `montarCatalogo` que roda
 * no site.
 */
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { uuid_ossp } from "@electric-sql/pglite/contrib/uuid_ossp";

import {
	COLUNAS,
	montarCatalogo,
	type LinhaCapa,
	type LinhaCategoria,
	type LinhaProduto,
	type LinhaSecao,
	type LinhaTag,
} from "../../apps/vitrine/src/dados/catalogo-banco";

const RAIZ = process.cwd();
const DIR = path.join(RAIZ, "supabase", "migrations");
const PRELUDIO = readFileSync(path.join(RAIZ, "scripts", "preludio.sql"), "utf8");
const UID = "00000000-0000-4000-8000-000000000001";

let db: PGlite;

async function ler<T>(view: keyof typeof COLUNAS): Promise<T[]> {
	const r = await db.query<T>(`SELECT ${COLUNAS[view]} FROM ${view}`);
	return r.rows;
}

before(async () => {
	db = await PGlite.create({ extensions: { uuid_ossp } });
	await db.exec(PRELUDIO);
	for (const arquivo of readdirSync(DIR).filter(f => f.endsWith(".sql")).sort()) {
		await db.exec(readFileSync(path.join(DIR, arquivo), "utf8"));
	}

	await db.exec(`
		INSERT INTO vitrine_config (loja_slug, publicado, user_id) VALUES ('imprimimos-3d', TRUE, '${UID}');

		INSERT INTO vitrine_categoria (categoria_id, nome, slug, resumo, ordem, user_id) VALUES
		  ('10000000-0000-4000-8000-000000000001', 'Religioso', 'religioso', 'Fé', 1, '${UID}');
		INSERT INTO vitrine_tag (tag_id, nome, slug, tipo, ordem, user_id) VALUES
		  ('20000000-0000-4000-8000-000000000001', 'Primeira comunhão', 'comunhao', 'OCASIAO', 1, '${UID}'),
		  ('20000000-0000-4000-8000-000000000002', 'Fé', 'fe', 'TEMA', 1, '${UID}');

		INSERT INTO modelo (modelo_id, nome, user_id, slug, vitrine_visivel, categoria_id,
		                    disponibilidade, descricao_site, destaque, foto_url) VALUES
		  ('30000000-0000-4000-8000-000000000001', 'Terço', '${UID}', 'terco', TRUE,
		   '10000000-0000-4000-8000-000000000001', 'PRONTA_ENTREGA', 'Um terço.', TRUE,
		   'https://x.supabase.co/storage/v1/object/public/produto-fotos/a/foto.webp'),
		  -- fora do site: não pode aparecer em lugar nenhum
		  ('30000000-0000-4000-8000-000000000002', 'Interno', '${UID}', 'interno', FALSE,
		   NULL, 'SOB_ENCOMENDA', NULL, FALSE, NULL),
		  -- no site e sem preço: entra sob consulta (040)
		  ('30000000-0000-4000-8000-000000000003', 'Presépio', '${UID}', 'presepio', TRUE,
		   '10000000-0000-4000-8000-000000000001', 'SOB_ENCOMENDA', NULL, FALSE, NULL);

		INSERT INTO modelo_preco (modelo_id, rotulo, quantidade_minima, preco, eh_promocao, user_id) VALUES
		  ('30000000-0000-4000-8000-000000000001', 'Varejo', 1, 15.00, FALSE, '${UID}'),
		  ('30000000-0000-4000-8000-000000000001', 'Promo',  1, 12.50, TRUE,  '${UID}'),
		  ('30000000-0000-4000-8000-000000000002', 'Varejo', 1, 9.00,  FALSE, '${UID}');

		INSERT INTO modelo_tag (modelo_id, tag_id, user_id) VALUES
		  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '${UID}'),
		  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', '${UID}');

		INSERT INTO vitrine_secao (secao_id, titulo, chamada, tema, ordem, filtro_tag_id, user_id) VALUES
		  ('40000000-0000-4000-8000-000000000001', 'Primeira comunhão', 'Ver tudo', 'religioso', 1,
		   '20000000-0000-4000-8000-000000000001', '${UID}');
	`);
});

after(async () => {
	await db?.close();
});

describe("as views que a Vitrine lê", () => {
	test("toda coluna que a Vitrine pede existe na view", async () => {
		for (const view of Object.keys(COLUNAS) as (keyof typeof COLUNAS)[]) {
			await assert.doesNotReject(() => ler(view), `coluna faltando em ${view}`);
		}
	});

	test("o catálogo montado traz o produto do site, com preço, promoção e nomes", async () => {
		const catalogo = montarCatalogo({
			produtos: await ler<LinhaProduto>("catalogo_publico"),
			secoes: await ler<LinhaSecao>("secoes_publicas"),
			categorias: await ler<LinhaCategoria>("categorias_publicas"),
			tags: await ler<LinhaTag>("tags_publicas"),
		});

		assert.deepEqual(catalogo.produtos.map(p => p.id), ["presepio", "terco"]);
		const terco = catalogo.produtos.find(p => p.id === "terco");
		assert.equal(terco?.preco, 12.5);
		assert.equal(terco?.precoDe, 15);
		assert.equal(terco?.categoria, "religioso");
		assert.equal(terco?.disponibilidade, "PRONTA_ENTREGA");
		assert.deepEqual(terco?.ocasioes, ["comunhao"]);
		assert.deepEqual(terco?.temas, ["fe"]);
		assert.equal(terco?.fotos?.length, 1);

		assert.deepEqual(catalogo.heroi, ["terco"]);
		assert.deepEqual(catalogo.categorias.map(c => c.nome), ["Religioso"]);
		assert.deepEqual(catalogo.ocasioes.map(o => o.id), ["comunhao"]);
		assert.deepEqual(catalogo.temasProduto.map(t => t.id), ["fe"]);
	});

	test("sem preço o produto aparece, sob consulta (040)", async () => {
		const linhas = await ler<LinhaProduto>("catalogo_publico");
		const presepio = linhas.find(l => l.slug === "presepio");
		assert.equal(presepio?.preco, null);
		const catalogo = montarCatalogo({ produtos: linhas, secoes: [], categorias: [], tags: [] });
		assert.equal(catalogo.produtos.find(p => p.id === "presepio")?.preco, null);
	});

	test("a seção sem peça escolhida puxa o produto pelo filtro de ocasião", async () => {
		const catalogo = montarCatalogo({
			produtos: await ler<LinhaProduto>("catalogo_publico"),
			secoes: await ler<LinhaSecao>("secoes_publicas"),
			categorias: await ler<LinhaCategoria>("categorias_publicas"),
			tags: await ler<LinhaTag>("tags_publicas"),
		});
		const s = catalogo.secoes[0];
		assert.equal(s?.tema, "religioso");
		assert.deepEqual(s?.filtro, { ocasiao: "comunhao" });
		assert.deepEqual(s?.produtos, ["terco"]);
	});

	test("a seção aceita os temas de nicho e recusa o que não existe (042, 043, 044)", async () => {
		const SECAO = "40000000-0000-4000-8000-000000000001";
		const secoes = () => ler<LinhaSecao>("secoes_publicas");
		const montar = async () =>
			montarCatalogo({
				produtos: await ler<LinhaProduto>("catalogo_publico"),
				secoes: await secoes(),
				categorias: await ler<LinhaCategoria>("categorias_publicas"),
				tags: await ler<LinhaTag>("tags_publicas"),
			});

		for (const tema of ["confeitaria", "negocios", "personalizado", "antiestresse", "sacramentos", "utilidades"]) {
			await db.exec(`UPDATE vitrine_secao SET tema = '${tema}' WHERE secao_id = '${SECAO}';`);
			assert.equal((await montar()).secoes[0]?.tema, tema);
		}

		await assert.rejects(
			db.exec(`UPDATE vitrine_secao SET tema = 'roxo-neon' WHERE secao_id = '${SECAO}';`),
			/vitrine_secao_tema_check/,
		);

		await db.exec(`UPDATE vitrine_secao SET tema = 'religioso' WHERE secao_id = '${SECAO}';`);
	});

	test("a foto escolhida para o nicho só vale com o produto no site e no nicho (041)", async () => {
		const CAT = "10000000-0000-4000-8000-000000000001";
		await db.exec(`UPDATE vitrine_categoria SET capa_modelo_id = '30000000-0000-4000-8000-000000000003' WHERE categoria_id = '${CAT}';`);
		assert.deepEqual(
			(await ler<LinhaCapa>("capas_publicas")).map(l => [l.categoria, l.produto]),
			[["religioso", "presepio"]],
		);

		// Fora do site: a escolha some, e o nicho volta ao automático.
		await db.exec(`UPDATE vitrine_categoria SET capa_modelo_id = '30000000-0000-4000-8000-000000000002' WHERE categoria_id = '${CAT}';`);
		assert.deepEqual(await ler<LinhaCapa>("capas_publicas"), []);

		// Mudou de nicho: idem.
		await db.exec(`
			UPDATE vitrine_categoria SET capa_modelo_id = '30000000-0000-4000-8000-000000000003' WHERE categoria_id = '${CAT}';
			UPDATE modelo SET categoria_id = NULL WHERE modelo_id = '30000000-0000-4000-8000-000000000003';
		`);
		assert.deepEqual(await ler<LinhaCapa>("capas_publicas"), []);
		await db.exec(`UPDATE modelo SET categoria_id = '${CAT}' WHERE modelo_id = '30000000-0000-4000-8000-000000000003';`);
		assert.equal((await ler<LinhaCapa>("capas_publicas")).length, 1);
	});

	test("loja despublicada esvazia as views", async () => {
		await db.exec(`UPDATE vitrine_config SET publicado = FALSE WHERE user_id = '${UID}';`);
		for (const view of Object.keys(COLUNAS) as (keyof typeof COLUNAS)[]) {
			assert.deepEqual(await ler(view), [], view);
		}
	});
});
