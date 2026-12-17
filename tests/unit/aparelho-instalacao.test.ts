import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { comoInstalar, PASSOS_INSTALACAO } from "@/modules/aparelho/instalacao";

const base = { instalado: false, ehIOS: false, temPedido: false };

describe("como instalar o app", () => {
	test("já aberto como app, não oferece nada", () => {
		assert.equal(comoInstalar({ ...base, instalado: true, temPedido: true }), "instalado");
		assert.equal(comoInstalar({ ...base, instalado: true, ehIOS: true }), "instalado");
	});

	test("com o pedido do navegador, um toque resolve", () => {
		assert.equal(comoInstalar({ ...base, temPedido: true }), "botao");
	});

	test("no iPhone é sempre o passo a passo — o Safari não tem botão", () => {
		assert.equal(comoInstalar({ ...base, ehIOS: true }), "iphone");
		assert.equal(comoInstalar({ ...base, ehIOS: true, temPedido: true }), "iphone");
	});

	test("sem pedido, ensina pelo menu do navegador", () => {
		assert.equal(comoInstalar(base), "menu-do-navegador");
	});

	test("o passo a passo do iPhone fala do Compartilhar e da Tela de Início", () => {
		const texto = PASSOS_INSTALACAO.iphone.join(" ");
		assert.match(texto, /Compartilhar/);
		assert.match(texto, /Tela de Início/);
		assert.match(texto, /Safari/);
	});
});
