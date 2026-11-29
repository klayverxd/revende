/**
 * Testes de src/lib/queries/erro.ts.
 *
 * Motivo: a esteira rodou contra um banco sem a migration 023 e respondeu
 * 200 com o quadro vazio — o erro do Supabase era descartado e "a query
 * falhou" virava "não há pedidos".
 */
import { test, describe } from "node:test";
import assert from "node:assert/strict";

import {
	carregarOuPedirMigration,
	ehMigrationFaltando,
	exigirSemErro,
	MigrationFaltando,
} from "@/lib/queries/erro";

describe("exigirSemErro", () => {
	test("sem erro, não faz nada", () => {
		exigirSemErro(null, "contexto");
		exigirSemErro(undefined, "contexto");
	});

	test("com erro, lança com o contexto na frente", () => {
		assert.throws(
			() => exigirSemErro({ message: "falhou", code: "XX000" }, "Carregando a esteira"),
			/^Error: Carregando a esteira: falhou$/
		);
	});

	/**
	 * "O banco não tem isto" tem classe própria desde que a tela da vitrine
	 * mostrou só "Código do erro: 2832852756" para o usuário: o `error.tsx`
	 * esconde a mensagem de propósito, e a informação que resolvia em dois
	 * minutos não chegava. Agora a tela pode tratar este caso sozinha.
	 */
	test("coluna inexistente vira MigrationFaltando, com o detalhe preservado", () => {
		// O erro exato que aconteceu: PostgREST sem a coluna da 023.
		assert.throws(
			() =>
				exigirSemErro(
					{
						message: "Could not find the 'ordem_esteira' column of 'pedido' in the schema cache",
						code: "PGRST204",
					},
					"Não foi possível carregar a esteira"
				),
			(err: unknown) =>
				ehMigrationFaltando(err) &&
				err.detalhe.includes("ordem_esteira") &&
				err.contexto === "Não foi possível carregar a esteira"
		);
	});

	test("tabela inexistente também vira MigrationFaltando", () => {
		for (const code of ["42P01", "42703", "PGRST205"]) {
			assert.throws(
				() => exigirSemErro({ message: "x", code }, "c"),
				(err: unknown) => ehMigrationFaltando(err),
				`código ${code} deveria virar MigrationFaltando`
			);
		}
	});

	test("erro que não é de schema continua sendo Error comum", () => {
		assert.throws(
			() => exigirSemErro({ message: "permission denied", code: "42501" }, "c"),
			(err: unknown) => err instanceof Error && !ehMigrationFaltando(err)
		);
	});
});

describe("carregarOuPedirMigration", () => {
	test("sucesso devolve os dados", async () => {
		const r = await carregarOuPedirMigration(async () => 42);
		assert.equal(r.pronto, true);
		assert.equal(r.pronto && r.dados, 42);
	});

	test("migration faltando vira um estado que a tela sabe desenhar", async () => {
		const r = await carregarOuPedirMigration(async () => {
			throw new MigrationFaltando("Carregando os rolos", "relation does not exist");
		});
		assert.equal(r.pronto, false);
		assert.equal(r.pronto === false && r.detalhe, "relation does not exist");
	});

	/** Qualquer outra falha continua subindo: ela não é resolvível pelo usuário. */
	test("erro comum continua estourando", async () => {
		await assert.rejects(
			() =>
				carregarOuPedirMigration(async () => {
					throw new Error("caiu a rede");
				}),
			/caiu a rede/
		);
	});
});
