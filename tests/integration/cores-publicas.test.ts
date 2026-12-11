/**
 * `cores_publicas` (migration 036), num Postgres de verdade.
 *
 * É uma porta para a internet: a Vitrine lê com a chave anônima. O que este
 * teste prova é o recorte — entra só tom com rolo ATIVO, só de loja
 * publicada, e sai só nome, grupo, cor, ordem e tipos. Uma coluna a mais
 * aqui (gramas, marca, user_id) é dado interno publicado.
 *
 * O cenário é o do usuário: a semente da 026 e a planilha importada, que é
 * o mais perto da produção que dá para chegar sem a produção.
 */
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { uuid_ossp } from "@electric-sql/pglite/contrib/uuid_ossp";

const RAIZ = process.cwd();
const DIR = path.join(RAIZ, "supabase", "migrations");
const PRELUDIO = readFileSync(path.join(RAIZ, "scripts", "preludio.sql"), "utf8");
const IMPORTACAO = readFileSync(
	path.join(RAIZ, "supabase", "consultas", "importar_filamentos.sql"),
	"utf8",
);
const UID = "00000000-0000-4000-8000-000000000001";
const OUTRO = "00000000-0000-4000-8000-000000000002";

type Linha = {
	loja_slug: string;
	nome: string;
	grupo: string;
	cor_hex: string;
	cor_hex2: string | null;
	cor_hex3: string | null;
	ordem_grupo: number;
	ordem_tom: number;
	tipos: string[];
};

let db: PGlite;

async function cores(): Promise<Linha[]> {
	const r = await db.query<Linha>(
		"SELECT * FROM cores_publicas ORDER BY loja_slug, ordem_grupo, ordem_tom",
	);
	return r.rows;
}

before(async () => {
	db = await PGlite.create({ extensions: { uuid_ossp } });
	await db.exec(PRELUDIO);
	for (const arquivo of readdirSync(DIR).filter(f => f.endsWith(".sql")).sort()) {
		await db.exec(readFileSync(path.join(DIR, arquivo), "utf8"));
	}
	// A semente da 026 só roda para quem já tem produto: monta o cenário.
	await db.exec(`INSERT INTO modelo (nome, user_id) VALUES ('Produto', '${UID}');`);
	await db.exec(readFileSync(path.join(DIR, "026_filamentos.sql"), "utf8"));
	await db.exec(IMPORTACAO);
});

after(async () => {
	await db?.close();
});

