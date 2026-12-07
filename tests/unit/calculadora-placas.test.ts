/**
 * Testes de src/modules/calculadora/placas.ts — importando o fonte real.
 *
 * O teste central é "o bug das placas duplicadas": reproduz a sequência que
 * quebrava a tela (recarregar com placas salvas → adicionar → editar) e
 * garante que uma edição mexe em uma placa só.
 */
import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { calcularCusto } from "@/modules/custo/calcular";
import {
	adicionarPlaca,
	atualizarPlaca,
	materiaDaPlaca,
	materiasDoLote,
	normalizarPlacas,
	novoIdPlaca,
	pesoDoLote,
	placaNova,
	placasDoSnapshot,
	placasParaCusto,
	removerPlaca,
	type MateriaCadastrada,
	type PlacaIndividual,
} from "@/modules/calculadora/placas";

/** Placas salvas no localStorage, com os ids da versão que numerava com contador. */
const SALVAS: PlacaIndividual[] = [
	{ id: "pl_1", tempoH: "2", tempoM: "45", peso: "210", materiaId: "pla" },
	{ id: "pl_2", tempoH: "1", tempoM: "0", peso: "96,5", materiaId: "pla" },
];

const PLA: MateriaCadastrada = {
	materia_prima_id: "pla",
	nome: "PLA Branco",
	preco_por_unidade: 105,
	unidade_medida: "kg",
};
const PETG: MateriaCadastrada = {
	materia_prima_id: "petg",
	nome: "PETG Preto",
	preco_por_unidade: 140,
	unidade_medida: "kg",
};
const RESINA: MateriaCadastrada = {
	materia_prima_id: "resina",
	nome: "Resina cinza",
	preco_por_unidade: 160,
	unidade_medida: "litro",
};
const CADASTRO = [PLA, PETG, RESINA];

function placa(over: Partial<PlacaIndividual>): PlacaIndividual {
	return { ...placaNova("pla"), ...over };
}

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
			{ id: "", tempoH: "0", tempoM: "0", peso: "0", materiaId: "" }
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

/**
 * Cada placa com a sua matéria-prima.
 *
 * O motor sempre aceitou material por placa; a tela é que mandava o mesmo
 * preço para todas. Estes testes cobrem o caminho do que se digita até o que
 * o motor recebe, e o que vai para o snapshot e para a mensagem.
 */
