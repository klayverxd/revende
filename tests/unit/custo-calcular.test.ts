import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
	calcularCusto,
	lucroPorHoraDeMaquina,
	markupDoPreco,
	normalizarQuantidade,
	precoPorPeca,
	type EntradaCusto,
} from "@/modules/custo/calcular";

/**
 * O motor de custo.
 *
 * O caso de referência vem de um print da calculadora em uso, registrado na
 * skill `regras-calculadora`. Ele é o contrato: se estes números mudarem sem
 * uma decisão escrita, alguma coisa quebrou.
 */

/** Kobra X, PLA, 1 placa de 11 unidades, 4h33min, 70 g. */
const REFERENCIA: EntradaCusto = {
	placas: [{ horas: 4 + 33 / 60, materiais: [{ quantidade: 0.07, precoPorUnidade: 105 }] }],
	unidades: 11,
	potenciaWatts: 200,
	depreciacaoHora: 0.185,
	precoKwh: 1,
	pctFalhas: 0.05,
	baseFalhas: "material",
};

const centavos = (v: number) => Math.round(v * 100) / 100;

describe("caso de referência da calculadora", () => {
	const r = calcularCusto(REFERENCIA);

	test("energia: 200 W por 4h33 a R$1/kWh", () => {
		assert.equal(centavos(r.lote.energia), 0.91);
	});

	test("matéria-prima: 70 g de PLA a R$105/kg", () => {
		assert.equal(centavos(r.lote.material), 7.35);
	});

	test("depreciação: R$0,185 por hora de máquina", () => {
		assert.equal(centavos(r.lote.depreciacao), 0.84);
	});

	test("falhas: 5% sobre o material", () => {
		assert.equal(centavos(r.lote.falhas), 0.37);
	});

	test("total da placa", () => {
		assert.equal(centavos(r.lote.total), 9.47);
	});

	test("custo por unidade — o número que vai para o catálogo", () => {
		assert.equal(centavos(r.unidade.total), 0.86);
	});

	/**
	 * As parcelas por peça têm de somar o total por peça. Parece óbvio e não
	 * é: se cada parcela fosse arredondada antes de somar, a tela mostraria
	 * uma composição que não fecha com o próprio total.
	 */
	test("as parcelas fecham com o total, nos dois níveis", () => {
		const { lote, unidade } = r;
		assert.ok(
			Math.abs(
				lote.material + lote.energia + lote.depreciacao + lote.falhas + lote.extra - lote.total,
			) < 1e-9,
		);
		assert.ok(
			Math.abs(
				unidade.material +
					unidade.energia +
					unidade.depreciacao +
					unidade.falhas +
					unidade.extra -
					unidade.total,
			) < 1e-9,
		);
	});
});

describe("base das falhas", () => {
	/**
	 * A decisão do usuário: falha perde o filamento, mas perde também as horas
	 * de máquina e a energia já gastas. O percentual incide sobre tudo o que
	 * está em risco.
	 */
	test("sobre tudo custa mais que só sobre o material", () => {
		const so = calcularCusto({ ...REFERENCIA, baseFalhas: "material" });
		const tudo = calcularCusto({ ...REFERENCIA, baseFalhas: "tudo" });
		assert.equal(centavos(so.lote.falhas), 0.37);
		assert.equal(centavos(tudo.lote.falhas), 0.46);
		assert.equal(centavos(tudo.lote.total), 9.56);
	});

	test("quanto mais longa a impressão, maior a diferença", () => {
		const longa = { ...REFERENCIA, placas: [{ ...REFERENCIA.placas[0], horas: 40 }] };
		const so = calcularCusto({ ...longa, baseFalhas: "material" });
		const tudo = calcularCusto({ ...longa, baseFalhas: "tudo" });
		const diferencaCurta =
			calcularCusto({ ...REFERENCIA, baseFalhas: "tudo" }).lote.total -
			calcularCusto({ ...REFERENCIA, baseFalhas: "material" }).lote.total;
		assert.ok(tudo.lote.total - so.lote.total > diferencaCurta * 5);
	});

	test("o padrão é o conservador, para não mexer no que já existe", () => {
		const semDizer = calcularCusto({ ...REFERENCIA, baseFalhas: undefined });
		assert.equal(centavos(semDizer.lote.falhas), 0.37);
	});
});

describe("unidades do material", () => {
	/**
	 * Era aqui que as duas telas discordavam: a calculadora pedia gramas e
	 * convertia, a venda direta pedia a quantidade na unidade do material e
	 * multiplicava direto. Digitar 70 num PLA cobrado por kg dava R$7.350.
	 */
	test("grama vira kg quando o material é cobrado por kg", () => {
		assert.equal(normalizarQuantidade(70, "kg"), 0.07);
		assert.equal(normalizarQuantidade(500, "litro"), 0.5);
	});

	test("unidade que não é de massa nem de volume passa inteira", () => {
		assert.equal(normalizarQuantidade(3, "unidade"), 3);
		assert.equal(normalizarQuantidade(3, undefined), 3);
		assert.equal(normalizarQuantidade(3, "g"), 3);
	});

	test("o erro de mil vezes não acontece mais", () => {
		const certo = calcularCusto({
			...REFERENCIA,
			placas: [
				{
					horas: 1,
					materiais: [{ quantidade: normalizarQuantidade(70, "kg"), precoPorUnidade: 105 }],
				},
			],
		});
		assert.equal(centavos(certo.lote.material), 7.35);
	});
});

