/**
 * A conversão do consignado: os envios antigos viram movimentações.
 *
 * É o passo mais perigoso desta mudança. Se a conversão errar, o saldo de
 * cada loja nasce errado, e a primeira conferência cobra o parceiro pelo
 * número errado — um erro que só aparece quando alguém reclama.
 *
 * A propriedade que importa e que este arquivo prova:
 *
 *     saldo do livro = qtd_enviada − qtd_vendida − qtd_devolvida
 *
 * que é exatamente a fórmula que o sistema sempre usou. Não é coincidência:
 * é a mesma conta escrita de outro jeito, e o teste existe para garantir que
 * continue sendo.
 */
import { test, describe, before } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { uuid_ossp } from "@electric-sql/pglite/contrib/uuid_ossp";

const RAIZ = process.cwd();
const MIGRATIONS = path.join(RAIZ, "supabase", "migrations");
const PRELUDIO = readFileSync(path.join(RAIZ, "scripts", "preludio.sql"), "utf8");

const arquivos = readdirSync(MIGRATIONS)
	.filter(f => f.endsWith(".sql"))
	.sort();
const ATE_029 = arquivos.filter(f => f < "030");
const M030 = arquivos.find(f => f.startsWith("030"))!;

const LOJA = "aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa";
const LOJA_B = "aaaaaaaa-2222-4222-8222-aaaaaaaaaaaa";
const GATO = "bbbbbbbb-1111-4111-8111-bbbbbbbbbbbb";
const FOCA = "bbbbbbbb-2222-4222-8222-bbbbbbbbbbbb";

/**
 * Um estado parecido com o real: dois envios para a mesma loja, um deles já
 * conferido com venda e devolução, outro ainda aberto; e uma segunda loja
 * com um envio intocado.
 */
const SEMENTE = `
INSERT INTO revendedor (revendedor_id, nome, modelo_acerto, comissao_fixa, comissao_pct)
VALUES ('${LOJA}',   'Loja do Centro', 'COMISSAO', 0, 0.30),
       ('${LOJA_B}', 'Loja da Praia',  'COMISSAO', 5, 0.25);

INSERT INTO modelo (modelo_id, codigo, nome, custo_producao)
VALUES ('${GATO}', 'MOD-001', 'Gato articulado', 2.50),
       ('${FOCA}', 'MOD-002', 'Foca',            3.10);

INSERT INTO modelo_preco (modelo_id, rotulo, quantidade_minima, preco, ativo)
VALUES ('${GATO}', 'Unitário', 1, 12.00, TRUE),
       ('${FOCA}', 'Unitário', 1, 15.00, TRUE);

INSERT INTO revendedor_modelo_preco (revendedor_id, modelo_id, rotulo, quantidade_minima, preco, ativo)
VALUES ('${LOJA}', '${GATO}', 'Unitário', 1, 10.00, TRUE);

INSERT INTO envio (envio_id, revendedor_id, data_envio, status)
VALUES ('cccccccc-1111-4111-8111-cccccccccccc', '${LOJA}',   '2026-01-10', 'ABERTO'),
       ('cccccccc-2222-4222-8222-cccccccccccc', '${LOJA}',   '2026-03-05', 'ABERTO'),
       ('cccccccc-3333-4333-8333-cccccccccccc', '${LOJA_B}', '2026-02-01', 'ABERTO');

INSERT INTO envio_item
  (envio_id, modelo_id, modelo_acerto, qtd_enviada, qtd_vendida, qtd_devolvida, preco_unitario, preco_origem)
VALUES
  -- Primeiro envio: 10 gatos, 6 vendidos, 1 devolvido → sobram 3
  ('cccccccc-1111-4111-8111-cccccccccccc', '${GATO}', 'COMISSAO', 10, 6, 1, 10.00, 'REVENDEDOR'),
  -- e 4 focas intocadas
  ('cccccccc-1111-4111-8111-cccccccccccc', '${FOCA}', 'COMISSAO',  4, 0, 0, 15.00, 'MODELO'),
  -- Segundo envio, mais caro: o preço do dia é outro
  ('cccccccc-2222-4222-8222-cccccccccccc', '${GATO}', 'COMISSAO',  5, 1, 0, 11.00, 'MANUAL'),
  -- Outra loja
  ('cccccccc-3333-4333-8333-cccccccccccc', '${FOCA}', 'COMISSAO',  7, 2, 0, 15.00, 'MODELO');

INSERT INTO acerto (revendedor_id, envio_id, modelo_acerto, comissao_calculada, valor_liquido, status, data_conferencia)
VALUES ('${LOJA}', 'cccccccc-1111-4111-8111-cccccccccccc', 'COMISSAO', 18.00, 42.00, 'PENDENTE', '2026-02-20');
`;

