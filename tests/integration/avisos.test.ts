/**
 * Prova que a migration 038 avisa só quem deve e esconde o resto.
 *
 * O aviso tem duas portas que precisam ficar fechadas pelo BANCO, não pela
 * tela: um aviso só é lido por quem o recebe, e as chaves do aparelho de
 * alguém só saem para quem é do mesmo workspace. A tela nunca pede nada
 * disso errado — mas uma Server Action é um endpoint HTTP, e o que protege
 * de verdade é a RLS.
 *
 * O prelúdio fixa `auth.uid()` num usuário só. Aqui ele é trocado por uma
 * versão que lê `teste.uid`, para o mesmo banco ser visto por três pessoas:
 * o dono, um membro da equipe dele e um estranho com workspace próprio.
 */
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { uuid_ossp } from "@electric-sql/pglite/contrib/uuid_ossp";

import { TIPOS_DE_AVISO } from "@/modules/aviso/aviso";

const DIR = path.join(process.cwd(), "supabase", "migrations");
const PRELUDIO = readFileSync(path.join(process.cwd(), "scripts", "preludio.sql"), "utf8");

const DONO = "00000000-0000-4000-8000-000000000001";
const MEMBRO = "00000000-0000-4000-8000-000000000002";
const ESTRANHO = "00000000-0000-4000-8000-000000000003";

let db: PGlite;

/** Roda `fn` como `uid`, com a RLS valendo. */
async function como<T>(uid: string, fn: () => Promise<T>): Promise<T> {
	await db.query("SELECT set_config('teste.uid', $1, false)", [uid]);
	await db.exec("SET ROLE authenticated");
	try {
		return await fn();
	} finally {
		await db.exec("RESET ROLE");
	}
}

async function avisar(destinatario: string, extra = "") {
	return db.query(
		`INSERT INTO notificacao (destinatario_id, tipo, titulo, url ${extra ? ", criado_por" : ""})
		 VALUES ($1, 'MENCAO', 'alguém marcou você', '/producao/x' ${extra ? ", $2" : ""})`,
		extra ? [destinatario, extra] : [destinatario]
	);
}

before(async () => {
	db = await PGlite.create({ extensions: { uuid_ossp } });
	await db.exec(PRELUDIO);
	for (const arquivo of readdirSync(DIR).filter(f => f.endsWith(".sql")).sort()) {
		await db.exec(readFileSync(path.join(DIR, arquivo), "utf8"));
	}

	await db.exec(`
		CREATE OR REPLACE FUNCTION auth.uid() RETURNS UUID LANGUAGE sql STABLE AS $fn$
		  SELECT COALESCE(NULLIF(current_setting('teste.uid', true), ''), '${DONO}')::uuid
		$fn$;

		INSERT INTO auth.users (id, email) VALUES
		  ('${MEMBRO}', 'ana@local'),
		  ('${ESTRANHO}', 'estranho@local');

		INSERT INTO membro_equipe (dono_id, membro_id, email_convidado) VALUES
		  ('${DONO}', '${MEMBRO}', 'ana@local'),
		  ('${DONO}', NULL, 'convite@local');

		-- O que o Supabase concede sozinho aos papéis do PostgREST.
		GRANT USAGE ON SCHEMA public, auth TO authenticated;
		GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
	`);
});

after(async () => {
	await db?.close();
});

describe("as pessoas do workspace", () => {
	async function pessoas(uid: string) {
		return como(uid, async () => {
			const r = await db.query<{ id: string; email: string; eu: boolean }>(
				"SELECT id, email, eu FROM pessoas_do_workspace() ORDER BY email"
			);
			return r.rows;
		});
	}

	test("o dono vê a si e quem aceitou o convite — convite pendente não entra", async () => {
		assert.deepEqual(await pessoas(DONO), [
			{ id: MEMBRO, email: "ana@local", eu: false },
			{ id: DONO, email: "dono@local", eu: true },
		]);
	});

	/** Era o buraco: membro_equipe não mostra ao membro a linha do dono. */
	test("o membro enxerga o dono", async () => {
		assert.deepEqual(await pessoas(MEMBRO), [
			{ id: MEMBRO, email: "ana@local", eu: true },
			{ id: DONO, email: "dono@local", eu: false },
		]);
	});

	test("o estranho só vê a si mesmo", async () => {
		assert.deepEqual(await pessoas(ESTRANHO), [
			{ id: ESTRANHO, email: "estranho@local", eu: true },
		]);
	});
});

