/**
 * A importação da planilha de filamentos, num Postgres de verdade.
 *
 * `supabase/consultas/importar_filamentos.sql` é gerado por
 * `scripts/importar-filamentos.mjs` a partir da planilha do usuário, e roda
 * **uma vez só**, em produção, à mão. Não há segunda chance: se um nome de
 * tom ou de marca não bater com o que a migration 026 semeou, a subconsulta
 * devolve NULL e o INSERT quebra no meio — com metade dos rolos dentro.
 *
 * Então ele é ensaiado aqui, inteiro, contra as mesmas migrations: aplica
 * tudo num PGlite limpo, importa e confere os números contra a planilha.
 */
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { uuid_ossp } from "@electric-sql/pglite/contrib/uuid_ossp";

import {
	consumoPorMes,
	indicadores,
	ordenarRolos,
	situacaoRolo,
	TOTAL,
} from "@/modules/filamento/estoque";

const RAIZ = process.cwd();
/**
 * O estado em que a produção estava quando esta leva começou (2026-11-02).
 *
 * É um MARCO FIXO, não "o que está aplicado hoje": o teste abaixo existe para
 * provar que a 025 em diante cai em cima de um banco com história e dados,
 * e esse ponto de partida não muda quando mais uma migration sobe.
 */
const ATE_A_024 = (f: string) => f <= "024_";
const PRELUDIO = readFileSync(path.join(RAIZ, "scripts", "preludio.sql"), "utf8");
const IMPORTACAO = readFileSync(
	path.join(RAIZ, "supabase", "consultas", "importar_filamentos.sql"),
	"utf8",
);
const UID = "00000000-0000-4000-8000-000000000001";

let db: PGlite;

before(async () => {
	db = await PGlite.create({ extensions: { uuid_ossp } });
	await db.exec(PRELUDIO);

	const dir = path.join(RAIZ, "supabase", "migrations");
	for (const arquivo of readdirSync(dir).filter(f => f.endsWith(".sql")).sort()) {
		await db.exec(readFileSync(path.join(dir, arquivo), "utf8"));
	}

	// A semente da 026 só roda para quem já tem produto. Um banco limpo não
	// tem nenhum, então o cenário do usuário é montado aqui.
	await db.exec(
		`INSERT INTO modelo (nome, user_id) VALUES ('Produto de teste', '${UID}');`,
	);
	await db.exec(readFileSync(path.join(dir, "026_filamentos.sql"), "utf8"));
});

after(async () => {
	await db?.close();
});

async function umaLinha<T = Record<string, unknown>>(sql: string): Promise<T> {
	const r = await db.query<T>(sql);
	assert.ok(r.rows[0], `query sem resultado: ${sql}`);
	return r.rows[0];
}

describe("a semente da 026", () => {
	test("cria os 3 tipos, 21 grupos, 40 tons e 15 marcas", async () => {
		const r = await umaLinha<{
			tipos: number;
			grupos: number;
			tons: number;
			marcas: number;
			configs: number;
		}>(`SELECT
         (SELECT count(*) FROM filamento_tipo)      ::int AS tipos,
         (SELECT count(*) FROM filamento_grupo_cor) ::int AS grupos,
         (SELECT count(*) FROM filamento_tom)       ::int AS tons,
         (SELECT count(*) FROM filamento_marca)     ::int AS marcas,
         (SELECT count(*) FROM filamento_config)    ::int AS configs`);

		assert.equal(r.tipos, 3);
		assert.equal(r.grupos, 21);
		assert.equal(r.tons, 40);
		assert.equal(r.marcas, 15);
		assert.equal(r.configs, 1);
	});

	test("os grupos estão na ordem que o usuário usa", async () => {
		const r = await db.query<{ nome: string }>(
			"SELECT nome FROM filamento_grupo_cor ORDER BY ordem",
		);
		assert.equal(r.rows[0].nome, "Amarelo");
		assert.equal(r.rows[7].nome, "Azul");
		assert.equal(r.rows[19].nome, "Preto");
		assert.equal(r.rows[20].nome, "Não informado");
	});

	test("rodar a semente de novo não duplica nada", async () => {
		const dir = path.join(RAIZ, "supabase", "migrations");
		await db.exec(readFileSync(path.join(dir, "026_filamentos.sql"), "utf8"));
		const r = await umaLinha<{ grupos: number }>(
			"SELECT count(*)::int AS grupos FROM filamento_grupo_cor",
		);
		assert.equal(r.grupos, 21);
	});
});