describe("cores_publicas", () => {
	test("loja não publicada não mostra cor nenhuma", async () => {
		assert.deepEqual(await cores(), []);
		await db.exec(
			`INSERT INTO vitrine_config (loja_slug, publicado, user_id)
			 VALUES ('imprimimos', FALSE, '${UID}');`,
		);
		assert.deepEqual(await cores(), []);
	});

	test("publicada, mostra os tons que têm rolo ativo, cada um com seus tipos", async () => {
		await db.exec(`UPDATE vitrine_config SET publicado = TRUE WHERE user_id = '${UID}';`);
		const linhas = await cores();
		assert.ok(linhas.length > 10, `poucas cores: ${linhas.length}`);

		const esperado = await db.query<{ n: number }>(
			`SELECT count(DISTINCT r.tom_id)::int AS n
			   FROM filamento_rolo r
			   JOIN filamento_tom t ON t.tom_id = r.tom_id
			   JOIN filamento_grupo_cor g ON g.grupo_id = t.grupo_id
			  WHERE r.status = 'ATIVO' AND r.deleted_at IS NULL
			    AND g.nome <> 'Não informado'
			    AND t.natureza <> 'OUTLET'`,
		);
		assert.equal(linhas.length, esperado.rows[0].n);

		for (const l of linhas) {
			assert.ok(l.tipos.length > 0, `${l.nome} sem tipo`);
			assert.match(l.cor_hex, /^#[0-9A-Fa-f]{6}$/);
			assert.notEqual(l.grupo, "Não informado");
		}
	});

	test("sai só o que é de cliente — nada de gramas, marca ou dono", async () => {
		const r = await db.query<{ column_name: string }>(
			`SELECT column_name FROM information_schema.columns
			  WHERE table_name = 'cores_publicas' ORDER BY ordinal_position`,
		);
		assert.deepEqual(
			r.rows.map(c => c.column_name),
			[
				"loja_slug",
				"nome",
				"grupo",
				"cor_hex",
				"cor_hex2",
				"cor_hex3",
				"ordem_grupo",
				"ordem_tom",
				"tipos",
			],
		);
	});

	test("acabou o último rolo de um tom, o tom sai do site", async () => {
		const antes = await cores();
		const alvo = antes[0].nome;
		await db.exec(
			`UPDATE filamento_rolo r SET status = 'ACABADO', data_fim = CURRENT_DATE
			   FROM filamento_tom t
			  WHERE t.tom_id = r.tom_id AND t.nome = '${alvo}' AND r.user_id = '${UID}';`,
		);
		const depois = await cores();
		assert.equal(depois.length, antes.length - 1);
		assert.ok(!depois.some(l => l.nome === alvo));
	});

	test("tom com cor própria leva o degradê dele; sem cor, herda o do grupo inteiro", async () => {
		await db.exec(
			`INSERT INTO filamento_rolo (numero, tipo_id, tom_id, marca_id, user_id)
			 SELECT 9001, tp.tipo_id, t.tom_id, m.marca_id, '${UID}'
			   FROM filamento_tipo tp, filamento_tom t, filamento_marca m
			  WHERE tp.nome = 'PLA' AND t.nome = 'Arco-íris' AND m.nome = 'Sunlu'
			    AND tp.user_id = '${UID}' AND t.user_id = '${UID}' AND m.user_id = '${UID}';`,
		);
		const arco = (await cores()).find(l => l.nome === "Arco-íris");
		assert.ok(arco, "Arco-íris deveria aparecer com o rolo novo");
		assert.deepEqual(
			[arco.cor_hex, arco.cor_hex2, arco.cor_hex3],
			["#D32F2F", "#F2C200", "#1E63C8"],
		);

		const liso = (await cores()).find(l => l.grupo === "Azul" && l.nome === "Azul");
		if (liso) {
			assert.equal(liso.cor_hex, "#1E63C8");
			assert.equal(liso.cor_hex2, null);
		}
	});

	test("rolo de outro workspace, de loja não publicada, não vaza", async () => {
		await db.exec(
			`INSERT INTO auth.users (id, email) VALUES ('${OUTRO}', 'outro@local');
			 INSERT INTO modelo (nome, user_id) VALUES ('Outro', '${OUTRO}');`,
		);
		await db.exec(readFileSync(path.join(DIR, "026_filamentos.sql"), "utf8"));
		await db.exec(
			`INSERT INTO filamento_rolo (numero, tipo_id, tom_id, marca_id, user_id)
			 SELECT 1, tp.tipo_id, t.tom_id, m.marca_id, '${OUTRO}'
			   FROM filamento_tipo tp, filamento_tom t, filamento_marca m
			  WHERE tp.nome = 'PETG' AND t.nome = 'Verde neon' AND m.nome = 'Sunlu'
			    AND tp.user_id = '${OUTRO}' AND t.user_id = '${OUTRO}' AND m.user_id = '${OUTRO}';`,
		);
		const lojas = new Set((await cores()).map(l => l.loja_slug));
		assert.deepEqual([...lojas], ["imprimimos"]);
	});

	test("a chave anônima pode ler a view", async () => {
		const r = await db.query<{ pode: boolean }>(
			"SELECT has_table_privilege('anon', 'cores_publicas', 'SELECT') AS pode",
		);
		assert.equal(r.rows[0].pode, true);
	});
});
