import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { Produto } from "./loja";
import { capaDoNicho } from "./nichos";

function produto(id: string, extra: Partial<Produto> = {}): Produto {
	return {
		id,
		nome: id,
		categoria: "decoracao",
		ocasioes: [],
		temas: [],
		personalizavel: false,
		disponibilidade: "SOB_ENCOMENDA",
		preco: 10,
		precoDe: null,
		cores: [],
		descricao: "",
		prazo: "",
		medidas: "",
		destaque: false,
		atacado: false,
		forma: "cubo",
		...extra,
	};
}

const FOTO = { fotos: ["/produtos/x.webp"] };

describe("capa do nicho", () => {
	test("prefere o destaque com foto", () => {
		const lista = [produto("a", FOTO), produto("b", { destaque: true }), produto("c", { ...FOTO, destaque: true })];
		assert.equal(capaDoNicho(lista)?.id, "c");
	});

	test("sem destaque com foto, qualquer um com foto vence o destaque desenhado", () => {
		const lista = [produto("a", { destaque: true }), produto("b", FOTO)];
		assert.equal(capaDoNicho(lista)?.id, "b");
	});

	test("lista de fotos vazia conta como sem foto", () => {
		const lista = [produto("a", { fotos: [], destaque: true }), produto("b", FOTO)];
		assert.equal(capaDoNicho(lista)?.id, "b");
	});

	test("sem foto nenhuma, o destaque", () => {
		const lista = [produto("a"), produto("b", { destaque: true })];
		assert.equal(capaDoNicho(lista)?.id, "b");
	});

	test("sem foto e sem destaque, o primeiro", () => {
		assert.equal(capaDoNicho([produto("a"), produto("b")])?.id, "a");
	});

	test("a capa fixada vence a regra", () => {
		const lista = [produto("a", { ...FOTO, destaque: true }), produto("b", FOTO)];
		assert.equal(capaDoNicho(lista, "b")?.id, "b");
	});

	test("capa fixada que saiu do nicho é ignorada, e a regra volta", () => {
		const lista = [produto("a"), produto("b", { ...FOTO, destaque: true })];
		assert.equal(capaDoNicho(lista, "sumiu")?.id, "b");
	});

	test("nicho vazio não tem capa", () => {
		assert.equal(capaDoNicho([]), undefined);
	});
});

/*
 * O catálogo de verdade. Lido do disco, e não importado, porque o `node
 * --test` não carrega JSON sem atributo de importação e o Next não precisa
 * dele.
 */
const dados = JSON.parse(readFileSync(new URL("./produtos.json", import.meta.url), "utf8")) as {
	categorias: { id: string; capa?: string }[];
	produtos: Produto[];
};

describe("os nichos do catálogo", () => {
	test("todo produto está num nicho que existe", () => {
		const ids = new Set(dados.categorias.map(c => c.id));
		const soltos = dados.produtos.filter(p => !ids.has(p.categoria)).map(p => p.id);
		assert.deepEqual(soltos, []);
	});

	test("toda capa fixada é um produto do próprio nicho", () => {
		const erradas = dados.categorias
			.filter(c => c.capa !== undefined)
			.filter(c => !dados.produtos.some(p => p.id === c.capa && p.categoria === c.id))
			.map(c => c.id);
		assert.deepEqual(erradas, []);
	});

	test("os ids dos nichos são slugs válidos para o banco", () => {
		for (const c of dados.categorias) assert.match(c.id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
	});
});
