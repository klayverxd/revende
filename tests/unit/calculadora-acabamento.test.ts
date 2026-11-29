import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
	atualizar,
	etapaNova,
	etapasParaMotor,
	insumoNovo,
	insumosParaMotor,
	normalizarLinhas,
	remover,
	type LinhaEtapa,
	type LinhaInsumo,
} from "@/modules/calculadora/acabamento";
import { calcularCusto } from "@/modules/custo/calcular";
import { parseNum } from "@/lib/format";

/**
 * A tradução entre o formulário e o motor.
 *
 * O que o usuário digita é texto — com vírgula, e vazio enquanto ele apaga.
 * O motor recebe números por unidade. É aqui que os dois se encontram, e é
 * por isso que esta parte mora fora do componente.
 */

const TIPOS = [
	{ tipo_id: "lixa", valor_hora: 20 },
	{ tipo_id: "pintura", valor_hora: 30 },
];

const INSUMOS = [
	{ insumo_id: "argola", custo_unitario: 0.15 },
	{ insumo_id: "ima", custo_unitario: 0.3 },
];

describe("etapas de mão de obra", () => {
	test("minutos viram custo pela hora do tipo", () => {
		const linhas: LinhaEtapa[] = [
			{ id: "a", tipoId: "lixa", minutos: "6" },
			{ id: "b", tipoId: "pintura", minutos: "10" },
		];
		const r = etapasParaMotor(linhas, TIPOS, parseNum);
		assert.deepEqual(r, [
			{ minutosPorUnidade: 6, valorHora: 20 },
			{ minutosPorUnidade: 10, valorHora: 30 },
		]);
	});

	/**
	 * A linha nasce sem tipo escolhido — ela existe enquanto o usuário decide.
	 * Mandá-la ao motor como custo zero somaria uma parcela que não é parcela.
	 */
	test("linha sem tipo escolhido é descartada", () => {
		const r = etapasParaMotor([{ id: "a", tipoId: "", minutos: "10" }], TIPOS, parseNum);
		assert.equal(r.length, 0);
	});

	test("tipo que não existe mais no cadastro é descartado", () => {
		const r = etapasParaMotor(
			[{ id: "a", tipoId: "apagado", minutos: "10" }],
			TIPOS,
			parseNum,
		);
		assert.equal(r.length, 0);
	});

	test("zero e campo vazio não viram etapa", () => {
		const r = etapasParaMotor(
			[
				{ id: "a", tipoId: "lixa", minutos: "0" },
				{ id: "b", tipoId: "lixa", minutos: "" },
			],
			TIPOS,
			parseNum,
		);
		assert.equal(r.length, 0);
	});

	test("vírgula decimal é lida como o usuário espera", () => {
		const r = etapasParaMotor([{ id: "a", tipoId: "lixa", minutos: "7,5" }], TIPOS, parseNum);
		assert.equal(r[0].minutosPorUnidade, 7.5);
	});

	test("o que sai daqui fecha com o custo do motor", () => {
		const custo = calcularCusto({
			placas: [{ horas: 1, materiais: [] }],
			unidades: 10,
			potenciaWatts: 0,
			depreciacaoHora: 0,
			precoKwh: 0,
			pctFalhas: 0,
			maoDeObra: etapasParaMotor(
				[{ id: "a", tipoId: "lixa", minutos: "6" }],
				TIPOS,
				parseNum,
			),
		});
		// 6 min a R$20/h = R$2 por peça, 10 peças = R$20 no lote.
		assert.equal(Math.round(custo.unidade.maoDeObra * 100) / 100, 2);
		assert.equal(Math.round(custo.lote.maoDeObra * 100) / 100, 20);
	});
});

describe("insumos", () => {
	test("quantidade vezes o custo cadastrado", () => {
		const linhas: LinhaInsumo[] = [
			{ id: "a", insumoId: "argola", quantidade: "1" },
			{ id: "b", insumoId: "ima", quantidade: "2" },
		];
		const r = insumosParaMotor(linhas, INSUMOS, parseNum);
		assert.deepEqual(r, [
			{ quantidadePorUnidade: 1, custoUnitario: 0.15 },
			{ quantidadePorUnidade: 2, custoUnitario: 0.3 },
		]);
	});

	test("insumo não escolhido ou quantidade zero não entram", () => {
		const r = insumosParaMotor(
			[
				{ id: "a", insumoId: "", quantidade: "3" },
				{ id: "b", insumoId: "argola", quantidade: "0" },
			],
			INSUMOS,
			parseNum,
		);
		assert.equal(r.length, 0);
	});
});

describe("lista de linhas", () => {
	test("cada linha nova tem id próprio", () => {
		assert.notEqual(etapaNova().id, etapaNova().id);
		assert.notEqual(insumoNovo().id, insumoNovo().id);
	});

	test("atualizar muda só a linha pedida", () => {
		const a = etapaNova("lixa");
		const b = etapaNova("pintura");
		const r = atualizar([a, b], a.id, "minutos", "12");
		assert.equal(r[0].minutos, "12");
		assert.equal(r[1].minutos, "0");
	});

	test("remover tira só aquela — e a lista pode ficar vazia", () => {
		const a = etapaNova();
		assert.equal(remover([a], a.id).length, 0);
	});
});

describe("o que volta do localStorage", () => {
	/**
	 * Mesmo motivo de `normalizarPlacas`: id ausente ou repetido faz
	 * `atualizar` mexer em duas linhas ao mesmo tempo, e o React recebe `key`
	 * repetida.
	 */
	test("id repetido é reemitido", () => {
		const r = normalizarLinhas<LinhaEtapa>(
			[
				{ id: "x", tipoId: "lixa", minutos: "5" },
				{ id: "x", tipoId: "pintura", minutos: "7" },
			],
			["tipoId", "minutos"],
			{ tipoId: "", minutos: "0" },
		);
		assert.equal(r.length, 2);
		assert.notEqual(r[0].id, r[1].id);
		assert.equal(r[1].minutos, "7");
	});

	test("campo com tipo errado volta ao padrão", () => {
		const r = normalizarLinhas<LinhaEtapa>(
			[{ id: "x", tipoId: "lixa", minutos: 99 }],
			["tipoId", "minutos"],
			{ tipoId: "", minutos: "0" },
		);
		assert.equal(r[0].minutos, "0");
		assert.equal(r[0].tipoId, "lixa");
	});

	test("lixo no storage vira lista vazia, não exceção", () => {
		for (const v of [null, undefined, "texto", 7, { a: 1 }]) {
			assert.deepEqual(
				normalizarLinhas<LinhaEtapa>(v, ["tipoId", "minutos"], {
					tipoId: "",
					minutos: "0",
				}),
				[],
			);
		}
	});
});