async function bancoConvertido(): Promise<PGlite> {
	const db = await PGlite.create({ extensions: { uuid_ossp } });
	await db.exec(PRELUDIO);
	for (const f of ATE_029) {
		try {
			await db.exec(readFileSync(path.join(MIGRATIONS, f), "utf8"));
		} catch (e) {
			throw new Error(`${f} falhou: ${(e as Error).message}`);
		}
	}
	await db.exec(SEMENTE);
	await db.exec(readFileSync(path.join(MIGRATIONS, M030), "utf8"));
	return db;
}

async function saldo(db: PGlite, loja: string, modelo: string): Promise<number> {
	const r = await db.query<{ saldo: number }>(
		`SELECT COALESCE(SUM(delta), 0)::int AS saldo FROM loja_movimento
		  WHERE revendedor_id = $1 AND modelo_id = $2 AND deleted_at IS NULL`,
		[loja, modelo],
	);
	return r.rows[0].saldo;
}

describe("conversão dos envios em movimentações", () => {
	let db: PGlite;
	before(async () => {
		db = await bancoConvertido();
	});

	/**
	 * A propriedade central, conferida contra a própria fórmula antiga, em
	 * SQL, para todos os itens de uma vez. Um item que divergir aparece.
	 */
	test("o saldo do livro bate com a fórmula antiga, item a item", async () => {
		const r = await db.query<{ divergentes: number }>(`
			WITH antigo AS (
			  SELECT e.revendedor_id, ei.modelo_id,
			         SUM(ei.qtd_enviada - COALESCE(ei.qtd_vendida, 0) - COALESCE(ei.qtd_devolvida, 0)) AS saldo
			    FROM envio_item ei
			    JOIN envio e ON e.envio_id = ei.envio_id
			   WHERE ei.deleted_at IS NULL AND e.deleted_at IS NULL
			   GROUP BY 1, 2
			), novo AS (
			  SELECT revendedor_id, modelo_id, SUM(delta) AS saldo
			    FROM loja_movimento WHERE deleted_at IS NULL
			   GROUP BY 1, 2
			)
			SELECT count(*)::int AS divergentes
			  FROM antigo a FULL JOIN novo n
			    ON n.revendedor_id = a.revendedor_id AND n.modelo_id = a.modelo_id
			 WHERE COALESCE(a.saldo, -1) <> COALESCE(n.saldo, -1)
		`);
		assert.equal(r.rows[0].divergentes, 0);
	});

	test("os números de uma loja conhecida", async () => {
		// 10 enviados − 6 vendidos − 1 devolvido, mais 5 − 1 do segundo envio.
		assert.equal(await saldo(db, LOJA, GATO), 3 + 4);
		assert.equal(await saldo(db, LOJA, FOCA), 4);
		assert.equal(await saldo(db, LOJA_B, FOCA), 5);
	});

	test("cada tipo virou o movimento certo", async () => {
		const r = await db.query<{ tipo: string; total: number }>(
			`SELECT tipo, SUM(ABS(delta))::int AS total FROM loja_movimento GROUP BY tipo ORDER BY tipo`,
		);
		const por = Object.fromEntries(r.rows.map(x => [x.tipo, x.total]));
		assert.equal(por.ENVIO, 10 + 4 + 5 + 7);
		assert.equal(por.VENDA, 6 + 1 + 2);
		assert.equal(por.RETIRADA, 1);
	});

	/** Preço de março é outro: o movimento tem de levar o do seu próprio dia. */
	test("o preço de cada movimento é o do envio, não o de hoje", async () => {
		const r = await db.query<{ data: string; preco: string }>(
			`SELECT data::text, preco_unitario::text AS preco FROM loja_movimento
			  WHERE modelo_id = $1 AND tipo = 'ENVIO' ORDER BY data`,
			[GATO],
		);
		assert.equal(r.rows.length, 2);
		assert.equal(Number(r.rows[0].preco), 10);
		assert.equal(Number(r.rows[1].preco), 11);
	});

	test("a venda fica na data da conferência quando existe acerto", async () => {
		const r = await db.query<{ data: string }>(
			`SELECT data::text FROM loja_movimento
			  WHERE tipo = 'VENDA' AND modelo_id = $1 AND revendedor_id = $2 ORDER BY data`,
			[GATO, LOJA],
		);
		assert.equal(r.rows[0].data, "2026-02-20");
	});

	test("cada movimento guarda de qual envio veio", async () => {
		const r = await db.query<{ orfaos: number }>(
			`SELECT count(*)::int AS orfaos FROM loja_movimento WHERE envio_id IS NULL`,
		);
		assert.equal(r.rows[0].orfaos, 0);
	});

	test("o dono do workspace é preservado", async () => {
		const r = await db.query<{ divergentes: number }>(`
			SELECT count(*)::int AS divergentes
			  FROM loja_movimento lm JOIN envio e ON e.envio_id = lm.envio_id
			 WHERE lm.user_id IS DISTINCT FROM e.user_id
		`);
		assert.equal(r.rows[0].divergentes, 0);
	});
});

