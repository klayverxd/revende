/**
 * Testes de src/modules/preco/canais.ts — importando o fonte real.
 */
import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { FAIXAS_SHOPEE, precoConsignado, precoShopee } from "@/modules/preco/canais";

const quase = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`);

describe("precoShopee", () => {
	test("sem líquido não há preço", () => {
		assert.equal(precoShopee(0), null);
		assert.equal(precoShopee(-5), null);
		assert.equal(precoShopee(Number.NaN), null);
	});

	test("peça barata cai na primeira faixa: 20% + R$ 4", () => {
		const r = precoShopee(10)!;
		assert.equal(r.faixa, FAIXAS_SHOPEE[0]);
		quase(r.preco, 17.5);
	});

	test("descontada a taxa, sobra exatamente o líquido — em todas as faixas", () => {
		// A calculadora mostra um único "você ganha" para todos os canais;
		// isto é o que garante que o número é verdadeiro.
		for (let liquido = 0.5; liquido <= 800; liquido += 0.37) {
			const r = precoShopee(liquido)!;
			quase(r.preco * (1 - r.faixa.pct) - r.faixa.fixo, liquido);
		}
	});

	test("o preço calculado cai dentro da faixa usada", () => {
		for (let liquido = 0.5; liquido <= 800; liquido += 0.37) {
			const { preco, faixa } = precoShopee(liquido)!;
			assert.ok(preco >= faixa.min, `${preco} abaixo de ${faixa.rotulo}`);
			assert.ok(preco <= faixa.max + 0.005, `${preco} acima de ${faixa.rotulo}`);
		}
	});
});

describe("precoConsignado", () => {
	test("30% de comissão: cobra mais para sobrar o mesmo líquido", () => {
		const r = precoConsignado(7, 0.3)!;
		quase(r.preco, 10);
		quase(r.comissao, 3);
		quase(r.preco - r.comissao, 7);
	});

	test("sem comissão, o preço é o líquido", () => {
		quase(precoConsignado(5, 0)!.preco, 5);
	});

	test("entradas sem sentido não têm preço", () => {
		assert.equal(precoConsignado(0, 0.3), null);
		assert.equal(precoConsignado(5, 1), null);
		assert.equal(precoConsignado(5, -0.1), null);
	});
});
