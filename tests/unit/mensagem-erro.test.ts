/**
 * Testes de src/lib/mensagem-erro.ts — importando o fonte real.
 */
import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { ehMensagemMascarada, mensagemDeErro } from "@/lib/mensagem-erro";

// O texto exato que o Next 15 manda no lugar da mensagem, em produção.
const MASCARADA =
	"An error occurred in the Server Components render. The specific message is omitted in production builds to avoid leaking sensitive details. A digest property is included on this error instance which may provide additional details about the nature of the error.";

describe("mensagemDeErro", () => {
	test("a mensagem mascarada do Next vira o texto da tela", () => {
		const erro = Object.assign(new Error(MASCARADA), { digest: "123" });
		assert.equal(mensagemDeErro(erro, "Não foi possível salvar o item"), "Não foi possível salvar o item");
	});

	test("uma mensagem de verdade passa como veio", () => {
		const erro = new Error("Escolha um produto do catálogo ou descreva o item");
		assert.equal(
			mensagemDeErro(erro, "Não foi possível salvar"),
			"Escolha um produto do catálogo ou descreva o item"
		);
	});

	test("o que não é Error, ou vem vazio, cai no texto da tela", () => {
		assert.equal(mensagemDeErro("falhou", "Padrão"), "Padrão");
		assert.equal(mensagemDeErro(undefined, "Padrão"), "Padrão");
		assert.equal(mensagemDeErro(new Error("   "), "Padrão"), "Padrão");
	});
});

describe("ehMensagemMascarada", () => {
	test("reconhece a frase do Next, inteira ou só o miolo", () => {
		assert.equal(ehMensagemMascarada(MASCARADA), true);
		assert.equal(ehMensagemMascarada("… is omitted in production builds …"), true);
		assert.equal(ehMensagemMascarada("Não foi possível salvar"), false);
	});
});