describe("o aviso", () => {
	test("o membro avisa o dono, e o aviso nasce no workspace do dono", async () => {
		await como(MEMBRO, () => avisar(DONO));
		const r = await db.query<{ user_id: string; criado_por: string }>(
			"SELECT user_id, criado_por FROM notificacao WHERE destinatario_id = $1",
			[DONO]
		);
		assert.deepEqual(r.rows, [{ user_id: DONO, criado_por: MEMBRO }]);
	});

	/**
	 * Por isso `avisar()` gera o id e não pede a linha de volta: o aviso é
	 * de outra pessoa, quem grava não pode lê-lo, e com RETURNING o Postgres
	 * recusa o insert inteiro.
	 */
	test("avisar outra pessoa não devolve a linha — e com RETURNING nem grava", async () => {
		await assert.rejects(
			() =>
				como(MEMBRO, () =>
					db.query(
						`INSERT INTO notificacao (destinatario_id, tipo, titulo, url)
						 VALUES ($1, 'MENCAO', 'x', '/producao/x') RETURNING notificacao_id`,
						[DONO]
					)
				),
			/row-level security/
		);
	});

	test("ninguém avisa quem é de fora do workspace", async () => {
		await assert.rejects(() => como(MEMBRO, () => avisar(ESTRANHO)));
		await assert.rejects(() => como(ESTRANHO, () => avisar(DONO)));
	});

	test("ninguém avisa em nome de outro", async () => {
		await assert.rejects(() => como(MEMBRO, () => avisar(DONO, DONO)));
	});

	test("cada um lê só o que é seu — nem o dono lê o aviso dos outros", async () => {
		await como(DONO, () => avisar(MEMBRO));
		const contar = (uid: string) =>
			como(uid, async () => {
				const r = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM notificacao");
				return r.rows[0]!.n;
			});
		assert.equal(await contar(DONO), 1);
		assert.equal(await contar(MEMBRO), 1);
		assert.equal(await contar(ESTRANHO), 0);
	});

	test("só o destinatário marca como lido", async () => {
		const marcar = (uid: string) =>
			como(uid, async () => {
				const r = await db.query(
					"UPDATE notificacao SET lida_em = NOW() WHERE destinatario_id = $1 AND lida_em IS NULL",
					[DONO]
				);
				return r.affectedRows ?? 0;
			});
		assert.equal(await marcar(MEMBRO), 0);
		assert.equal(await marcar(DONO), 1);
	});

	test("ninguém apaga aviso", async () => {
		const apagados = await como(DONO, async () => {
			const r = await db.query("DELETE FROM notificacao");
			return r.affectedRows ?? 0;
		});
		assert.equal(apagados, 0);
	});

	test("o link do aviso é sempre um caminho do sistema", async () => {
		for (const url of ["https://golpe.com", "//golpe.com", "javascript:alert(1)"]) {
			await assert.rejects(
				() =>
					db.query(
						`INSERT INTO notificacao (destinatario_id, tipo, titulo, url, user_id)
						 VALUES ($1, 'MENCAO', 'x', $2, $1)`,
						[DONO, url]
					),
				url
			);
		}
	});

	test("os tipos do banco são os do código", async () => {
		const r = await db.query<{ def: string }>(
			"SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conname = 'notificacao_tipo_check'"
		);
		const noBanco = [...r.rows[0]!.def.matchAll(/'([A-Z_]+)'/g)].map(m => m[1]).sort();
		assert.deepEqual(noBanco, [...TIPOS_DE_AVISO].sort());
	});
});

