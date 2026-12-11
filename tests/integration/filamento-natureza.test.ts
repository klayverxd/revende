/**
 * Migration 039 — natureza da cor e compra de outlet —, num Postgres de verdade.
 *
 * O cenário é o do usuário: a semente da 026 e a planilha importada, com os
 * dois rolos de "Laranja, troca de cor" (nº 43 e 92), que na verdade são
 * outlet, e o "Azul e verde, troca de cor" (nº 20), que é bicolor de
 * verdade. A 039 roda DEPOIS dos dados, como vai rodar na produção.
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
const M039 = readFileSync(path.join(DIR, "039_filamento_natureza.sql"), "utf8");
const UID = "00000000-0000-4000-8000-000000000001";

let db: PGlite;

type Tom = { nome: string; natureza: string; cor_hex2: string | null };

async function tom(nome: string): Promise<Tom | undefined> {
	const r = await db.query<Tom>(
		"SELECT nome, natureza, cor_hex2 FROM filamento_tom WHERE nome = $1 AND user_id = $2",
		[nome, UID],
	);
	return r.rows[0];
}

async function falha(sql: string): Promise<string> {
	try {
		await db.exec(sql);
	} catch (e) {
		return (e as Error).message;
	}
	return "";
}

before(async () => {
	db = await PGlite.create({ extensions: { uuid_ossp } });
	await db.exec(PRELUDIO);
	for (const arquivo of readdirSync(DIR).filter(f => f.endsWith(".sql")).sort()) {
		await db.exec(readFileSync(path.join(DIR, arquivo), "utf8"));
	}
	await db.exec(`INSERT INTO modelo (nome, user_id) VALUES ('Produto', '${UID}');`);
	await db.exec(readFileSync(path.join(DIR, "026_filamentos.sql"), "utf8"));
	await db.exec(IMPORTACAO);
	// Agora sim, com os dados no lugar: é o caminho da produção.
	await db.exec(M039);
});

after(async () => {
	await db?.close();
});

describe("039: o que era 'troca de cor'", () => {
	test("o laranja virou outlet, com nome que diz isso, e cor única", async () => {
		assert.equal(await tom("Laranja, troca de cor"), undefined);
		const laranja = await tom("Laranja outlet");
		assert.ok(laranja, "o tom deveria ter sido renomeado");
		assert.equal(laranja.natureza, "OUTLET");
		// O vermelho que a 026 pôs como segunda cor era chute: o que chegou
		// foi laranja.
		assert.equal(laranja.cor_hex2, null);
	});

	test("os rolos 43 e 92 continuam lá, agora no tom de outlet", async () => {
		const r = await db.query<{ numero: number }>(
			`SELECT r.numero FROM filamento_rolo r
			   JOIN filamento_tom t ON t.tom_id = r.tom_id
			  WHERE t.nome = 'Laranja outlet' AND r.user_id = $1
			  ORDER BY r.numero`,
			[UID],
		);
		assert.deepEqual(
			r.rows.map(x => x.numero),
			[43, 92],
		);
	});

	test("o azul e verde virou bicolor, com as duas cores", async () => {
		assert.equal(await tom("Azul e verde, troca de cor"), undefined);
		const bicolor = await tom("Azul e verde, bicolor");
		assert.ok(bicolor);
		assert.equal(bicolor.natureza, "BICOLOR");
		assert.ok(bicolor.cor_hex2, "o bicolor mantém a segunda cor");
	});

	test("dual color é bicolor; arco-íris é degradê; o resto é lisa", async () => {
		assert.equal((await tom("Azul e roxo, dual color"))?.natureza, "BICOLOR");
		assert.equal((await tom("Verde e roxo, dual color"))?.natureza, "BICOLOR");
		assert.equal((await tom("Arco-íris"))?.natureza, "DEGRADE");
		assert.equal((await tom("Roxo galáxia"))?.natureza, "LISA");
		assert.equal((await tom("Azul royal"))?.natureza, "LISA");
	});

	test("rodar de novo não muda nada", async () => {
		const ler = () =>
			db.query("SELECT tom_id, nome, natureza, cor_hex2 FROM filamento_tom ORDER BY tom_id");
		const antes = await ler();
		await db.exec(M039);
		await db.exec(M039);
		assert.deepEqual((await ler()).rows, antes.rows);
	});

	test("rodar de novo não desfaz a escolha de quem editou depois", async () => {
		// Alguém cadastrou um tom com o nome antigo e disse que é degradê. A
		// migration só reclassifica o que ainda está LISA, que é o estado de
		// quem nunca escolheu.
		await db.exec(
			`INSERT INTO filamento_tom (grupo_id, nome, natureza, cor_hex, cor_hex2, ordem, user_id)
			 SELECT grupo_id, 'Laranja, troca de cor', 'DEGRADE', '#F07820', '#D32F2F', 99, '${UID}'
			   FROM filamento_grupo_cor WHERE nome = 'Laranja' AND user_id = '${UID}';`,
		);
		await db.exec(M039);
		const t = await tom("Laranja, troca de cor");
		assert.ok(t, "o nome já usado por 'Laranja outlet' impede renomear este");
		assert.equal(t.natureza, "DEGRADE");
		assert.equal(t.cor_hex2, "#D32F2F");
		await db.exec(`DELETE FROM filamento_tom WHERE nome = 'Laranja, troca de cor';`);
	});

	test("natureza fora da lista é recusada pelo banco", async () => {
		const erro = await falha(
			`UPDATE filamento_tom SET natureza = 'TROCA_DE_COR' WHERE nome = 'Azul royal';`,
		);
		assert.match(erro, /check/i);
	});
});

describe("039: compra de outlet", () => {
	async function ids() {
		const r = await db.query<{ tipo_id: string; marca_id: string }>(
			`SELECT tp.tipo_id, m.marca_id
			   FROM filamento_tipo tp, filamento_marca m
			  WHERE tp.nome = 'PLA' AND m.nome = 'Volt'
			    AND tp.user_id = $1 AND m.user_id = $1`,
			[UID],
		);
		return r.rows[0]!;
	}

	test("compra comum continua exigindo a cor", async () => {
		const { tipo_id, marca_id } = await ids();
		const erro = await falha(
			`INSERT INTO filamento_compra (tipo_id, tom_id, marca_id, rolos, gramas_por_rolo, user_id)
			 VALUES ('${tipo_id}', NULL, '${marca_id}', 1, 1000, '${UID}');`,
		);
		assert.match(erro, /filamento_compra_tom_ou_outlet/);
	});

	test("compra de outlet entra sem cor — ela se descobre na chegada", async () => {
		const { tipo_id, marca_id } = await ids();
		await db.exec(
			`INSERT INTO filamento_compra (tipo_id, tom_id, outlet, marca_id, rolos, gramas_por_rolo, user_id)
			 VALUES ('${tipo_id}', NULL, TRUE, '${marca_id}', 2, 1000, '${UID}');`,
		);
		const r = await db.query<{ n: number }>(
			"SELECT count(*)::int AS n FROM filamento_compra WHERE outlet AND tom_id IS NULL",
		);
		assert.equal(r.rows[0]!.n, 1);
	});
});

describe("039: o site não mostra outlet", () => {
	test("o laranja outlet tem rolo ativo e mesmo assim não aparece", async () => {
		await db.exec(
			`INSERT INTO vitrine_config (loja_slug, publicado, user_id)
			 VALUES ('imprimimos', TRUE, '${UID}');`,
		);
		const r = await db.query<{ nome: string }>("SELECT nome FROM cores_publicas");
		const nomes = r.rows.map(x => x.nome);
		assert.ok(nomes.length > 10, `poucas cores: ${nomes.length}`);
		assert.ok(!nomes.includes("Laranja outlet"), "outlet não pode ir para o site");
		assert.ok(nomes.includes("Azul e verde, bicolor"), "bicolor continua no site");
	});

	test("a view continua com as mesmas colunas da 036", async () => {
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
});
