import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
	VELOCIDADE_MAX,
	ZONA_BORDA,
	velocidadeDaBorda,
	virouArrasto,
} from "@/modules/pedido/rolagem";

/** Um trilho de 1200px começando em 0 — a esteira num desktop comum. */
const ESQ = 0;
const LARG = 1200;

describe("rolagem automática na borda", () => {
	test("no meio do trilho não rola", () => {
		assert.equal(velocidadeDaBorda(600, ESQ, LARG), 0);
	});

	test("fora da zona não rola — nem por um pixel", () => {
		assert.equal(velocidadeDaBorda(ZONA_BORDA, ESQ, LARG), 0);
		assert.equal(velocidadeDaBorda(LARG - ZONA_BORDA, ESQ, LARG), 0);
	});

	test("na borda esquerda rola para a esquerda, na máxima", () => {
		assert.equal(velocidadeDaBorda(0, ESQ, LARG), -VELOCIDADE_MAX);
	});

	test("na borda direita rola para a direita, na máxima", () => {
		assert.equal(velocidadeDaBorda(LARG, ESQ, LARG), VELOCIDADE_MAX);
	});

	test("passou da borda continua na máxima", () => {
		assert.equal(velocidadeDaBorda(-200, ESQ, LARG), -VELOCIDADE_MAX);
		assert.equal(velocidadeDaBorda(LARG + 200, ESQ, LARG), VELOCIDADE_MAX);
	});

	/**
	 * A razão da rampa quadrática: com rampa linear, entrar na zona já
	 * empurrava o quadro visivelmente, e mirar numa coluna perto da borda
	 * fazia tudo escorregar debaixo do cursor.
	 */
	test("a metade de fora da zona quase não anda", () => {
		// Metade da zona = proporção 0,5 → 0,25 da velocidade, não 0,5.
		const meio = velocidadeDaBorda(ZONA_BORDA / 2, ESQ, LARG);
		assert.equal(meio, -VELOCIDADE_MAX * 0.25);
		assert.ok(Math.abs(meio) < VELOCIDADE_MAX / 2);
	});

	test("acelera na direção da borda", () => {
		const longe = Math.abs(velocidadeDaBorda(80, ESQ, LARG));
		const perto = Math.abs(velocidadeDaBorda(20, ESQ, LARG));
		assert.ok(perto > longe, "mais perto da borda tem de ser mais rápido");
	});

	test("o trilho pode não começar no zero", () => {
		// Barra lateral de 240px: a borda esquerda do trilho é 240.
		assert.equal(velocidadeDaBorda(240, 240, LARG), -VELOCIDADE_MAX);
		assert.equal(velocidadeDaBorda(240 + 600, 240, LARG), 0);
	});

	/**
	 * Trilho mais estreito que duas zonas: elas se sobrepõem, e as duas
	 * puxadas se somam. No meio exato se cancelam — senão o quadro andaria
	 * sozinho com o cursor parado no centro, que é o pior defeito daqui.
	 */
	test("trilho estreito: as duas bordas se cancelam no meio", () => {
		const largura = 100;
		assert.ok(velocidadeDaBorda(10, 0, largura) < 0, "perto da esquerda vai para a esquerda");
		assert.ok(velocidadeDaBorda(90, 0, largura) > 0, "perto da direita vai para a direita");
		assert.equal(velocidadeDaBorda(50, 0, largura), 0, "no meio exato, parado");
	});

	test("trilho sem largura não rola", () => {
		assert.equal(velocidadeDaBorda(10, 0, 0), 0);
	});
});

describe("folga entre clicar e arrastar", () => {
	test("tremida de mão continua sendo clique", () => {
		assert.equal(virouArrasto(0), false);
		assert.equal(virouArrasto(3), false);
		assert.equal(virouArrasto(-4), false);
	});

	test("movimento de verdade vira arrasto, para os dois lados", () => {
		assert.equal(virouArrasto(5), true);
		assert.equal(virouArrasto(-5), true);
	});
});
