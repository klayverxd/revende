import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
	contarCores,
	EXPLICACAO_NATUREZA,
	fundoDoTom,
	lerNatureza,
	NATUREZAS,
	nomeLivre,
	problemaDasCores,
	ROTULO_NATUREZA,
	rotuloDaNatureza,
	seloDaNatureza,
} from "@/modules/filamento/natureza";
import {
	resumoOutlet,
	resumoPorCor,
	type CompraPorCor,
	type RoloOutlet,
	type RoloPorCor,
} from "@/modules/filamento/estoque";

describe("natureza da cor", () => {
	test("a lista é a mesma do CHECK da migration 039", () => {
		const sql = readFileSync("supabase/migrations/039_filamento_natureza.sql", "utf8");
		const m = sql.match(/CHECK \(natureza IN \(([^)]*)\)\)/);
		assert.ok(m, "não achei o CHECK de natureza");
		const doBanco = m[1]!.split(",").map(s => s.trim().replace(/'/g, ""));
		assert.deepEqual(doBanco, [...NATUREZAS]);
	});

	test("toda natureza tem rótulo e explicação", () => {
		for (const n of NATUREZAS) {
			assert.ok(ROTULO_NATUREZA[n]);
			assert.ok(EXPLICACAO_NATUREZA[n].length > 20);
		}
	});

	test("sem a migration (valor ausente ou estranho), é lisa — o comportamento de antes", () => {
		assert.equal(lerNatureza(undefined), "LISA");
		assert.equal(lerNatureza(null), "LISA");
		assert.equal(lerNatureza("TROCA_DE_COR"), "LISA");
		assert.equal(lerNatureza("OUTLET"), "OUTLET");
	});

	test("bicolor com três cores se chama tricolor", () => {
		assert.equal(rotuloDaNatureza("BICOLOR", 2), "Bicolor");
		assert.equal(rotuloDaNatureza("BICOLOR", 3), "Tricolor");
		assert.equal(rotuloDaNatureza("DEGRADE", 3), "Degradê");
	});

	test("lisa não leva selo; outlet diz que não volta", () => {
		assert.equal(seloDaNatureza("LISA", 1), null);
		assert.equal(seloDaNatureza("OUTLET", 1), "Outlet, não volta");
		assert.equal(seloDaNatureza("BICOLOR", 2), "Bicolor");
		assert.equal(seloDaNatureza("BICOLOR", 3), "Tricolor");
		assert.equal(seloDaNatureza("DEGRADE", 2), "Degradê");
	});

	test("conta só as cores preenchidas", () => {
		assert.equal(contarCores("#fff", null, undefined, "  ", ""), 1);
		assert.equal(contarCores("#fff", "#000", "#f00"), 3);
	});
});

describe("cores exigidas", () => {
	test("bicolor e degradê precisam de duas cores", () => {
		assert.match(problemaDasCores("BICOLOR", "#1E63C8", null) ?? "", /segunda cor/);
		assert.match(problemaDasCores("DEGRADE", "#1E63C8", "") ?? "", /segunda cor/);
		assert.equal(problemaDasCores("BICOLOR", "#1E63C8", "#2E7D32"), null);
	});

	test("lisa e outlet aceitam uma cor só, ou nenhuma (herdam a do grupo)", () => {
		assert.equal(problemaDasCores("LISA", null), null);
		assert.equal(problemaDasCores("OUTLET", "#F07820"), null);
	});
});

describe("amostra do tom", () => {
	test("bicolor é corte seco: uma cor ao lado da outra", () => {
		assert.equal(
			fundoDoTom("BICOLOR", "#1E63C8", "#2E7D32"),
			"linear-gradient(135deg, #1E63C8 0% 50%, #2E7D32 50% 100%)",
		);
	});

	test("tricolor divide em terços", () => {
		assert.equal(
			fundoDoTom("BICOLOR", "#a", "#b", "#c"),
			"linear-gradient(135deg, #a 0% 33.33%, #b 33.33% 66.67%, #c 66.67% 100%)",
		);
	});

	test("degradê é transição suave — a mesma de antes", () => {
		const f = fundoDoTom("DEGRADE", "#1E63C8", "#7B1FA2");
		assert.match(f, /^linear-gradient\(/);
		assert.doesNotMatch(f, /%/);
	});

	test("outlet e lisa são sólidos", () => {
		assert.equal(fundoDoTom("OUTLET", "#F07820"), "#F07820");
		assert.equal(fundoDoTom("LISA", "#F07820", null), "#F07820");
	});

	test("bicolor com uma cor só não quebra a amostra", () => {
		assert.equal(fundoDoTom("BICOLOR", "#1E63C8", null), "#1E63C8");
	});
});

describe("nome livre para a cor de outlet que chegou", () => {
	test("usa o nome-base quando ele está livre", () => {
		assert.equal(nomeLivre("Laranja outlet", ["Laranja", "Vermelho"]), "Laranja outlet");
	});

	test("numera quando já existe — cada outlet é uma cor nova", () => {
		assert.equal(nomeLivre("Laranja outlet", ["Laranja outlet"]), "Laranja outlet 2");
		assert.equal(
			nomeLivre("Laranja outlet", ["Laranja outlet", "Laranja outlet 2"]),
			"Laranja outlet 3",
		);
	});

	test("compara sem acento, maiúscula nem espaço sobrando", () => {
		assert.equal(nomeLivre("Limão outlet", ["  LIMAO   OUTLET "]), "Limão outlet 2");
	});
});

describe("outlet fora da conta de compra", () => {
	function rolo(p: Partial<RoloPorCor> = {}): RoloPorCor {
		return {
			tipo: "PLA",
			tipoOrdem: 1,
			grupo: "Laranja",
			grupoOrdem: 4,
			fundo: "#F07820",
			gramas: 900,
			...p,
		};
	}

	function compra(p: Partial<CompraPorCor> = {}): CompraPorCor {
		return {
			tipo: "PLA",
			tipoOrdem: 1,
			grupo: "Laranja",
			grupoOrdem: 4,
			fundo: "#F07820",
			status: "COMPRADO",
			rolos: 1,
			gramasPorRolo: 1000,
			previsao: null,
			...p,
		};
	}

	test("dois rolos de laranja outlet não fazem o laranja parecer abastecido", () => {
		// Era o caso real: 1,8 kg de laranja na prateleira, todo de outlet. Com
		// eles na conta, a aba Comprar dizia que o laranja estava OK — e o
		// laranja que se compra de novo estava zerado.
		const linhas = resumoPorCor(
			[rolo({ outlet: true }), rolo({ outlet: true }), rolo({ gramas: 300 })],
			[],
		);
		assert.equal(linhas.length, 1);
		assert.equal(linhas[0]!.gramas, 300);
		assert.equal(linhas[0]!.rolos, 1);
		assert.equal(linhas[0]!.situacao, "COMPRAR");
	});

	test("cor só de outlet nem aparece na lista — ela não se compra", () => {
		assert.deepEqual(resumoPorCor([rolo({ outlet: true })], []), []);
	});

	test("compra de outlet a caminho não segura a compra da cor de verdade", () => {
		const linhas = resumoPorCor([rolo({ gramas: 200 })], [compra({ outlet: true })]);
		assert.equal(linhas[0]!.situacao, "COMPRAR");
		assert.equal(linhas[0]!.gramasACaminho, 0);
	});
});

describe("resumo do outlet", () => {
	function r(p: Partial<RoloOutlet> & { nome?: string } = {}) {
		return { numero: 1, tipoOrdem: 1, grupoOrdem: 4, tomOrdem: 1, gramas: 900, nome: "", ...p };
	}

	test("ordena como a prateleira e soma as gramas", () => {
		const res = resumoOutlet(
			[
				r({ numero: 92, grupoOrdem: 4, tomOrdem: 2, nome: "b" }),
				r({ numero: 43, grupoOrdem: 4, tomOrdem: 2, nome: "a" }),
				r({ numero: 7, grupoOrdem: 2, nome: "c" }),
				r({ numero: 1, tipoOrdem: 2, grupoOrdem: 1, nome: "d" }),
			],
			[],
		);
		assert.deepEqual(
			res.rolos.map(x => x.nome),
			["c", "a", "b", "d"],
		);
		assert.equal(res.gramas, 3600);
	});

	test("conta só a compra que ainda não chegou", () => {
		const res = resumoOutlet(
			[],
			[
				{ status: "COMPRADO", rolos: 2, gramasPorRolo: 1000 },
				{ status: "ENVIADO", rolos: 1, gramasPorRolo: 500 },
				{ status: "RECEBIDO", rolos: 5, gramasPorRolo: 1000 },
			],
		);
		assert.equal(res.rolosACaminho, 3);
		assert.equal(res.gramasACaminho, 2500);
	});
});