describe("a importação da planilha", () => {
	before(async () => {
		await db.exec(IMPORTACAO);
	});

	test("entra inteira: 109 rolos, 4 acabados e 6 compras", async () => {
		const r = await umaLinha<{ ativos: number; acabados: number; compras: number }>(
			`SELECT
         (SELECT count(*) FROM filamento_rolo WHERE status = 'ATIVO')   ::int AS ativos,
         (SELECT count(*) FROM filamento_rolo WHERE status = 'ACABADO') ::int AS acabados,
         (SELECT count(*) FROM filamento_compra)                        ::int AS compras`,
		);
		assert.equal(r.ativos, 109);
		assert.equal(r.acabados, 4);
		assert.equal(r.compras, 6);
	});

	/**
	 * O erro que arruinaria a importação sem ninguém ver: um nome de tom ou de
	 * marca que não exista na semente vira NULL na subconsulta. A coluna é NOT
	 * NULL, então o INSERT quebraria — mas se um dia deixar de ser, este teste
	 * é o que avisa.
	 */
	test("nenhum rolo ficou sem tom, marca ou tipo", async () => {
		const r = await umaLinha<{ orfaos: number }>(
			`SELECT count(*)::int AS orfaos FROM filamento_rolo
        WHERE tom_id IS NULL OR marca_id IS NULL OR tipo_id IS NULL`,
		);
		assert.equal(r.orfaos, 0);
	});

	test("o Nº da etiqueta foi preservado, e nenhum se repete", async () => {
		const r = await umaLinha<{ distintos: number; total: number; maior: number }>(
			`SELECT count(DISTINCT numero)::int AS distintos,
              count(*)::int AS total,
              max(numero)::int AS maior
         FROM filamento_rolo`,
		);
		assert.equal(r.distintos, r.total);
		assert.equal(r.maior, 113);
	});

	test("rodar a importação duas vezes não duplica", async () => {
		await db.exec(IMPORTACAO);
		const r = await umaLinha<{ rolos: number }>(
			"SELECT count(*)::int AS rolos FROM filamento_rolo",
		);
		assert.equal(r.rolos, 113);
	});

	/** Os 4 acabados antigos da planilha não têm data; o CHECK exige uma. */
	test("todo acabado tem data de fim, como o CHECK obriga", async () => {
		const r = await umaLinha<{ sem: number }>(
			`SELECT count(*)::int AS sem FROM filamento_rolo
        WHERE status = 'ACABADO' AND data_fim IS NULL`,
		);
		assert.equal(r.sem, 0);
	});

	test("o CHECK recusa um acabado sem data", async () => {
		await assert.rejects(
			() =>
				db.exec(
					`UPDATE filamento_rolo SET data_fim = NULL WHERE status = 'ACABADO';`,
				),
			/rolo_acabado_tem_data/,
		);
	});
});

