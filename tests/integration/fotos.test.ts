/**
 * Migration 037 — várias fotos por produto — num Postgres de verdade.
 *
 * Prova quatro coisas que só o banco prova:
 *   1. as fotos que já existiam viram a capa da galeria (backfill);
 *   2. `modelo.foto_url` acompanha a primeira foto, por gatilho;
 *   3. a `fotos_publicas` entrega a galeria em ordem, só a do dono do produto
 *      e só de produto que está no site — e a 025 continua rodando de novo;
 *   4. a RLS e o bucket não deixam uma conta mexer em foto de produto alheio.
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
	type LinhaFotos,
	type LinhaProduto,
} from "../../apps/vitrine/src/dados/catalogo-banco";

const RAIZ = process.cwd();
const DIR = path.join(RAIZ, "supabase", "migrations");
const PRELUDIO = readFileSync(path.join(RAIZ, "scripts", "preludio.sql"), "utf8");

/** O usuário da sessão (auth.uid() do prelúdio) e uma conta alheia. */
const UID = "00000000-0000-4000-8000-000000000001";
const OUTRO = "00000000-0000-4000-8000-000000000002";

const COM_FOTO = "30000000-0000-4000-8000-000000000001";
const FOTO_DE_FORA = "30000000-0000-4000-8000-000000000002";
const SEM_FOTO = "30000000-0000-4000-8000-000000000003";
const ALHEIO = "30000000-0000-4000-8000-000000000004";

const BASE = "https://abc.supabase.co/storage/v1/object/public/produto-fotos";
const url = (caminho: string) => `${BASE}/${caminho}`;

let db: PGlite;

async function capa(modeloId: string): Promise<string | null> {
	const r = await db.query<{ foto_url: string | null }>(
		"SELECT foto_url FROM modelo WHERE modelo_id = $1",
		[modeloId]
	);
	return r.rows[0]!.foto_url;
}

async function galeria(modeloId: string): Promise<{ url: string; caminho: string | null }[]> {
	const r = await db.query<{ url: string; caminho: string | null }>(
		`SELECT url, caminho FROM modelo_foto
		  WHERE modelo_id = $1 AND deleted_at IS NULL ORDER BY ordem, created_at`,
		[modeloId]
	);
	return r.rows;
}

/** Roda `fn` como o papel `authenticated` — é onde a RLS vale. */
async function comoUsuario<T>(fn: () => Promise<T>): Promise<T> {
	await db.exec("SET ROLE authenticated");
	try {
		return await fn();
	} finally {
		await db.exec("RESET ROLE");
	}
}

before(async () => {
	db = await PGlite.create({ extensions: { uuid_ossp } });
	await db.exec(PRELUDIO);

	const arquivos = readdirSync(DIR).filter(f => f.endsWith(".sql")).sort();
	const antes = arquivos.filter(f => f < "037");
	const depois = arquivos.filter(f => f >= "037");

	for (const a of antes) await db.exec(readFileSync(path.join(DIR, a), "utf8"));

	// O banco como estava antes da 037: produtos com a foto única de sempre.
	await db.exec(`
		INSERT INTO auth.users (id, email) VALUES ('${OUTRO}', 'outro@local');
		INSERT INTO vitrine_config (loja_slug, publicado, user_id) VALUES ('imprimimos-3d', TRUE, '${UID}');
		INSERT INTO modelo (modelo_id, nome, user_id, slug, vitrine_visivel, foto_url) VALUES
		  ('${COM_FOTO}', 'Presépio', '${UID}', 'presepio', TRUE, '${url(`${COM_FOTO}/foto.jpg`)}?t=99'),
		  ('${FOTO_DE_FORA}', 'Vaso', '${UID}', 'vaso', FALSE, 'https://exemplo.com/vaso.jpg'),
		  ('${SEM_FOTO}', 'Terço', '${UID}', 'terco', FALSE, NULL),
		  ('${ALHEIO}', 'Do outro', '${OUTRO}', 'do-outro', FALSE, NULL);
		INSERT INTO modelo_preco (modelo_id, rotulo, quantidade_minima, preco, user_id)
		VALUES ('${COM_FOTO}', 'Varejo', 1, 80, '${UID}');
	`);

	for (const a of depois) await db.exec(readFileSync(path.join(DIR, a), "utf8"));

	// O que o Supabase concede sozinho aos papéis do PostgREST.
	await db.exec(`
		GRANT USAGE ON SCHEMA public, auth, storage TO authenticated;
		GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
		GRANT ALL ON ALL TABLES IN SCHEMA storage TO authenticated;
		GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public, auth TO authenticated;
	`);
});

