import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
	FILTRO_VAZIO,
	SEM_CATEGORIA,
	filtrosAtivos,
	passaNoFiltro,
	temPreco,
	type FiltroProdutosSite,
	type ProdutoFiltravel,
} from "@/modules/vitrine/filtro-produtos";

const CONFEITARIA = "11111111-1111-1111-1111-111111111111";
const DECORACAO = "22222222-2222-2222-2222-222222222222";
const BATIZADO = "33333333-3333-3333-3333-333333333333";

function produto(ajustes: Partial<ProdutoFiltravel> = {}): ProdutoFiltravel {
	return {
		nome: "Carimbos para doces — bebê",
		codigo: "P0042",
		vitrine_visivel: true,
		categoria_id: CONFEITARIA,
		tags: [BATIZADO],
		disponibilidade: "SOB_ENCOMENDA",
		preco: null,
		precoPromo: null,
		destaque: false,
		...ajustes,
	};
}

function filtro(ajustes: Partial<FiltroProdutosSite>): FiltroProdutosSite {
	return { ...FILTRO_VAZIO, ...ajustes };
}

describe("passaNoFiltro", () => {
	test("sem filtro nenhum, todo produto passa", () => {
		assert.equal(passaNoFiltro(produto(), FILTRO_VAZIO), true);
		assert.equal(passaNoFiltro(produto({ vitrine_visivel: false, categoria_id: null }), FILTRO_VAZIO), true);
	});

	test("no site e fora", () => {
		assert.equal(passaNoFiltro(produto(), filtro({ onde: "no-site" })), true);
		assert.equal(passaNoFiltro(produto(), filtro({ onde: "fora" })), false);
		assert.equal(passaNoFiltro(produto({ vitrine_visivel: false }), filtro({ onde: "fora" })), true);
	});

	test("categoria escolhida e produto sem categoria", () => {
		assert.equal(passaNoFiltro(produto(), filtro({ categoria: CONFEITARIA })), true);
		assert.equal(passaNoFiltro(produto(), filtro({ categoria: DECORACAO })), false);
		assert.equal(passaNoFiltro(produto(), filtro({ categoria: SEM_CATEGORIA })), false);
		assert.equal(passaNoFiltro(produto({ categoria_id: null }), filtro({ categoria: SEM_CATEGORIA })), true);
	});

	test("ocasião ou tema", () => {
		assert.equal(passaNoFiltro(produto(), filtro({ tag: BATIZADO })), true);
		assert.equal(passaNoFiltro(produto({ tags: [] }), filtro({ tag: BATIZADO })), false);
	});

	test("quando chega", () => {
		assert.equal(passaNoFiltro(produto(), filtro({ entrega: "SOB_ENCOMENDA" })), true);
		assert.equal(passaNoFiltro(produto(), filtro({ entrega: "PRONTA_ENTREGA" })), false);
	});

	test("com e sem preço: a promoção sozinha conta como preço", () => {
		assert.equal(passaNoFiltro(produto(), filtro({ preco: "sem" })), true);
		assert.equal(passaNoFiltro(produto(), filtro({ preco: "com" })), false);
		assert.equal(passaNoFiltro(produto({ preco: 25 }), filtro({ preco: "com" })), true);
		assert.equal(passaNoFiltro(produto({ precoPromo: 20 }), filtro({ preco: "sem" })), false);
	});

	test("só os destaques", () => {
		assert.equal(passaNoFiltro(produto(), filtro({ soDestaques: true })), false);
		assert.equal(passaNoFiltro(produto({ destaque: true }), filtro({ soDestaques: true })), true);
	});

	test("busca sem acento, por palavras soltas, no nome e no código", () => {
		assert.equal(passaNoFiltro(produto(), filtro({ busca: "bebe" })), true);
		assert.equal(passaNoFiltro(produto(), filtro({ busca: "CARIMBO bebê" })), true);
		assert.equal(passaNoFiltro(produto(), filtro({ busca: "carimbo natal" })), false);
		assert.equal(passaNoFiltro(produto(), filtro({ busca: "p0042" })), true);
		assert.equal(passaNoFiltro(produto({ codigo: null }), filtro({ busca: "p0042" })), false);
	});

	test("filtros diferentes se somam (E)", () => {
		const f = filtro({ categoria: CONFEITARIA, preco: "sem", soDestaques: true });
		assert.equal(passaNoFiltro(produto({ destaque: true }), f), true);
		assert.equal(passaNoFiltro(produto({ destaque: true, preco: 10 }), f), false);
		assert.equal(passaNoFiltro(produto({ destaque: true, categoria_id: DECORACAO }), f), false);
	});
});

describe("temPreco", () => {
	test("varejo ou promoção", () => {
		assert.equal(temPreco({ preco: null, precoPromo: null }), false);
		assert.equal(temPreco({ preco: 0, precoPromo: null }), true);
		assert.equal(temPreco({ preco: null, precoPromo: 5 }), true);
	});
});

describe("filtrosAtivos", () => {
	test("não conta 'onde está' nem a busca, que têm controle à vista", () => {
		assert.equal(filtrosAtivos(FILTRO_VAZIO), 0);
		assert.equal(filtrosAtivos(filtro({ onde: "fora", busca: "x" })), 0);
		assert.equal(
			filtrosAtivos(filtro({ categoria: SEM_CATEGORIA, tag: BATIZADO, entrega: "EM_PRODUCAO", preco: "com", soDestaques: true })),
			5,
		);
	});
});