describe("os cálculos do módulo rodam sobre os dados reais", () => {
	test("a situação de cada rolo bate com o que a planilha calculava", async () => {
		const r = await db.query<{ gramas: number; acabando: number; medio: number }>(
			`SELECT gramas,
              (gramas <= 200)::int AS acabando,
              (gramas > 200 AND gramas <= 500)::int AS medio
         FROM filamento_rolo WHERE status = 'ATIVO'`,
		);
		for (const linha of r.rows) {
			const s = situacaoRolo(linha.gramas);
			assert.equal(s === "ACABANDO", Boolean(linha.acabando));
			assert.equal(s === "MEDIO", Boolean(linha.medio));
		}
	});

	test("os indicadores somam o estoque inteiro", async () => {
		const rolos = await db.query<{ gramas: number; tipo: string; marca: string }>(
			`SELECT r.gramas, t.nome AS tipo, m.nome AS marca
         FROM filamento_rolo r
         JOIN filamento_tipo t ON t.tipo_id = r.tipo_id
         JOIN filamento_marca m ON m.marca_id = r.marca_id
        WHERE r.status = 'ATIVO'`,
		);
		const acabados = await db.query<{ gramas: number; tipo: string; marca: string }>(
			`SELECT 0 AS gramas, t.nome AS tipo, m.nome AS marca
         FROM filamento_rolo r
         JOIN filamento_tipo t ON t.tipo_id = r.tipo_id
         JOIN filamento_marca m ON m.marca_id = r.marca_id
        WHERE r.status = 'ACABADO'`,
		);

		const porTipo = indicadores("tipo", rolos.rows, acabados.rows, []);
		assert.equal(porTipo.get(TOTAL)?.rolos, 109);
		assert.equal(porTipo.get(TOTAL)?.acabaram, 4);

		const soma = rolos.rows.reduce((s, r) => s + r.gramas, 0);
		assert.equal(porTipo.get(TOTAL)?.gramas, soma);

		// As somas por tipo precisam fechar com o total.
		const tipos = ["PLA", "Silk", "PETG"];
		const somaTipos = tipos.reduce((s, t) => s + (porTipo.get(t)?.rolos ?? 0), 0);
		assert.equal(somaTipos, 109);
	});

	test("a ordem da prateleira roda sobre o catálogo real sem empatar tudo", async () => {
		const r = await db.query<{
			tipoOrdem: number;
			grupoOrdem: number;
			tomOrdem: number;
			gramas: number;
			marca: string;
		}>(
			`SELECT t.ordem AS "tipoOrdem", g.ordem AS "grupoOrdem", tom.ordem AS "tomOrdem",
              r.gramas, m.nome AS marca
         FROM filamento_rolo r
         JOIN filamento_tipo t ON t.tipo_id = r.tipo_id
         JOIN filamento_tom tom ON tom.tom_id = r.tom_id
         JOIN filamento_grupo_cor g ON g.grupo_id = tom.grupo_id
         JOIN filamento_marca m ON m.marca_id = r.marca_id
        WHERE r.status = 'ATIVO'`,
		);

		const ordenados = ordenarRolos(r.rows);
		assert.equal(ordenados.length, 109);
		// O primeiro é PLA (tipo 1) e o último, PETG (tipo 3).
		assert.equal(ordenados[0].tipoOrdem, 1);
		assert.equal(ordenados[ordenados.length - 1].tipoOrdem, 3);
		// Dentro de cada tipo, o grupo nunca anda para trás.
		for (let i = 1; i < ordenados.length; i++) {
			const a = ordenados[i - 1];
			const b = ordenados[i];
			if (a.tipoOrdem === b.tipoOrdem) assert.ok(a.grupoOrdem <= b.grupoOrdem);
		}
	});

	test("o consumo por mês separa os registros sem data da planilha", async () => {
		const r = await db.query<{ dataFim: string | null; tipo: string }>(
			`SELECT to_char(r.data_fim, 'YYYY-MM-DD') AS "dataFim", t.nome AS tipo
         FROM filamento_rolo r
         JOIN filamento_tipo t ON t.tipo_id = r.tipo_id
        WHERE r.status = 'ACABADO'`,
		);
		const linhas = consumoPorMes(r.rows);
		const total = linhas.reduce((s, l) => s + l.rolos, 0);
		assert.equal(total, 4);
	});
});


/**
 * O caminho real de aplicação: uma migration por vez, no SQL Editor.
 *
 * `migrations.test.ts` prova que um Postgres LIMPO aceita todas. Isso não
 * basta: a produção tem história, e a 025 em diante cai em cima de um banco
 * que já estava na 024, com dados. Aqui esse estado é montado e cada arquivo
 * é aplicado sozinho, na ordem — que é como o usuário aplica, colando um de
 * cada vez conforme sobe o código.
 *
 * Uma falha aponta o arquivo pelo nome, em vez de um erro de SQL sem origem.
 */