describe("matéria-prima por placa", () => {
	test("placa nova vem com a matéria-prima da última, não com a padrão", () => {
		const duas = adicionarPlaca([placa({ materiaId: "petg" })]);
		assert.equal(duas[1].materiaId, "petg");

		const tres = adicionarPlaca([duas[0], placa({ materiaId: "pla" })]);
		assert.equal(tres.at(-1)!.materiaId, "pla");
	});

	test("placa salva antes do material por placa recebe a da tela", () => {
		// O formato antigo, sem materiaId: era calculada com o material da tela.
		const antigas = [{ id: "a", tempoH: "1", tempoM: "0", peso: "50" }];
		const placas = normalizarPlacas(antigas, { materiaReserva: "petg" });
		assert.equal(placas[0].materiaId, "petg");
	});

	test("material desativado depois de salvo vira a reserva", () => {
		const salvas = [{ ...SALVAS[0], materiaId: "apagado" }, SALVAS[1]];
		const placas = normalizarPlacas(salvas, {
			materiaReserva: "petg",
			materiasValidas: ["pla", "petg"],
		});
		assert.deepEqual(
			placas.map(p => p.materiaId),
			["petg", "pla"]
		);
	});

	test("id que não existe cai na reserva também na hora de calcular", () => {
		assert.equal(materiaDaPlaca({ materiaId: "sumiu" }, CADASTRO, "pla"), PLA);
		assert.equal(materiaDaPlaca({ materiaId: "petg" }, CADASTRO, "pla"), PETG);
		assert.equal(materiaDaPlaca({ materiaId: "" }, [], "pla"), undefined);
	});

	test("cada placa chega ao motor com o preço do material dela, em kg", () => {
		const custo = placasParaCusto(
			[
				placa({ tempoH: "2", tempoM: "0", peso: "120", materiaId: "pla" }),
				placa({ tempoH: "1", tempoM: "30", peso: "80", materiaId: "petg" }),
			],
			CADASTRO,
			"pla"
		);
		assert.deepEqual(custo, [
			{ horas: 2, materiais: [{ quantidade: 0.12, precoPorUnidade: 105 }] },
			{ horas: 1.5, materiais: [{ quantidade: 0.08, precoPorUnidade: 140 }] },
		]);
	});

	/**
	 * A conta inteira, do que se digita na tela ao custo por peça — os mesmos
	 * números conferidos à mão em custo-calcular.test.ts: R$ 2,64.
	 */
	test("da tela ao custo por peça, PLA + PETG", () => {
		const r = calcularCusto({
			placas: placasParaCusto(
				[
					placa({ tempoH: "2", tempoM: "0", peso: "120", materiaId: "pla" }),
					placa({ tempoH: "1", tempoM: "30", peso: "80", materiaId: "petg" }),
				],
				CADASTRO,
				"pla"
			),
			unidades: 10,
			potenciaWatts: 200,
			depreciacaoHora: 0.185,
			precoKwh: 1,
			pctFalhas: 0.05,
			baseFalhas: "tudo",
		});
		assert.ok(Math.abs(r.unidade.total - 2.6404875) < 1e-9, String(r.unidade.total));
	});

	test("o lote soma por material, mesmo com placas separadas", () => {
		const lote = materiasDoLote(
			[
				placa({ peso: "100", materiaId: "pla" }),
				placa({ peso: "80", materiaId: "petg" }),
				placa({ peso: "20,5", materiaId: "pla" }),
			],
			CADASTRO,
			"pla"
		);
		assert.deepEqual(
			lote.map(m => [m.materia.materia_prima_id, m.digitada, m.sufixo]),
			[
				["pla", 120.5, "g"],
				["petg", 80, "g"],
			]
		);
		// O snapshot grava na unidade em que o material é cobrado.
		assert.ok(Math.abs(lote[0].cobrada - 0.1205) < 1e-12);
		assert.equal(lote[1].cobrada, 0.08);
	});

	test("o peso do lote soma quando todos pesam em grama", () => {
		const lote = materiasDoLote(
			[placa({ peso: "120", materiaId: "pla" }), placa({ peso: "80", materiaId: "petg" })],
			CADASTRO,
			"pla"
		);
		assert.deepEqual(pesoDoLote(lote), { quantidade: 200, sufixo: "g" });
	});

	test("grama e mililitro não somam: sem peso total", () => {
		const lote = materiasDoLote(
			[placa({ peso: "120", materiaId: "pla" }), placa({ peso: "30", materiaId: "resina" })],
			CADASTRO,
			"pla"
		);
		assert.equal(pesoDoLote(lote), null);
		assert.equal(lote[1].sufixo, "ml");
	});
});

describe("reabrir um cálculo de vários materiais", () => {
	test("volta uma placa por material, com o tempo inteiro na primeira", () => {
		const placas = placasDoSnapshot(
			[
				{ materia_prima_id: "pla", quantidade: 0.12 },
				{ materia_prima_id: "petg", quantidade: 0.08 },
			],
			210,
			CADASTRO
		);
		assert.deepEqual(
			placas.map(p => [p.tempoH, p.tempoM, p.peso, p.materiaId]),
			[
				["3", "30", "120", "pla"],
				["0", "0", "80", "petg"],
			]
		);
	});

	test("reaberto, o custo é o mesmo que foi gravado", () => {
		const original = [
			placa({ tempoH: "2", tempoM: "0", peso: "120", materiaId: "pla" }),
			placa({ tempoH: "1", tempoM: "30", peso: "80", materiaId: "petg" }),
		];
		const snapshot = materiasDoLote(original, CADASTRO, "pla").map(m => ({
			materia_prima_id: m.materia.materia_prima_id,
			quantidade: m.cobrada,
		}));
		const reaberto = placasDoSnapshot(snapshot, 210, CADASTRO);

		const base = {
			unidades: 10,
			potenciaWatts: 200,
			depreciacaoHora: 0.185,
			precoKwh: 1,
			pctFalhas: 0.05,
			baseFalhas: "tudo" as const,
		};
		const antes = calcularCusto({ ...base, placas: placasParaCusto(original, CADASTRO, "pla") });
		const depois = calcularCusto({ ...base, placas: placasParaCusto(reaberto, CADASTRO, "pla") });
		assert.ok(Math.abs(antes.lote.total - depois.lote.total) < 1e-9);
	});

	test("minuto arredondado não vira 60", () => {
		const [p] = placasDoSnapshot([{ materia_prima_id: "pla", quantidade: 0.1 }], 119.6, CADASTRO);
		assert.deepEqual([p.tempoH, p.tempoM], ["2", "0"]);
	});
});