describe("placas", () => {
	test("placas iguais multiplicam tempo e material", () => {
		const uma = calcularCusto(REFERENCIA);
		const tres = calcularCusto({ ...REFERENCIA, repeticoes: 3, unidades: 33 });
		assert.equal(centavos(tres.lote.material), centavos(uma.lote.material * 3));
		assert.equal(tres.horasMaquina, uma.horasMaquina * 3);
		// O custo por peça não muda: é o mesmo lote, três vezes.
		assert.equal(centavos(tres.unidade.total), centavos(uma.unidade.total));
	});

	test("placas diferentes somam cada uma com o seu tempo e peso", () => {
		const r = calcularCusto({
			...REFERENCIA,
			placas: [
				{ horas: 2, materiais: [{ quantidade: 0.05, precoPorUnidade: 105 }] },
				{ horas: 3, materiais: [{ quantidade: 0.08, precoPorUnidade: 105 }] },
			],
			unidades: 10,
		});
		assert.equal(r.horasMaquina, 5);
		assert.equal(centavos(r.lote.material), centavos(0.13 * 105));
	});

	test("vários materiais na mesma placa, cada um com o seu preço", () => {
		const r = calcularCusto({
			...REFERENCIA,
			placas: [
				{
					horas: 1,
					materiais: [
						{ quantidade: 0.05, precoPorUnidade: 105 },
						{ quantidade: 0.02, precoPorUnidade: 180 },
					],
				},
			],
		});
		assert.equal(centavos(r.lote.material), centavos(0.05 * 105 + 0.02 * 180));
	});
});

/**
 * Placas diferentes, cada uma com a SUA matéria-prima — conferido à mão.
 *
 * Placa 1: PLA a R$105/kg, 2h00, 120 g. Placa 2: PETG a R$140/kg, 1h30,
 * 80 g. Kobra X (200 W, R$0,185/h), R$1/kWh, 5% de falhas sobre tudo (a base
 * do sistema, `BASE_FALHAS`), 10 peças.
 *
 *   material    = 0,120 × 105 + 0,080 × 140 = 12,60 + 11,20  = 23,80
 *   energia     = 0,2 kW × 3,5 h × R$1                       =  0,70
 *   depreciação = 0,185 × 3,5 h                              =  0,6475
 *   falhas      = 5% × (23,80 + 0,70 + 0,6475) = 5% × 25,1475 =  1,257375
 *   lote        = 25,1475 + 1,257375                         = 26,404875
 *   por peça    = 26,404875 ÷ 10                             =  2,6404875 → R$ 2,64
 *
 * Com tudo cobrado como PLA — o que a tela fazia antes — o material dava
 * 0,200 × 105 = 21,00 e a peça, R$ 2,35: R$ 0,29 a menos por peça, sem
 * ninguém ver.
 */
describe("placas com materiais diferentes", () => {
	const DUAS: EntradaCusto = {
		placas: [
			{ horas: 2, materiais: [{ quantidade: 0.12, precoPorUnidade: 105 }] },
			{ horas: 1.5, materiais: [{ quantidade: 0.08, precoPorUnidade: 140 }] },
		],
		unidades: 10,
		potenciaWatts: 200,
		depreciacaoHora: 0.185,
		precoKwh: 1,
		pctFalhas: 0.05,
		baseFalhas: "tudo",
	};
	const r = calcularCusto(DUAS);
	const perto = (a: number, b: number) => Math.abs(a - b) < 1e-9;

	test("cada placa paga o material pelo preço dela", () => {
		assert.ok(perto(r.lote.material, 23.8), String(r.lote.material));
	});

	test("energia e depreciação somam o tempo das duas", () => {
		assert.equal(r.horasMaquina, 3.5);
		assert.ok(perto(r.lote.energia, 0.7), String(r.lote.energia));
		assert.ok(perto(r.lote.depreciacao, 0.6475), String(r.lote.depreciacao));
	});

	test("as falhas incidem sobre o material das duas, mais máquina e energia", () => {
		assert.ok(perto(r.lote.falhas, 1.257375), String(r.lote.falhas));
	});

	test("o lote e a peça batem com a conta manual", () => {
		assert.ok(perto(r.lote.total, 26.404875), String(r.lote.total));
		assert.ok(perto(r.unidade.total, 2.6404875), String(r.unidade.total));
		assert.equal(centavos(r.unidade.total), 2.64);
	});

	test("cobrar tudo como PLA dava outra peça — é a diferença que a tela escondia", () => {
		const tudoPla = calcularCusto({
			...DUAS,
			placas: [
				{ horas: 2, materiais: [{ quantidade: 0.12, precoPorUnidade: 105 }] },
				{ horas: 1.5, materiais: [{ quantidade: 0.08, precoPorUnidade: 105 }] },
			],
		});
		assert.equal(centavos(tudoPla.unidade.total), 2.35);
	});
});

