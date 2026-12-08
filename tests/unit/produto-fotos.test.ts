import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
	FOTOS_POR_PRODUTO,
	LADO_MAXIMO,
	caminhoDoProduto,
	caminhoNoBucket,
	caminhoNovo,
	medidasReduzidas,
	mesmaColecao,
	mover,
	paraCapa,
	quantasCabem,
} from "@/modules/produto/fotos";

const MODELO = "3f2a9c1e-0000-4000-8000-000000000001";
const BASE = "https://abc.supabase.co/storage/v1/object/public/produto-fotos";

describe("medidasReduzidas", () => {
	test("foto da câmera desce para o lado máximo, na proporção", () => {
		assert.deepEqual(medidasReduzidas(4000, 3000), { largura: LADO_MAXIMO, altura: 900 });
		assert.deepEqual(medidasReduzidas(3000, 4000), { largura: 900, altura: LADO_MAXIMO });
	});

	test("foto pequena não é ampliada", () => {
		assert.deepEqual(medidasReduzidas(800, 600), { largura: 800, altura: 600 });
		assert.deepEqual(medidasReduzidas(LADO_MAXIMO, 10), { largura: LADO_MAXIMO, altura: 10 });
	});

	test("panorâmica extrema não vira zero pixel", () => {
		assert.deepEqual(medidasReduzidas(100000, 10), { largura: LADO_MAXIMO, altura: 1 });
	});
});

describe("quantasCabem", () => {
	test("corta no teto do produto", () => {
		assert.equal(quantasCabem(0, 3), 3);
		assert.equal(quantasCabem(6, 5), FOTOS_POR_PRODUTO - 6);
		assert.equal(quantasCabem(FOTOS_POR_PRODUTO, 1), 0);
	});

	test("nunca dá número negativo", () => {
		assert.equal(quantasCabem(FOTOS_POR_PRODUTO + 2, 1), 0);
	});
});

describe("ordem", () => {
	const ids = ["a", "b", "c"];

	test("mover troca com a vizinha", () => {
		assert.deepEqual(mover(ids, "b", -1), ["b", "a", "c"]);
		assert.deepEqual(mover(ids, "b", 1), ["a", "c", "b"]);
	});

	test("mover na ponta não faz nada", () => {
		assert.deepEqual(mover(ids, "a", -1), ids);
		assert.deepEqual(mover(ids, "c", 1), ids);
		assert.deepEqual(mover(ids, "x", 1), ids);
	});

	test("paraCapa leva ao começo e mantém a ordem das outras", () => {
		assert.deepEqual(paraCapa(ids, "c"), ["c", "a", "b"]);
		assert.deepEqual(paraCapa(ids, "a"), ids);
	});

	test("não mexe na lista recebida", () => {
		const original = [...ids];
		mover(ids, "a", 1);
		paraCapa(ids, "c");
		assert.deepEqual(ids, original);
	});
});

describe("mesmaColecao", () => {
	test("só reordenar passa", () => {
		assert.equal(mesmaColecao(["a", "b", "c"], ["c", "a", "b"]), true);
	});

	test("sumir, sobrar, repetir ou trazer foto de fora não passa", () => {
		assert.equal(mesmaColecao(["a", "b", "c"], ["a", "b"]), false);
		assert.equal(mesmaColecao(["a", "b"], ["a", "b", "c"]), false);
		assert.equal(mesmaColecao(["a", "b", "c"], ["a", "a", "b"]), false);
		assert.equal(mesmaColecao(["a", "b", "c"], ["a", "b", "z"]), false);
	});
});

describe("caminhos", () => {
	test("tira o caminho da URL pública, sem o ?t= do cache", () => {
		assert.equal(caminhoNoBucket(`${BASE}/${MODELO}/foto.jpg?t=123`), `${MODELO}/foto.jpg`);
	});

	test("decodifica nome com espaço", () => {
		assert.equal(caminhoNoBucket(`${BASE}/${MODELO}/minha%20foto.webp`), `${MODELO}/minha foto.webp`);
	});

	test("URL de fora do bucket, ou que nem é URL, dá null", () => {
		assert.equal(caminhoNoBucket("https://exemplo.com/foto.jpg"), null);
		assert.equal(caminhoNoBucket("https://abc.supabase.co/storage/v1/object/public/consignado/x.jpg"), null);
		assert.equal(caminhoNoBucket("não é url"), null);
		assert.equal(caminhoNoBucket(`${BASE}/`), null);
	});

	test("o arquivo precisa estar direto na pasta do produto", () => {
		assert.equal(caminhoDoProduto(`${MODELO}/abc.webp`, MODELO), true);
		assert.equal(caminhoDoProduto(`outro/abc.webp`, MODELO), false);
		assert.equal(caminhoDoProduto(`${MODELO}/sub/abc.webp`, MODELO), false);
		assert.equal(caminhoDoProduto(`${MODELO}/..`, MODELO), false);
		assert.equal(caminhoDoProduto(`${MODELO}/`, MODELO), false);
		assert.equal(caminhoDoProduto(`abc.webp`, MODELO), false);
	});

	test("o caminho novo passa na própria regra", () => {
		assert.equal(caminhoDoProduto(caminhoNovo(MODELO, "x1"), MODELO), true);
	});

	test("a extensão segue o formato que o navegador gerou", () => {
		assert.equal(caminhoNovo(MODELO, "x1"), `${MODELO}/x1.webp`);
		assert.equal(caminhoNovo(MODELO, "x1", "image/jpeg"), `${MODELO}/x1.jpg`);
		assert.equal(caminhoNovo(MODELO, "x1", "image/png"), `${MODELO}/x1.png`);
	});
});