after(async () => {
	await db?.close();
});

describe("backfill: a foto de sempre vira a capa", () => {
	test("foto do bucket entra com o caminho, sem o ?t=", async () => {
		assert.deepEqual(await galeria(COM_FOTO), [
			{ url: `${url(`${COM_FOTO}/foto.jpg`)}?t=99`, caminho: `${COM_FOTO}/foto.jpg` },
		]);
	});

	test("foto de fora do bucket entra sem caminho — não há arquivo nosso a apagar", async () => {
		assert.deepEqual(await galeria(FOTO_DE_FORA), [
			{ url: "https://exemplo.com/vaso.jpg", caminho: null },
		]);
	});

	test("produto sem foto continua sem", async () => {
		assert.deepEqual(await galeria(SEM_FOTO), []);
	});

	test("rodar a 037 de novo não duplica", async () => {
		await db.exec(readFileSync(path.join(DIR, "037_modelo_foto.sql"), "utf8"));
		assert.equal((await galeria(COM_FOTO)).length, 1);
	});
});

describe("a capa acompanha a primeira foto", () => {
	test("foto nova no fim não troca a capa", async () => {
		const antes = await capa(SEM_FOTO);
		assert.equal(antes, null);
		await db.exec(`
			INSERT INTO modelo_foto (modelo_id, user_id, url, caminho, ordem) VALUES
			  ('${SEM_FOTO}', '${UID}', '${url(`${SEM_FOTO}/a.webp`)}', '${SEM_FOTO}/a.webp', 0),
			  ('${SEM_FOTO}', '${UID}', '${url(`${SEM_FOTO}/b.webp`)}', '${SEM_FOTO}/b.webp', 1);
		`);
		assert.equal(await capa(SEM_FOTO), url(`${SEM_FOTO}/a.webp`));
	});

	test("reordenar troca a capa", async () => {
		await db.exec(`
			UPDATE modelo_foto SET ordem = 2 WHERE caminho = '${SEM_FOTO}/a.webp';
		`);
		assert.equal(await capa(SEM_FOTO), url(`${SEM_FOTO}/b.webp`));
	});

	test("remover a capa passa a vez para a seguinte", async () => {
		await db.exec(`
			UPDATE modelo_foto SET deleted_at = NOW() WHERE caminho = '${SEM_FOTO}/b.webp';
		`);
		assert.equal(await capa(SEM_FOTO), url(`${SEM_FOTO}/a.webp`));
	});

	test("remover a última deixa o produto sem foto", async () => {
		await db.exec(`
			UPDATE modelo_foto SET deleted_at = NOW() WHERE caminho = '${SEM_FOTO}/a.webp';
		`);
		assert.equal(await capa(SEM_FOTO), null);
	});
});