describe("custo extra e preço", () => {
	/** O caso que o usuário levantou: 10 peças, R$10 de custo extra. */
	const comExtra = calcularCusto({
		...REFERENCIA,
		unidades: 10,
		custoExtraLote: 10,
	});

	test("o extra é do lote, somado uma vez — não por peça", () => {
		assert.equal(comExtra.lote.extra, 10);
		assert.equal(comExtra.unidade.extra, 1);
	});

	test("repassado, R$10 de custo viram R$10 de preço no lote", () => {
		const sem = calcularCusto({ ...REFERENCIA, unidades: 10 });
		const a = precoPorPeca(sem, 300, "repassado");
		const b = precoPorPeca(comExtra, 300, "repassado");
		assert.equal(centavos(b.preco - a.preco), 1);
		// E o lucro não muda: repasse entra no preço e no custo, e se cancela.
		assert.equal(centavos(a.ganho), centavos(b.ganho));
	});

	test("na margem, os mesmos R$10 viram R$40 — e isso é uma escolha", () => {
		const sem = calcularCusto({ ...REFERENCIA, unidades: 10 });
		const a = precoPorPeca(sem, 300, "margem");
		const b = precoPorPeca(comExtra, 300, "margem");
		assert.equal(centavos(b.preco - a.preco), 4);
		assert.equal(centavos(b.ganho - a.ganho), 3);
	});

	test("lucro é sempre preço menos custo real, nos dois modos", () => {
		for (const modo of ["repassado", "margem"] as const) {
			const p = precoPorPeca(comExtra, 250, modo);
			assert.ok(Math.abs(p.preco - comExtra.unidade.total - p.ganho) < 1e-9, modo);
		}
	});

	test("sem custo extra, os dois modos dão o mesmo preço", () => {
		const sem = calcularCusto({ ...REFERENCIA, unidades: 10 });
		assert.equal(precoPorPeca(sem, 300, "repassado").preco, precoPorPeca(sem, 300, "margem").preco);
	});
});

describe("markup e margem", () => {
	const r = calcularCusto(REFERENCIA);

	test("300% de lucro é preço igual a quatro vezes o custo", () => {
		const p = precoPorPeca(r, 300);
		assert.equal(centavos(p.preco), centavos(r.unidade.total * 4));
	});

	test("a margem sobre o preço é referência, e é outra coisa", () => {
		const p = precoPorPeca(r, 300);
		// 300% de markup é 75% de margem sobre o preço — confundir os dois é o
		// erro clássico de precificação.
		assert.equal(Math.round(p.margemSobrePreco * 100), 75);
	});

	test("do preço de volta para o markup", () => {
		const p = precoPorPeca(r, 250);
		assert.equal(Math.round(markupDoPreco(r, p.preco)), 250);
	});

	test("preço abaixo do custo dá markup negativo, não zero", () => {
		assert.ok(markupDoPreco(r, r.unidade.total / 2) < 0);
	});
});

describe("lucro por hora de máquina", () => {
	test("diz quanto o lote rende por hora de impressora ocupada", () => {
		const r = calcularCusto({ ...REFERENCIA, unidades: 10 });
		const p = precoPorPeca(r, 300);
		const porHora = lucroPorHoraDeMaquina(r, p.ganho);
		assert.equal(centavos(porHora), centavos((p.ganho * 10) / r.horasMaquina));
	});

	test("sem horas de máquina não divide por zero", () => {
		const r = calcularCusto({ ...REFERENCIA, placas: [{ horas: 0, materiais: [] }] });
		assert.equal(lucroPorHoraDeMaquina(r, 5), 0);
	});
});

describe("entradas estranhas não quebram a conta", () => {
	test("zero unidades não divide por zero", () => {
		const r = calcularCusto({ ...REFERENCIA, unidades: 0 });
		assert.ok(Number.isFinite(r.unidade.total));
	});

	test("negativo é tratado como zero, não como desconto", () => {
		const r = calcularCusto({
			...REFERENCIA,
			placas: [{ horas: -5, materiais: [{ quantidade: -1, precoPorUnidade: 105 }] }],
			custoExtraLote: -50,
		});
		assert.equal(r.lote.material, 0);
		assert.equal(r.lote.energia, 0);
		assert.equal(r.lote.extra, 0);
	});

	test("sem placa nenhuma, custo zero", () => {
		const r = calcularCusto({ ...REFERENCIA, placas: [] });
		assert.equal(r.lote.total, 0);
	});
});
