import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
	adicionarComponente,
	atualizarComponente,
	componenteNovo,
	normalizarComponentes,
	paraInsumos,
	quantosValem,
	removerComponente,
	totalPorPeca,
	type ComponentePeca,
} from "@/modules/calculadora/componentes";
import { calcularCusto, precoPorPeca, type EntradaCusto } from "@/modules/custo/calcular";

function comp(over: Partial<ComponentePeca> = {}): ComponentePeca {
	return { ...componenteNovo(), ...over };
}

describe("componentes da peça", () => {
	test("adicionar não mexe na lista anterior", () => {
		const antes = [comp({ nome: "Argola" })];
		const depois = adicionarComponente(antes);
		assert.equal(antes.length, 1);
		assert.equal(depois.length, 2);
	});

	/**
	 * O bug das placas: com id repetido, editar uma linha edita duas. Aqui a
	 * lista é menor e a tentação de reaproveitar um contador é a mesma.
	 */
	test("editar uma linha não encosta na outra", () => {
		const a = comp({ nome: "Argola", valor: "0,35" });
		const b = comp({ nome: "Embalagem", valor: "0,80" });
		const depois = atualizarComponente([a, b], a.id, "valor", "0,40");
		assert.equal(depois[0].valor, "0,40");
		assert.equal(depois[1].valor, "0,80");
	});

	test("ids são únicos entre componentes novos", () => {
		const ids = new Set(Array.from({ length: 50 }, () => componenteNovo().id));
		assert.equal(ids.size, 50);
	});

	/** Diferente das placas: uma peça sem componente nenhum é o caso comum. */
	test("dá para remover o último", () => {
		const a = comp();
		assert.deepEqual(removerComponente([a], a.id), []);
	});

	test("o localStorage pode trazer qualquer coisa", () => {
		assert.deepEqual(normalizarComponentes(null), []);
		assert.deepEqual(normalizarComponentes("texto"), []);
		assert.deepEqual(normalizarComponentes([1, "x", null]), []);
	});

	test("id ausente ou repetido é reemitido", () => {
		const lista = normalizarComponentes([
			{ id: "mesmo", nome: "Argola", qtd: "1", valor: "0,35" },
			{ id: "mesmo", nome: "Tag NFC", qtd: "1", valor: "2,50" },
			{ nome: "Adesivo", qtd: "1", valor: "0,12" },
		]);
		assert.equal(lista.length, 3);
		assert.equal(new Set(lista.map(c => c.id)).size, 3);
		assert.equal(lista[0].nome, "Argola");
		assert.equal(lista[1].nome, "Tag NFC");
	});

	test("vírgula decimal é lida como número", () => {
		assert.equal(totalPorPeca([comp({ qtd: "2", valor: "0,35" })]), 0.7);
	});

	/**
	 * Linha em branco existe porque alguém clicou em "adicionar" e ainda não
	 * preencheu. Contá-la como componente faria a tela dizer "3 componentes"
	 * com dois preenchidos.
	 */
	test("linha vazia não vira componente", () => {
		const lista = [
			comp({ nome: "Argola", qtd: "1", valor: "0,35" }),
			comp(),
			comp({ nome: "Sem preço", qtd: "1", valor: "" }),
			comp({ nome: "Sem quantidade", qtd: "0", valor: "9" }),
		];
		assert.equal(quantosValem(lista), 1);
		assert.equal(paraInsumos(lista).length, 1);
		assert.equal(totalPorPeca(lista), 0.35);
	});

	test("quantidade por peça multiplica", () => {
		// Dois ímãs por peça, R$0,40 cada.
		assert.equal(totalPorPeca([comp({ qtd: "2", valor: "0,40" })]), 0.8);
	});
});

/**
 * O componente entra no preço PELO CUSTO, sem lucro em cima.
 *
 * Decisão do usuário em 2026-12-07, que inverteu a anterior. Antes, com a
 * ideia de que comprar e montar a argola é trabalho que a margem paga, uma
 * argola de R$0,35 a 300% subia R$1,40 no preço — R$1,05 de "lucro" que não
 * saiu da impressora. Agora ela sobe R$0,35, como o custo extra do lote, e o
 * lucro é o da impressão.
 */
describe("componente no motor de custo", () => {
	const BASE: EntradaCusto = {
		placas: [{ horas: 1, materiais: [{ quantidade: 0.1, precoPorUnidade: 100 }] }],
		unidades: 10,
		potenciaWatts: 200,
		depreciacaoHora: 0.2,
		precoKwh: 1,
		pctFalhas: 0,
	};

	test("entra no custo da peça, multiplicado pelas unidades no lote", () => {
		const comArgola = calcularCusto({
			...BASE,
			insumos: paraInsumos([comp({ qtd: "1", valor: "0,35" })]),
		});
		const semArgola = calcularCusto(BASE);

		assert.equal(
			Math.round((comArgola.unidade.total - semArgola.unidade.total) * 100) / 100,
			0.35,
		);
		assert.equal(Math.round(comArgola.lote.insumos * 100) / 100, 3.5);
	});

	test("o markup não incide sobre ele: sobe no preço só o que custou", () => {
		const com = calcularCusto({
			...BASE,
			insumos: paraInsumos([comp({ qtd: "1", valor: "0,35" })]),
		});
		const sem = calcularCusto(BASE);

		const precoCom = precoPorPeca(com, 300).preco;
		const precoSem = precoPorPeca(sem, 300).preco;

		// 0,35 de custo sobe 0,35 no preço — e não 4 × 0,35, como era.
		assert.equal(Math.round((precoCom - precoSem) * 100) / 100, 0.35);
	});

	test("o lucro é o mesmo com ou sem o componente", () => {
		const com = calcularCusto({
			...BASE,
			insumos: paraInsumos([comp({ qtd: "2", valor: "0,40" })]),
		});
		const sem = calcularCusto(BASE);
		const arred = (v: number) => Math.round(v * 10_000) / 10_000;
		for (const pct of [100, 200, 300]) {
			assert.equal(arred(precoPorPeca(com, pct).ganho), arred(precoPorPeca(sem, pct).ganho));
		}
	});

	/**
	 * A diferença entre os dois lugares, no mesmo teste: o custo extra do
	 * lote é repassado e sobe no preço exatamente o que custou.
	 */
	test("custo extra do lote sobe só o que custou", () => {
		const extra = calcularCusto({ ...BASE, custoExtraLote: 3.5 });
		const sem = calcularCusto(BASE);

		const precoCom = precoPorPeca(extra, 300).preco;
		const precoSem = precoPorPeca(sem, 300).preco;

		// R$3,50 no lote de 10 = R$0,35 por peça, e sobe R$0,35 no preço.
		assert.equal(Math.round((precoCom - precoSem) * 100) / 100, 0.35);
		// O ganho é o MESMO: o repasse entra nos dois lados e se cancela.
		// Arredondado porque a subtração do repasse reconstrói o mesmo número
		// por outro caminho, e sobra lixo de ponto flutuante no último bit.
		const centavos = (v: number) => Math.round(v * 10_000) / 10_000;
		assert.equal(
			centavos(precoPorPeca(extra, 300).ganho),
			centavos(precoPorPeca(sem, 300).ganho),
		);
	});
});