describe("a view do site (fotos_publicas)", () => {
	/** As linhas que a Vitrine lê, com as colunas que ela pede. */
	async function linhasDoSite() {
		const produtos = await db.query<LinhaProduto>(
			`SELECT ${COLUNAS.catalogo_publico} FROM catalogo_publico ORDER BY nome`
		);
		const fotos = await db.query<LinhaFotos>(
			`SELECT ${COLUNAS.fotos_publicas} FROM fotos_publicas ORDER BY slug`
		);
		return { produtos: produtos.rows, fotos: fotos.rows };
	}

	async function galeria(slug: string): Promise<string[] | undefined> {
		const r = await db.query<{ fotos: string[] }>("SELECT fotos FROM fotos_publicas WHERE slug = $1", [slug]);
		return r.rows[0]?.fotos;
	}

	test("entrega a galeria em ordem, capa primeiro, e passa pelo montarCatalogo", async () => {
		await db.exec(`
			INSERT INTO modelo_foto (modelo_id, user_id, url, caminho, ordem) VALUES
			  ('${COM_FOTO}', '${UID}', '${url(`${COM_FOTO}/lado.webp`)}', '${COM_FOTO}/lado.webp', 1),
			  ('${COM_FOTO}', '${UID}', '${url(`${COM_FOTO}/apagada.webp`)}', '${COM_FOTO}/apagada.webp', 2);
			UPDATE modelo_foto SET deleted_at = NOW() WHERE caminho = '${COM_FOTO}/apagada.webp';
		`);
		assert.deepEqual(await galeria("presepio"), [
			`${url(`${COM_FOTO}/foto.jpg`)}?t=99`,
			url(`${COM_FOTO}/lado.webp`),
		]);

		const catalogo = montarCatalogo({ secoes: [], categorias: [], tags: [], ...(await linhasDoSite()) });
		assert.deepEqual(catalogo.produtos.find(p => p.id === "presepio")?.fotos, [
			`${url(`${COM_FOTO}/foto.jpg`)}?t=99`,
			url(`${COM_FOTO}/lado.webp`),
		]);
	});

	test("o visitante anônimo lê a view", async () => {
		await db.exec("GRANT USAGE ON SCHEMA public TO anon; SET ROLE anon");
		try {
			const r = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM fotos_publicas");
			assert.ok(r.rows[0]!.n >= 1);
		} finally {
			await db.exec("RESET ROLE");
		}
	});

	test("só entra produto que está no site", async () => {
		// O vaso tem galeria (veio do backfill), mas está fora do site; o
		// produto alheio tem foto, mas a loja da outra conta não foi publicada.
		await db.exec(`
			INSERT INTO modelo_foto (modelo_id, user_id, url, ordem)
			VALUES ('${ALHEIO}', '${OUTRO}', 'https://outra/conta.jpg', 0);
		`);
		const r = await db.query<{ slug: string }>("SELECT slug FROM fotos_publicas ORDER BY slug");
		assert.deepEqual(
			r.rows.map(l => l.slug),
			["presepio"],
		);
	});

	test("foto pendurada por outra conta não aparece no produto", async () => {
		// Direto no banco, como superusuário: é o que a RLS impede, e a view
		// precisa aguentar mesmo assim.
		await db.exec(`
			INSERT INTO modelo_foto (modelo_id, user_id, url, ordem)
			VALUES ('${COM_FOTO}', '${OUTRO}', 'https://golpe.example/x.jpg', -1);
		`);
		assert.ok(!(await galeria("presepio"))?.includes("https://golpe.example/x.jpg"));
		assert.equal(await capa(COM_FOTO), `${url(`${COM_FOTO}/foto.jpg`)}?t=99`);
	});

	test("produto gravado pelo código antigo, sem linha na tabela, fica com a foto_url", async () => {
		await db.exec(`
			UPDATE modelo_foto SET deleted_at = NOW() WHERE modelo_id = '${COM_FOTO}';
			UPDATE modelo SET foto_url = '${url(`${COM_FOTO}/antiga.jpg`)}' WHERE modelo_id = '${COM_FOTO}';
		`);
		assert.equal(await galeria("presepio"), undefined);

		const catalogo = montarCatalogo({ secoes: [], categorias: [], tags: [], ...(await linhasDoSite()) });
		assert.deepEqual(catalogo.produtos.find(p => p.id === "presepio")?.fotos, [url(`${COM_FOTO}/antiga.jpg`)]);
	});
});

describe("ninguém mexe em foto de produto alheio", () => {
	test("a RLS recusa foto no produto de outro workspace", async () => {
		await assert.rejects(
			comoUsuario(() =>
				db.exec(`
					INSERT INTO modelo_foto (modelo_id, url, ordem)
					VALUES ('${ALHEIO}', '${url(`${ALHEIO}/x.webp`)}', 0);
				`)
			),
			/row-level security/
		);
	});

	test("a RLS aceita foto no próprio produto", async () => {
		await comoUsuario(() =>
			db.exec(`
				INSERT INTO modelo_foto (modelo_id, url, caminho, ordem)
				VALUES ('${FOTO_DE_FORA}', '${url(`${FOTO_DE_FORA}/y.webp`)}', '${FOTO_DE_FORA}/y.webp', 5);
			`)
		);
		assert.equal((await galeria(FOTO_DE_FORA)).length, 2);
	});

	test("o bucket recusa arquivo na pasta de produto alheio", async () => {
		await assert.rejects(
			comoUsuario(() =>
				db.exec(`
					INSERT INTO storage.objects (bucket_id, name)
					VALUES ('produto-fotos', '${ALHEIO}/x.webp');
				`)
			),
			/row-level security/
		);
	});

	test("o bucket recusa arquivo fora de pasta de produto", async () => {
		await assert.rejects(
			comoUsuario(() =>
				db.exec(`
					INSERT INTO storage.objects (bucket_id, name)
					VALUES ('produto-fotos', 'solto.webp');
				`)
			),
			/row-level security/
		);
	});

	test("o bucket aceita arquivo na pasta do próprio produto", async () => {
		await comoUsuario(() =>
			db.exec(`
				INSERT INTO storage.objects (bucket_id, name)
				VALUES ('produto-fotos', '${COM_FOTO}/nova.webp');
			`)
		);
		const r = await db.query<{ n: number }>(
			`SELECT COUNT(*)::int AS n FROM storage.objects WHERE name = '${COM_FOTO}/nova.webp'`
		);
		assert.equal(r.rows[0]!.n, 1);
	});
});
