/**
 * Prova que o histórico do card se escreve sozinho.
 *
 * A migration 035 aposta tudo em gatilho: nenhuma Server Action chama
 * "registrar atividade", e o gatilho engole qualquer erro para nunca derrubar
 * o salvamento do card. As duas decisões juntas têm um preço — se o gatilho
 * parar de funcionar, NADA avisa: o card continua salvando e o histórico
 * simplesmente fica vazio.
 *
 * Este teste é o aviso. Aplica todas as migrations num PostgreSQL de verdade
 * (PGlite, WASM, sem Docker nem rede), escreve no banco o mesmo que o código
 * escreve, e confere o que apareceu em `pedido_atividade`.
 */
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { uuid_ossp } from "@electric-sql/pglite/contrib/uuid_ossp";

import { frasearAtividade, type Atividade } from "@/modules/pedido/atividade";

const MIGRATIONS_DIR = path.join(process.cwd(), "supabase", "migrations");
const PRELUDIO = readFileSync(
	path.join(process.cwd(), "scripts", "preludio.sql"),
	"utf8"
);

/** O usuário fixo do prelúdio — é o que `auth.uid()` devolve ali. */
const UID = "00000000-0000-4000-8000-000000000001";

let db: PGlite;

before(async () => {
	db = await PGlite.create({ extensions: { uuid_ossp } });
	await db.exec(PRELUDIO);

	for (const arquivo of readdirSync(MIGRATIONS_DIR)
		.filter(f => f.endsWith(".sql"))
		.sort()) {
		await db.exec(readFileSync(path.join(MIGRATIONS_DIR, arquivo), "utf8"));
	}
});

after(async () => {
	await db?.close();
});

async function novoPedido(numero: string): Promise<string> {
	const r = await db.query<{ pedido_id: string }>(
		`INSERT INTO pedido (numero_pedido, canal, status)
		 VALUES ($1, 'WHATSAPP', 'NOVO') RETURNING pedido_id`,
		[numero]
	);
	return r.rows[0]!.pedido_id;
}

async function historico(pedidoId: string): Promise<Atividade[]> {
	const r = await db.query<Record<string, unknown>>(
		`SELECT atividade_id, acao, campo, de, para, alvo, criado_por, created_at
		   FROM pedido_atividade WHERE pedido_id = $1
		  ORDER BY created_at, atividade_id`,
		[pedidoId]
	);
	return r.rows.map(a => ({
		atividade_id: String(a.atividade_id),
		acao: String(a.acao),
		campo: (a.campo as string | null) ?? null,
		de: (a.de as string | null) ?? null,
		para: (a.para as string | null) ?? null,
		alvo: (a.alvo as string | null) ?? null,
		autor: (a.criado_por as string | null) ?? null,
		created_at: String(a.created_at),
	}));
}

