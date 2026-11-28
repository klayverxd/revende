/**
 * Testes de src/modules/calculadora/placas.ts — importando o fonte real.
 *
 * O teste central é "o bug das placas duplicadas": reproduz a sequência que
 * quebrava a tela (recarregar com placas salvas → adicionar → editar) e
 * garante que uma edição mexe em uma placa só.
 */
import { test, describe } from "node:test";
import assert from "node:assert/strict";

import {
	adicionarPlaca,
	atualizarPlaca,
	normalizarPlacas,
	novoIdPlaca,
	placaNova,
	removerPlaca,
	type PlacaIndividual,
} from "@/modules/calculadora/placas";

/** O que a versão com contador gravava no localStorage. */
const SALVAS: PlacaIndividual[] = [
	{ id: "pl_1", tempoH: "2", tempoM: "45", peso: "210" },
	{ id: "pl_2", tempoH: "1", tempoM: "0", peso: "96,5" },
];

describe("novoIdPlaca", () => {
	test("não repete, nem depois de muitas chamadas", () => {
		const ids = new Set(Array.from({ length: 500 }, () => novoIdPlaca()));
		assert.equal(ids.size, 500);
	});

	test("não colide com os ids da versão antiga", () => {
		const antigos = new Set(["pl_1", "pl_2", "pl_3"]);
		for (let i = 0; i < 200; i++) {
			assert.ok(!antigos.has(novoIdPlaca()));
		}
	});
});

describe("bug das placas duplicadas", () => {
	test("placa adicionada depois de restaurar não herda o id de uma salva", () => {
		// A sequência exata que quebrava: o contador reiniciava em 0 ao
		// recarregar e a placa nova recebia "pl_1", igual à primeira salva.
		const comNova = adicionarPlaca(SALVAS);
		const ids = comNova.map(p => p.id);
		assert.equal(new Set(ids).size, ids.length);
	});

	test("editar a placa nova não mexe na placa salva", () => {
		const comNova = adicionarPlaca(SALVAS);
		const nova = comNova.at(-1)!;

		const depois = atualizarPlaca(comNova, nova.id, "peso", "999");

		const alteradas = depois.filter(p => p.peso === "999");
		assert.equal(alteradas.length, 1, "só a placa nova deveria mudar");
		assert.equal(alteradas[0].id, nova.id);
		// A primeira placa salva continua intacta
		assert.deepEqual(depois[0], SALVAS[0]);
	});

	test("editar uma placa salva não mexe na placa nova", () => {
		const comNova = adicionarPlaca(SALVAS);
		const depois = atualizarPlaca(comNova, "pl_1", "tempoH", "7");

		assert.equal(depois.filter(p => p.tempoH === "7").length, 1);
		assert.equal(depois[0].id, "pl_1");
		assert.equal(depois.at(-1)!.tempoH, "0");
	});
});

describe("normalizarPlacas", () => {
	test("mantém os ids de uma lista salva que já era válida", () => {
		assert.deepEqual(normalizarPlacas(SALVAS), SALVAS);
	});

	test("reemite o id repetido de um estado já corrompido", () => {
		// Estado que a versão com contador conseguia gravar.
		const corrompido = [
			{ id: "pl_1", tempoH: "2", tempoM: "0", peso: "100" },
			{ id: "pl_1", tempoH: "3", tempoM: "0", peso: "200" },
		];
		const placas = normalizarPlacas(corrompido);

		assert.equal(placas.length, 2);
		assert.notEqual(placas[0].id, placas[1].id);
		// Os valores digitados sobrevivem; só o id muda
		assert.equal(placas[1].peso, "200");
	});

	test("completa campo faltando e descarta o que não é placa", () => {
		const placas = normalizarPlacas([{ id: "a" }, null, 7, "x", { peso: "50" }]);

		assert.equal(placas.length, 2);
		assert.deepEqual(
			{ ...placas[0], id: "" },
			{ id: "", tempoH: "0", tempoM: "0", peso: "0" }
		);
		assert.equal(placas[1].peso, "50");
		assert.ok(placas[1].id.length > 0);
	});

	test("valor que não é lista vira lista vazia", () => {
		for (const v of [null, undefined, {}, "pl_1", 3]) {
			assert.deepEqual(normalizarPlacas(v), []);
		}
	});
});

describe("adicionar e remover", () => {
	test("placa nova começa zerada", () => {
		const p = placaNova();
		assert.equal(p.tempoH, "0");
		assert.equal(p.tempoM, "0");
		assert.equal(p.peso, "0");
	});

	test("remover tira só a placa pedida", () => {
		const depois = removerPlaca(SALVAS, "pl_1");
		assert.deepEqual(depois.map(p => p.id), ["pl_2"]);
	});

	test("a última placa não é removida", () => {
		const uma = [SALVAS[0]];
		assert.deepEqual(removerPlaca(uma, "pl_1"), uma);
	});

	test("as funções não alteram a lista recebida", () => {
		const original = [...SALVAS];
		adicionarPlaca(SALVAS);
		removerPlaca(SALVAS, "pl_1");
		atualizarPlaca(SALVAS, "pl_1", "peso", "0");
		assert.deepEqual(SALVAS, original);
	});
});
