import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { JANELAS, temaDaData, temaDaPagina, temaValido } from "./tema";

/**
 * A pele da época.
 *
 * A regra vive num lugar só porque o script inline do layout a serializa: se
 * ela se partir em dois, o site e o teste passam a discordar sobre que dia é
 * Natal.
 */

const em = (mes: number, dia: number) => new Date(2026, mes - 1, dia);

describe("o tema da data", () => {
	test("o ano todo é o azul da marca", () => {
		assert.equal(temaDaData(em(1, 15)), "neutro");
		assert.equal(temaDaData(em(5, 10)), "neutro");
		assert.equal(temaDaData(em(8, 31)), "neutro");
	});

	/**
	 * Começa em novembro de propósito: quem encomenda lembrancinha de fim de
	 * ano procura antes, e quem procura em dezembro já está atrasado para o
	 * prazo de produção.
	 */
	test("o Natal abre em novembro e fecha no dia 26", () => {
		assert.equal(temaDaData(em(10, 31)), "neutro");
		assert.equal(temaDaData(em(11, 1)), "natal");
		assert.equal(temaDaData(em(12, 25)), "natal");
		assert.equal(temaDaData(em(12, 26)), "natal");
		assert.equal(temaDaData(em(12, 27)), "neutro");
	});

	test("a semana dos professores tem a sua pele", () => {
		assert.equal(temaDaData(em(9, 24)), "neutro");
		assert.equal(temaDaData(em(10, 15)), "professores");
		assert.equal(temaDaData(em(10, 21)), "neutro");
	});

	/** A primeira janela que couber vence, e a ordem está na lista. */
	test("janelas não se sobrepõem", () => {
		for (let mes = 1; mes <= 12; mes++) {
			for (let dia = 1; dia <= 28; dia++) {
				const h = mes * 100 + dia;
				const quantas = JANELAS.filter(j =>
					j.de <= j.ate ? h >= j.de && h <= j.ate : h >= j.de || h <= j.ate,
				).length;
				assert.ok(quantas <= 1, `${mes}/${dia} cai em ${quantas} janelas`);
			}
		}
	});
});

describe("a pré-visualização", () => {
	test("o parâmetro vence o calendário", () => {
		assert.equal(temaDaPagina(em(5, 10), "natal"), "natal");
		assert.equal(temaDaPagina(em(12, 1), "neutro"), "neutro");
	});

	/** O que vem da URL nunca vira atributo sem passar por aqui. */
	test("valor inventado cai no calendário", () => {
		assert.equal(temaDaPagina(em(5, 10), "roxo-neon"), "neutro");
		assert.equal(temaDaPagina(em(12, 1), '"><script>'), "natal");
		assert.equal(temaDaPagina(em(5, 10), null), "neutro");
	});

	test("temaValido aceita só os temas da lista", () => {
		assert.equal(temaValido("natal"), "natal");
		assert.equal(temaValido("confeitaria"), "confeitaria");
		assert.equal(temaValido("negocios"), "negocios");
		assert.equal(temaValido("personalizado"), "personalizado");
		assert.equal(temaValido("antiestresse"), "antiestresse");
		assert.equal(temaValido("sacramentos"), "sacramentos");
		assert.equal(temaValido("utilidades"), "utilidades");
		assert.equal(temaValido("NATAL"), null);
		assert.equal(temaValido(""), null);
		assert.equal(temaValido(undefined), null);
	});
});