describe("o gatilho registra o que importa", () => {
	test("criar o card já é a primeira linha, com autor", async () => {
		const id = await novoPedido("PED-2026-8001");
		const h = await historico(id);
		assert.equal(h.length, 1);
		assert.equal(h[0]!.acao, "CRIOU");
		assert.equal(h[0]!.autor, UID);
	});

	test("um UPDATE com várias mudanças vira várias linhas", async () => {
		const id = await novoPedido("PED-2026-8002");
		await db.query(
			`UPDATE pedido
			    SET status = 'IMPRIMINDO', prioridade = 'URGENTE', data_prazo = '2026-12-09'
			  WHERE pedido_id = $1`,
			[id]
		);

		const h = (await historico(id)).filter(a => a.acao === "MUDOU");
		const campos = h.map(a => a.campo).sort();
		assert.deepEqual(campos, ["data_prazo", "prioridade", "status"]);

		const status = h.find(a => a.campo === "status")!;
		assert.equal(status.de, "NOVO");
		assert.equal(status.para, "IMPRIMINDO");
		assert.equal(frasearAtividade(status), "moveu para Imprimindo");

		// DATE vira texto puro: é o que o fmtData do sistema espera.
		const prazo = h.find(a => a.campo === "data_prazo")!;
		assert.equal(prazo.para, "2026-12-09");
		assert.equal(frasearAtividade(prazo), "marcou a entrega para 09/12/2026");
	});

	test("arrastar o card na esteira NÃO escreve a ordem no histórico", async () => {
		const id = await novoPedido("PED-2026-8003");
		const antes = (await historico(id)).length;

		// É o que `ordenarColunaPorPrazo` faz com a coluna inteira: doze cards,
		// doze UPDATEs, e nenhum deles é assunto de ninguém.
		await db.query(`UPDATE pedido SET ordem_esteira = 3 WHERE pedido_id = $1`, [id]);
		await db.query(`UPDATE pedido SET updated_at = NOW() WHERE pedido_id = $1`, [id]);

		assert.equal((await historico(id)).length, antes);
	});

	test("gravar o mesmo valor de novo não gera linha", async () => {
		const id = await novoPedido("PED-2026-8004");
		const antes = (await historico(id)).length;
		await db.query(`UPDATE pedido SET status = 'NOVO' WHERE pedido_id = $1`, [id]);
		assert.equal((await historico(id)).length, antes);
	});

	test("a descrição é registrada SEM o texto", async () => {
		const id = await novoPedido("PED-2026-8005");
		await db.query(
			`UPDATE pedido SET descricao_md = 'segredo do cliente' WHERE pedido_id = $1`,
			[id]
		);
		const d = (await historico(id)).find(a => a.campo === "descricao_md")!;
		assert.ok(d);
		assert.equal(d.de, null);
		assert.equal(d.para, null);
	});

	test("arquivar e restaurar são ações próprias", async () => {
		const id = await novoPedido("PED-2026-8006");
		await db.query(`UPDATE pedido SET deleted_at = NOW() WHERE pedido_id = $1`, [id]);
		await db.query(`UPDATE pedido SET deleted_at = NULL WHERE pedido_id = $1`, [id]);
		const acoes = (await historico(id)).map(a => a.acao);
		assert.deepEqual(acoes, ["CRIOU", "ARQUIVOU", "RESTAUROU"]);
	});

	test("item entra e sai com nome e quantidade", async () => {
		const id = await novoPedido("PED-2026-8007");
		const item = await db.query<{ item_id: string }>(
			`INSERT INTO pedido_item (pedido_id, tipo, descricao_custom, quantidade, preco_venda_unit)
			 VALUES ($1, 'CORINGA', 'Chaveiro bola de esporte', 20, 5.00)
			 RETURNING item_id`,
			[id]
		);

		await db.query(`DELETE FROM pedido_item WHERE item_id = $1`, [
			item.rows[0]!.item_id,
		]);

		const h = (await historico(id)).filter(a => a.campo === "item");
		assert.deepEqual(
			h.map(a => frasearAtividade(a)),
			[
				"adicionou o item Chaveiro bola de esporte (20)",
				"removeu o item Chaveiro bola de esporte (20)",
			]
		);
	});

	test("anexo: entra pelo INSERT, sai pelo soft delete", async () => {
		const id = await novoPedido("PED-2026-8008");
		const anexo = await db.query<{ anexo_id: string }>(
			`INSERT INTO pedido_anexo (pedido_id, url, nome, caminho)
			 VALUES ($1, 'x', 'referencia.jpg', 'p/referencia.jpg') RETURNING anexo_id`,
			[id]
		);
		await db.query(`UPDATE pedido_anexo SET deleted_at = NOW() WHERE anexo_id = $1`, [
			anexo.rows[0]!.anexo_id,
		]);

		const h = (await historico(id)).filter(a => a.campo === "anexo");
		assert.deepEqual(
			h.map(a => frasearAtividade(a)),
			["anexou referencia.jpg", "removeu o anexo referencia.jpg"]
		);
	});
});

describe("o histórico não se reescreve", () => {
	/**
	 * A tabela tem política de SELECT e de INSERT, e nenhuma de UPDATE ou
	 * DELETE: na API, o que não tem política não passa. Aqui o teste roda como
	 * dono do banco (RLS não se aplica ao dono), então o que dá para conferir
	 * é que as políticas são essas — que é justamente o que seria fácil
	 * alguém "consertar" depois copiando o padrão das outras tabelas.
	 */
	test("só existem políticas de SELECT e de INSERT", async () => {
		const r = await db.query<{ cmd: string }>(
			`SELECT cmd FROM pg_policies
			  WHERE schemaname = 'public' AND tablename = 'pedido_atividade'
			  ORDER BY cmd`
		);
		assert.deepEqual(
			r.rows.map(p => p.cmd),
			["INSERT", "SELECT"]
		);
	});

	test("a tabela não tem updated_at nem deleted_at", async () => {
		const r = await db.query<{ column_name: string }>(
			`SELECT column_name FROM information_schema.columns
			  WHERE table_schema = 'public' AND table_name = 'pedido_atividade'`
		);
		const colunas = r.rows.map(c => c.column_name);
		assert.ok(!colunas.includes("updated_at"));
		assert.ok(!colunas.includes("deleted_at"));
	});
});

describe("o histórico nunca derruba o card", () => {
	test("com a tabela fora do ar, o UPDATE do card passa igual", async () => {
		const id = await novoPedido("PED-2026-8009");

		// Simula o pior caso que o EXCEPTION existe para cobrir: a tabela
		// sumiu (migration pela metade, permissão errada, RLS recusando).
		await db.exec(`ALTER TABLE pedido_atividade RENAME TO pedido_atividade_guardada`);
		try {
			await db.query(`UPDATE pedido SET status = 'PRONTO' WHERE pedido_id = $1`, [id]);
		} finally {
			await db.exec(`ALTER TABLE pedido_atividade_guardada RENAME TO pedido_atividade`);
		}

		const r = await db.query<{ status: string }>(
			`SELECT status FROM pedido WHERE pedido_id = $1`,
			[id]
		);
		assert.equal(r.rows[0]!.status, "PRONTO", "o card tem de salvar mesmo assim");

		// E o que se perdeu foi só a linha do histórico.
		const h = (await historico(id)).filter(a => a.campo === "status");
		assert.equal(h.length, 0);
	});
});