describe("da 025 em diante, uma a uma, sobre o banco de produção", () => {
	let banco: PGlite;

	const DEPOIS_DA_024 = readdirSync(path.join(RAIZ, "supabase", "migrations"))
		.filter(f => f.endsWith(".sql") && !ATE_A_024(f))
		.sort();

	before(async () => {
		banco = await PGlite.create({ extensions: { uuid_ossp } });
		await banco.exec(PRELUDIO);

		const dir = path.join(RAIZ, "supabase", "migrations");
		for (const arquivo of readdirSync(dir)
			.filter(f => f.endsWith(".sql"))
			.sort()
			.filter(ATE_A_024)) {
			await banco.exec(readFileSync(path.join(dir, arquivo), "utf8"));
		}

		// O cenário do usuário: já existe produto cadastrado, que é como as
		// sementes descobrem de quem é o workspace.
		await banco.exec(
			`INSERT INTO modelo (nome, user_id) VALUES ('Produto de teste', '${UID}');`,
		);

		for (const arquivo of DEPOIS_DA_024) {
			try {
				await banco.exec(readFileSync(path.join(dir, arquivo), "utf8"));
			} catch (e) {
				throw new Error(`${arquivo} falhou: ${(e as Error).message}`);
			}
		}

		// A importação dos filamentos vem depois da 026, e roda uma vez só.
		await banco.exec(IMPORTACAO);
	});

	after(async () => {
		await banco?.close();
	});

	test("deixa o banco pronto para as telas novas", async () => {
		const r = await banco.query<{
			rolos: number;
			compras: number;
			grupos: number;
			categorias: number;
			views: number;
		}>(
			`SELECT
         (SELECT count(*) FROM filamento_rolo)      ::int AS rolos,
         (SELECT count(*) FROM filamento_compra)    ::int AS compras,
         (SELECT count(*) FROM filamento_grupo_cor) ::int AS grupos,
         (SELECT count(*) FROM vitrine_categoria)   ::int AS categorias,
         (SELECT count(*) FROM information_schema.views
           WHERE table_schema = 'public'
             AND table_name IN ('catalogo_publico', 'secoes_publicas',
                                'categorias_publicas', 'tags_publicas',
                                'marca_publica'))   ::int AS views`,
		);
		const linha = r.rows[0];
		assert.equal(linha.rolos, 113, "109 na prateleira + 4 acabados");
		assert.equal(linha.compras, 6);
		assert.equal(linha.grupos, 21);
		assert.equal(linha.categorias, 11);
		assert.equal(linha.views, 5);
	});

	test("traz o lema que o usuário definiu", async () => {
		const r = await banco.query<{ lema: string }>("SELECT lema FROM marca_config");
		assert.equal(r.rows[0]?.lema, "Carinho impresso em 3D");
	});

	/**
	 * Aplicadas à mão, colar a mesma duas vezes é o erro mais fácil de
	 * cometer — e duplicaria rolos, grupos e canais.
	 */
	test("rodar cada uma de novo não duplica nada", async () => {
		const dir = path.join(RAIZ, "supabase", "migrations");
		for (const arquivo of DEPOIS_DA_024) {
			await banco.exec(readFileSync(path.join(dir, arquivo), "utf8"));
		}
		await banco.exec(IMPORTACAO);

		const r = await banco.query<{ rolos: number; grupos: number; canais: number }>(
			`SELECT (SELECT count(*) FROM filamento_rolo)::int     AS rolos,
              (SELECT count(*) FROM filamento_grupo_cor)::int AS grupos,
              (SELECT count(*) FROM config_canal)::int        AS canais`,
		);
		assert.equal(r.rows[0].rolos, 113);
		assert.equal(r.rows[0].grupos, 21);
		assert.equal(r.rows[0].canais, 6, "os seis da semente da 028");
	});

	/** A 031 arquiva Feira e Instagram: eles somem da calculadora. */
	test("a 031 deixa só os canais que têm taxa própria", async () => {
		const r = await banco.query<{ slug: string }>(
			`SELECT slug FROM config_canal WHERE deleted_at IS NULL ORDER BY ordem`,
		);
		const slugs = r.rows.map(x => x.slug);
		assert.equal(slugs.includes("feira"), false);
		assert.equal(slugs.includes("instagram"), false);
		assert.ok(slugs.includes("shopee"));
	});
});


/**
 * O caso real: a 026 foi aplicada numa versão anterior, sem as colunas de
 * cor, e a tela passou a dizer que faltava a migration — com as tabelas e os
 * 113 rolos no lugar.
 *
 * O erro que chega quando o código pede uma coluna inexistente é o mesmo de
 * tabela inexistente, então a tela acusa o motivo errado. Aqui o estado antigo
 * é reconstruído de propósito (derrubando as colunas) e
 * `alinhar_filamentos.sql` precisa devolver o banco ao que o código espera.
 */
