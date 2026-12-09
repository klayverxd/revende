import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
	cardCorresponde,
	normalizarBusca,
	palavrasDaBusca,
	sufixoDaBusca,
	type CardBuscavel,
} from "@/modules/pedido/busca";

const CARD: CardBuscavel = {
	numero_pedido: "PED-0042",
	titulo: "Lembrancinhas de batizado",
	cliente_nome: "Maria João",
	produtos: ["Chaveiro de nome", "Topo de bolo"],
	etiquetas: [{ nome: "Urgente" }],
};

describe("busca de cards da esteira", () => {
	test("termo vazio ou só espaço mostra tudo", () => {
		assert.equal(cardCorresponde(CARD, ""), true);
		assert.equal(cardCorresponde(CARD, "   "), true);
	});

	test("acha pelo número, inteiro ou em parte", () => {
		assert.equal(cardCorresponde(CARD, "PED-0042"), true);
		assert.equal(cardCorresponde(CARD, "42"), true);
	});

	test("acha pelo título, pelo cliente, pelo produto e pela etiqueta", () => {
		assert.equal(cardCorresponde(CARD, "batizado"), true);
		assert.equal(cardCorresponde(CARD, "maria"), true);
		assert.equal(cardCorresponde(CARD, "topo de bolo"), true);
		assert.equal(cardCorresponde(CARD, "urgente"), true);
	});

	test("acento e maiúscula não contam, nos dois lados", () => {
		assert.equal(cardCorresponde(CARD, "joao"), true);
		assert.equal(cardCorresponde(CARD, "JOÃO"), true);
		assert.equal(cardCorresponde({ ...CARD, cliente_nome: "Joao" }, "joão"), true);
	});

	/** O caso que justifica o E entre palavras: com OU, "maria" sozinha traria todos os cards dela. */
	test("cada palavra precisa aparecer, mas pode ser em campos diferentes", () => {
		assert.equal(cardCorresponde(CARD, "maria chaveiro"), true);
		assert.equal(cardCorresponde(CARD, "maria luminaria"), false);
	});

	test("o que não está no card não acha", () => {
		assert.equal(cardCorresponde(CARD, "letreiro"), false);
	});

	test("campos vazios não quebram a busca", () => {
		const vazio: CardBuscavel = {
			numero_pedido: "PED-0001",
			titulo: null,
			cliente_nome: null,
			produtos: [],
			etiquetas: [],
		};
		assert.equal(cardCorresponde(vazio, "maria"), false);
		assert.equal(cardCorresponde(vazio, "0001"), true);
	});

	test("o ?q= da volta leva o termo codificado, e nada quando vazio", () => {
		assert.equal(sufixoDaBusca(""), "");
		assert.equal(sufixoDaBusca("   "), "");
		assert.equal(sufixoDaBusca(" Maria João "), "?q=Maria%20Jo%C3%A3o");
		assert.equal(sufixoDaBusca("a&b"), "?q=a%26b");
	});

	test("normaliza espaços repetidos e separa as palavras", () => {
		assert.equal(normalizarBusca("  Topo   de  Bolo "), "topo de bolo");
		assert.deepEqual(palavrasDaBusca("  Maria   Chaveiro "), ["maria", "chaveiro"]);
		assert.deepEqual(palavrasDaBusca(""), []);
	});
});