describe("preços trazidos para a vigência", () => {
	let db: PGlite;
	before(async () => {
		db = await bancoConvertido();
	});

	/** Sem isto as telas novas mostrariam "sem preço" e o acerto sairia zerado. */
	test("o catálogo vira preço geral", async () => {
		const r = await db.query<{ preco: string }>(
			`SELECT preco::text FROM preco_vigencia WHERE modelo_id = $1 AND revendedor_id IS NULL`,
			[FOCA],
		);
		assert.equal(Number(r.rows[0].preco), 15);
	});

	test("o preço por revendedor vira exceção da loja", async () => {
		const r = await db.query<{ preco: string }>(
			`SELECT preco::text FROM preco_vigencia WHERE modelo_id = $1 AND revendedor_id = $2`,
			[GATO, LOJA],
		);
		assert.equal(Number(r.rows[0].preco), 10);
	});

	/** A vigência tem de cobrir envios antigos, senão eles ficam sem preço. */
	test("a vigência começa antes de qualquer envio", async () => {
		const r = await db.query<{ depois: number }>(`
			SELECT count(*)::int AS depois FROM preco_vigencia pv
			 WHERE pv.vigente_de > (SELECT MIN(data_envio) FROM envio)
		`);
		assert.equal(r.rows[0].depois, 0);
	});
});

describe("rodar a conversão duas vezes", () => {
	/**
	 * A migration é aplicada à mão, no SQL Editor. Colar duas vezes é o erro
	 * mais fácil de cometer — e duplicaria o estoque de todas as lojas.
	 */
	test("não duplica nada", async () => {
		const db = await bancoConvertido();
		const antes = await db.query<{ n: number }>(
			`SELECT count(*)::int AS n FROM loja_movimento`,
		);
		await db.exec(readFileSync(path.join(MIGRATIONS, M030), "utf8"));
		const depois = await db.query<{ n: number }>(
			`SELECT count(*)::int AS n FROM loja_movimento`,
		);
		assert.equal(depois.rows[0].n, antes.rows[0].n);
		assert.equal(await saldo(db, LOJA, GATO), 7);
	});

	test("nem os preços de vigência", async () => {
		const db = await bancoConvertido();
		await db.exec(readFileSync(path.join(MIGRATIONS, M030), "utf8"));
		const r = await db.query<{ n: number }>(
			`SELECT count(*)::int AS n FROM preco_vigencia`,
		);
		assert.equal(r.rows[0].n, 3);
	});
});

describe("os acertos antigos", () => {
	let db: PGlite;
	before(async () => {
		db = await bancoConvertido();
	});

	test("ganham o lado que o modelo antigo não perguntava", async () => {
		const r = await db.query<{ quem: string; bruto: string }>(
			`SELECT quem_recebe AS quem, valor_bruto::text AS bruto FROM acerto`,
		);
		assert.equal(r.rows[0].quem, "EMPRESA");
		// bruto = comissão + líquido, que é o que foi vendido antes da comissão.
		assert.equal(Number(r.rows[0].bruto), 60);
	});

	test("continuam de pé: nada foi removido", async () => {
		const r = await db.query<{ envios: number; itens: number }>(
			`SELECT (SELECT count(*)::int FROM envio) AS envios,
			        (SELECT count(*)::int FROM envio_item) AS itens`,
		);
		assert.equal(r.rows[0].envios, 3);
		assert.equal(r.rows[0].itens, 4);
	});
});

describe("conversão sem dado nenhum", () => {
	/** Workspace novo: a migration tem de passar sem reclamar. */
	test("roda num banco vazio", async () => {
		const db = await PGlite.create({ extensions: { uuid_ossp } });
		await db.exec(PRELUDIO);
		for (const f of ATE_029) {
			await db.exec(readFileSync(path.join(MIGRATIONS, f), "utf8"));
		}
		await db.exec(readFileSync(path.join(MIGRATIONS, M030), "utf8"));
		const r = await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM loja_movimento`);
		assert.equal(r.rows[0].n, 0);
	});
});