describe("alinhar uma 026 antiga", () => {
	let banco: PGlite;

	const ALINHAR = readFileSync(
		path.join(RAIZ, "supabase", "consultas", "alinhar_filamentos.sql"),
		"utf8",
	);

	before(async () => {
		banco = await PGlite.create({ extensions: { uuid_ossp } });
		await banco.exec(PRELUDIO);
		const dir = path.join(RAIZ, "supabase", "migrations");
		for (const arquivo of readdirSync(dir).filter(f => f.endsWith(".sql")).sort()) {
			await banco.exec(readFileSync(path.join(dir, arquivo), "utf8"));
		}
		await banco.exec(
			`INSERT INTO modelo (nome, user_id) VALUES ('Produto de teste', '${UID}');`,
		);
		await banco.exec(readFileSync(path.join(dir, "026_filamentos.sql"), "utf8"));

		// Volta ao estado de quem aplicou a versão anterior. Esse estado é
		// anterior também à 036, cuja view lê as colunas de cor: ela sai junto,
		// e o último teste prova que ela entra depois do alinhamento.
		await banco.exec(`
			DROP VIEW cores_publicas;
			ALTER TABLE filamento_tom       DROP COLUMN cor_hex, DROP COLUMN cor_hex2, DROP COLUMN cor_hex3;
			ALTER TABLE filamento_grupo_cor DROP COLUMN cor_hex2, DROP COLUMN cor_hex3;
			ALTER TABLE filamento_rolo      ADD COLUMN ultimo_peso INTEGER;
		`);
	});

	after(async () => {
		await banco?.close();
	});

	test("sem alinhar, a leitura do sistema quebra — e é esse o sintoma", async () => {
		await assert.rejects(
			() => banco.query("SELECT cor_hex, cor_hex2, cor_hex3 FROM filamento_tom LIMIT 1"),
			/cor_hex/,
		);
	});

	test("alinhar devolve as colunas e as cores dos multicolores", async () => {
		await banco.exec(ALINHAR);

		const r = await umaLinhaDe<{ dual: string; arco1: string; arco3: string; multi: string }>(
			banco,
			`SELECT
         (SELECT cor_hex  FROM filamento_tom WHERE nome = 'Azul e roxo, dual color') AS dual,
         (SELECT cor_hex  FROM filamento_tom WHERE nome = 'Arco-íris')               AS arco1,
         (SELECT cor_hex3 FROM filamento_tom WHERE nome = 'Arco-íris')               AS arco3,
         (SELECT cor_hex2 FROM filamento_grupo_cor WHERE nome = 'Multicolor')        AS multi`,
		);
		assert.equal(r.dual, "#1E63C8");
		assert.equal(r.arco1, "#D32F2F");
		assert.equal(r.arco3, "#1E63C8", "o arco-íris é o único com três cores");
		assert.equal(r.multi, "#C2185B");
	});

	test("o tom comum continua sem cor própria — ele herda a do grupo", async () => {
		const r = await umaLinhaDe<{ cor: string | null }>(
			banco,
			"SELECT cor_hex AS cor FROM filamento_tom WHERE nome = 'Azul claro'",
		);
		assert.equal(r.cor, null);
	});

	test("rodar o alinhamento duas vezes não muda nada", async () => {
		await banco.exec(ALINHAR);
		const r = await umaLinhaDe<{ comCor: number }>(
			banco,
			"SELECT count(*)::int AS \"comCor\" FROM filamento_tom WHERE cor_hex IS NOT NULL",
		);
		assert.equal(r.comCor, 7);
	});

	test("depois de alinhar, a leitura que o sistema faz passa", async () => {
		const r = await banco.query(
			"SELECT tom_id, grupo_id, nome, cor_hex, cor_hex2, cor_hex3, ordem FROM filamento_tom",
		);
		assert.equal(r.rows.length, 40);
	});

	/*
	 * A 036 lê as colunas de cor do tom. Numa 026 antiga ela falharia ("column
	 * t.cor_hex does not exist") — por isso a ordem em produção é alinhar
	 * primeiro, 036 depois (docs/migrations-pendentes.md).
	 */
	test("depois de alinhar, a 036 aplica e a view lê", async () => {
		const dir = path.join(RAIZ, "supabase", "migrations");
		await banco.exec(readFileSync(path.join(dir, "036_cores_publicas.sql"), "utf8"));
		const r = await banco.query("SELECT nome, cor_hex FROM cores_publicas");
		assert.ok(Array.isArray(r.rows));
	});
});

async function umaLinhaDe<T>(db: PGlite, sql: string): Promise<T> {
	const r = await db.query<T>(sql);
	assert.ok(r.rows[0], `query sem resultado: ${sql}`);
	return r.rows[0];
}