describe("os aparelhos", () => {
	const ENDERECO = "https://fcm.googleapis.com/fcm/send/aparelho-da-ana";

	test("cada um vê só os seus", async () => {
		await como(MEMBRO, () =>
			db.query("SELECT registrar_inscricao($1, 'chave', 'segredo', 'Chrome no Android')", [ENDERECO])
		);
		const doDono = await como(DONO, async () => {
			const r = await db.query("SELECT * FROM push_inscricao");
			return r.rows.length;
		});
		assert.equal(doDono, 0);
	});

	test("as chaves do aparelho saem para o envio só dentro do workspace", async () => {
		const pedir = (uid: string) =>
			como(uid, async () => {
				const r = await db.query<{ endpoint: string }>(
					"SELECT endpoint FROM inscricoes_para_aviso($1::uuid[])",
					[[MEMBRO]]
				);
				return r.rows.map(x => x.endpoint);
			});
		assert.deepEqual(await pedir(DONO), [ENDERECO]);
		assert.deepEqual(await pedir(ESTRANHO), []);
	});

	test("o estranho não apaga aparelho de ninguém", async () => {
		await como(ESTRANHO, () => db.query("SELECT remover_inscricao_expirada($1)", [ENDERECO]));
		const r = await db.query("SELECT 1 FROM push_inscricao WHERE endpoint = $1", [ENDERECO]);
		assert.equal(r.rows.length, 1);
	});

	/** Outra pessoa entrou no mesmo navegador e ligou os avisos. */
	test("o navegador muda de dono sem duplicar", async () => {
		await como(DONO, () =>
			db.query("SELECT registrar_inscricao($1, 'chave2', 'segredo2', NULL)", [ENDERECO])
		);
		const r = await db.query<{ usuario_id: string; user_id: string }>(
			"SELECT usuario_id, user_id FROM push_inscricao WHERE endpoint = $1",
			[ENDERECO]
		);
		assert.deepEqual(r.rows, [{ usuario_id: DONO, user_id: DONO }]);
	});

	test("endereço morto sai, quando é do workspace", async () => {
		await como(MEMBRO, () => db.query("SELECT remover_inscricao_expirada($1)", [ENDERECO]));
		const r = await db.query("SELECT 1 FROM push_inscricao WHERE endpoint = $1", [ENDERECO]);
		assert.equal(r.rows.length, 0);
	});

	test("sem sessão não há o que registrar", async () => {
		await db.query("SELECT set_config('teste.uid', '', false)");
		await db.exec(`
			CREATE OR REPLACE FUNCTION auth.uid() RETURNS UUID LANGUAGE sql STABLE AS $fn$
			  SELECT NULLIF(current_setting('teste.uid', true), '')::uuid
			$fn$;
		`);
		try {
			await assert.rejects(() =>
				db.query("SELECT registrar_inscricao('https://x/1', 'a', 'b', NULL)")
			);
			const r = await db.query("SELECT * FROM pessoas_do_workspace()");
			assert.equal(r.rows.length, 0);
		} finally {
			await db.exec(`
				CREATE OR REPLACE FUNCTION auth.uid() RETURNS UUID LANGUAGE sql STABLE AS $fn$
				  SELECT COALESCE(NULLIF(current_setting('teste.uid', true), ''), '${DONO}')::uuid
				$fn$;
			`);
		}
	});
});

describe("o comentário guarda quem foi marcado", () => {
	test("comentário antigo nasce com a lista vazia", async () => {
		const p = await db.query<{ pedido_id: string }>(
			`INSERT INTO pedido (numero_pedido, canal, status, user_id)
			 VALUES ('PED-2026-9001', 'WHATSAPP', 'NOVO', $1) RETURNING pedido_id`,
			[DONO]
		);
		const c = await db.query<{ mencoes: string[] }>(
			`INSERT INTO pedido_comentario (pedido_id, texto_md, user_id)
			 VALUES ($1, 'sem marcação', $2) RETURNING mencoes`,
			[p.rows[0]!.pedido_id, DONO]
		);
		assert.deepEqual(c.rows[0]!.mencoes, []);
	});
});

describe("a 038 roda de novo", () => {
	test("sem erro e sem perder os avisos", async () => {
		const antes = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM notificacao");
		await db.exec(readFileSync(path.join(DIR, "038_avisos.sql"), "utf8"));
		const depois = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM notificacao");
		assert.equal(depois.rows[0]!.n, antes.rows[0]!.n);
	});
});
