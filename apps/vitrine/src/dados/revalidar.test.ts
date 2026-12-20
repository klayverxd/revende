import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { lerSenha, respostaAoAviso, senhaConfere } from "./revalidar";

const SEGREDO = "a".repeat(20) + "b".repeat(20);

describe("o aviso do sistema", () => {
	test("com a senha certa, atualiza", () => {
		assert.equal(respostaAoAviso(`Bearer ${SEGREDO}`, SEGREDO), 200);
	});

	test("senha errada, faltando ou em outro formato é recusada", () => {
		assert.equal(respostaAoAviso(`Bearer ${SEGREDO}x`, SEGREDO), 401);
		assert.equal(respostaAoAviso(null, SEGREDO), 401);
		assert.equal(respostaAoAviso("", SEGREDO), 401);
		assert.equal(respostaAoAviso(SEGREDO, SEGREDO), 401);
		assert.equal(respostaAoAviso("Basic " + SEGREDO, SEGREDO), 401);
	});

	/** Sem a variável na Vercel, a rota não existe — nem com cabeçalho vazio. */
	test("sem segredo, ou com segredo curto, a rota fica desligada", () => {
		assert.equal(respostaAoAviso(`Bearer ${SEGREDO}`, undefined), 404);
		assert.equal(respostaAoAviso("Bearer ", ""), 404);
		assert.equal(respostaAoAviso("Bearer curto", "curto"), 404);
	});

	test("lê só o Bearer", () => {
		assert.equal(lerSenha("Bearer abc"), "abc");
		assert.equal(lerSenha("Bearer  abc"), "abc");
		assert.equal(lerSenha("Bearer abc def"), "");
		assert.equal(lerSenha(null), "");
	});

	test("compara senhas de tamanhos diferentes sem quebrar", () => {
		assert.equal(senhaConfere("x", SEGREDO), false);
		assert.equal(senhaConfere(SEGREDO, SEGREDO), true);
	});
});
