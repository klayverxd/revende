import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { enderecoDoAviso } from "@/modules/vitrine/aviso-site";

describe("o endereço do aviso para o site", () => {
	test("junta o caminho ao endereço da loja, com ou sem barra e caminho", () => {
		assert.equal(enderecoDoAviso("https://loja.exemplo.com"), "https://loja.exemplo.com/api/revalidar");
		assert.equal(enderecoDoAviso("https://loja.exemplo.com/"), "https://loja.exemplo.com/api/revalidar");
		assert.equal(enderecoDoAviso(" https://loja.exemplo.com/produtos "), "https://loja.exemplo.com/api/revalidar");
	});

	test("http só no próprio computador", () => {
		assert.equal(enderecoDoAviso("http://localhost:3001"), "http://localhost:3001/api/revalidar");
		assert.equal(enderecoDoAviso("http://loja.exemplo.com"), null);
	});

	test("sem endereço, ou endereço que não é endereço, não avisa", () => {
		assert.equal(enderecoDoAviso(undefined), null);
		assert.equal(enderecoDoAviso(""), null);
		assert.equal(enderecoDoAviso("loja.exemplo.com"), null);
		assert.equal(enderecoDoAviso("ftp://loja.exemplo.com"), null);
	});
});
