/**
 * Testes de src/modules/estoque/calcular.ts — importando o fonte real.
 */
import { test, describe } from "node:test";
import assert from "node:assert/strict";

import {
	calcularDisponivelPorModelo,
	calcularEstoque,
	calcularStatus,
	type EstoqueInput,
} from "@/modules/estoque/calcular";

const M = "modelo-1";

function entrada(overrides: Partial<EstoqueInput> = {}): EstoqueInput {
	return {
		modelos: [{ modelo_id: M, codigo: "M01", nome: "Chaveiro", estoque_minimo: 10 }],
		producoes: [],
		envioItens: [],
		vendaDiretaItens: [],
		...overrides,
	};
}

describe("calcularStatus", () => {
	test("SEM_ESTOQUE quando disponível é zero ou negativo", () => {
		assert.equal(calcularStatus(0, 10), "SEM_ESTOQUE");
		assert.equal(calcularStatus(-3, 10), "SEM_ESTOQUE");
	});

	test("REPOR quando abaixo do mínimo", () => {
		assert.equal(calcularStatus(9, 10), "REPOR");
		assert.equal(calcularStatus(1, 10), "REPOR");
	});

	test("no mínimo exato ainda é ATENCAO, não REPOR", () => {
		// O mínimo está atendido — só entra em REPOR quando fura.
		assert.equal(calcularStatus(10, 10), "ATENCAO");
	});

	test("ATENCAO até 1,5× o mínimo", () => {
		assert.equal(calcularStatus(15, 10), "ATENCAO");
	});

	test("OK acima de 1,5× o mínimo", () => {
		assert.equal(calcularStatus(16, 10), "OK");
	});

	test("sem mínimo definido, qualquer saldo positivo é OK", () => {
		assert.equal(calcularStatus(1, 0), "OK");
	});
});

describe("calcularEstoque — entradas", () => {
	test("soma as produções", () => {
		const [row] = calcularEstoque(
			entrada({
				producoes: [
					{ modelo_id: M, quantidade: 10 },
					{ modelo_id: M, quantidade: 5 },
				],
			})
		);
		assert.equal(row.entradas, 15);
		assert.equal(row.disponivel, 15);
	});

	test("quantidade nula conta como zero", () => {
		const [row] = calcularEstoque(
			entrada({ producoes: [{ modelo_id: M, quantidade: null }] })
		);
		assert.equal(row.entradas, 0);
	});
});

describe("calcularEstoque — envios ABERTO", () => {
	test("tudo enviado sai do estoque e fica em consignação", () => {
		const [row] = calcularEstoque(
			entrada({
				producoes: [{ modelo_id: M, quantidade: 20 }],
				envioItens: [
					{
						modelo_id: M,
						qtd_enviada: 8,
						qtd_vendida: null,
						qtd_devolvida: null,
						envio_status: "ABERTO",
					},
				],
			})
		);
		assert.equal(row.saidas, 8);
		assert.equal(row.disponivel, 12);
		assert.equal(row.em_consignacao, 8);
	});
});

describe("calcularEstoque — envios CONFERIDO/ENCERRADO", () => {
	test("só a devolução física volta ao estoque", () => {
		// Enviou 10, vendeu 6, devolveu 3 → 1 ainda com o revendedor.
		// Saída = 10 - 3 = 7. Consignação = 10 - 6 - 3 = 1.
		const [row] = calcularEstoque(
			entrada({
				producoes: [{ modelo_id: M, quantidade: 20 }],
				envioItens: [
					{
						modelo_id: M,
						qtd_enviada: 10,
						qtd_vendida: 6,
						qtd_devolvida: 3,
						envio_status: "CONFERIDO",
					},
				],
			})
		);
		assert.equal(row.saidas, 7);
		assert.equal(row.disponivel, 13);
		assert.equal(row.em_consignacao, 1);
	});

	test("ciclo fechado não deixa saldo em consignação", () => {
		const [row] = calcularEstoque(
			entrada({
				producoes: [{ modelo_id: M, quantidade: 20 }],
				envioItens: [
					{
						modelo_id: M,
						qtd_enviada: 10,
						qtd_vendida: 7,
						qtd_devolvida: 3,
						envio_status: "ENCERRADO",
					},
				],
			})
		);
		assert.equal(row.saidas, 7);
		assert.equal(row.em_consignacao, 0);
	});
});

describe("calcularEstoque — venda direta", () => {
	test("venda direta é saída de estoque", () => {
		const [row] = calcularEstoque(
			entrada({
				producoes: [{ modelo_id: M, quantidade: 20 }],
				vendaDiretaItens: [{ modelo_id: M, quantidade: 4 }],
			})
		);
		assert.equal(row.saidas, 4);
		assert.equal(row.disponivel, 16);
	});

	test("REGRESSÃO: venda direta entra no disponível", () => {
		// A cópia da fórmula dentro de criarEnvio ignorava venda_direta_item
		// e por isso calculava déficit a menos ao gerar produção automática.
		const disp = calcularDisponivelPorModelo({
			producoes: [{ modelo_id: M, quantidade: 10 }],
			envioItens: [],
			vendaDiretaItens: [{ modelo_id: M, quantidade: 10 }],
		});
		assert.equal(disp.get(M), 0);
	});
});

describe("calcularEstoque — resultado", () => {
	test("um modelo sem movimento aparece zerado, não desaparece", () => {
		const rows = calcularEstoque(entrada());
		assert.equal(rows.length, 1);
		assert.equal(rows[0].disponivel, 0);
		assert.equal(rows[0].status, "SEM_ESTOQUE");
	});

	test("código ausente vira '-'", () => {
		const [row] = calcularEstoque(
			entrada({ modelos: [{ modelo_id: M, codigo: null, nome: "X" }] })
		);
		assert.equal(row.codigo, "-");
	});

	test("movimento de outro modelo não contamina", () => {
		const [row] = calcularEstoque(
			entrada({
				producoes: [
					{ modelo_id: M, quantidade: 5 },
					{ modelo_id: "outro", quantidade: 99 },
				],
			})
		);
		assert.equal(row.entradas, 5);
	});
});

describe("calcularEstoque — o livro por loja", () => {
	/**
	 * Os três tipos que tiram peça de casa. A RETIRADA já tem delta negativo,
	 * então a mesma soma dá conta dos três.
	 */
	test("envio e reposição saem de casa; retirada volta", () => {
		const r = calcularEstoque(
			entrada({
				producoes: [{ modelo_id: M, quantidade: 100 }],
				movimentos: [
					{ modelo_id: M, tipo: "ENVIO", delta: 10 },
					{ modelo_id: M, tipo: "REPOSICAO", delta: 5 },
					{ modelo_id: M, tipo: "RETIRADA", delta: -4 },
				],
			}),
		)[0];
		assert.equal(r.saidas, 11);
		assert.equal(r.disponivel, 89);
		assert.equal(r.em_consignacao, 11);
	});

	/**
	 * A peça já tinha saído de casa quando foi enviada: vendê-la na loja não
	 * tira nada do estoque de novo. Contar de novo seria contar duas vezes.
	 */
	test("venda e perda mexem só no saldo da loja", () => {
		const r = calcularEstoque(
			entrada({
				producoes: [{ modelo_id: M, quantidade: 100 }],
				movimentos: [
					{ modelo_id: M, tipo: "ENVIO", delta: 10 },
					{ modelo_id: M, tipo: "VENDA", delta: -6 },
					{ modelo_id: M, tipo: "PERDA", delta: -1 },
				],
			}),
		)[0];
		assert.equal(r.saidas, 10);
		assert.equal(r.disponivel, 90);
		assert.equal(r.em_consignacao, 3);
	});

	/**
	 * O caso mais sutil: SALDO_INICIAL registra peça que JÁ estava na loja
	 * antes do sistema existir, e que portanto nunca saiu do estoque de casa.
	 * Contá-lo como saída abriria um buraco do tamanho da implantação.
	 */
	test("saldo inicial não tira nada de casa", () => {
		const r = calcularEstoque(
			entrada({
				producoes: [{ modelo_id: M, quantidade: 100 }],
				movimentos: [{ modelo_id: M, tipo: "SALDO_INICIAL", delta: 8 }],
			}),
		)[0];
		assert.equal(r.saidas, 0);
		assert.equal(r.disponivel, 100);
		assert.equal(r.em_consignacao, 8);
	});

	test("ajuste corrige a loja sem mexer em casa", () => {
		const r = calcularEstoque(
			entrada({
				producoes: [{ modelo_id: M, quantidade: 50 }],
				movimentos: [
					{ modelo_id: M, tipo: "ENVIO", delta: 10 },
					{ modelo_id: M, tipo: "AJUSTE", delta: -2 },
				],
			}),
		)[0];
		assert.equal(r.saidas, 10);
		assert.equal(r.em_consignacao, 8);
	});

	/**
	 * Durante a migração os dois modelos convivem. Quem carrega os dados
	 * descarta de `envioItens` os envios já convertidos; aqui se prova que,
	 * somados, os dois dão o mesmo número que o antigo dava sozinho.
	 */
	test("envio antigo e livro somam sem dobrar", () => {
		const soAntigo = calcularEstoque(
			entrada({
				producoes: [{ modelo_id: M, quantidade: 100 }],
				envioItens: [
					{
						modelo_id: M,
						qtd_enviada: 10,
						qtd_vendida: 0,
						qtd_devolvida: 0,
						envio_status: "ABERTO",
					},
					{
						modelo_id: M,
						qtd_enviada: 6,
						qtd_vendida: 0,
						qtd_devolvida: 0,
						envio_status: "ABERTO",
					},
				],
			}),
		)[0];

		// O mesmo cenário com um dos envios já convertido.
		const misto = calcularEstoque(
			entrada({
				producoes: [{ modelo_id: M, quantidade: 100 }],
				envioItens: [
					{
						modelo_id: M,
						qtd_enviada: 6,
						qtd_vendida: 0,
						qtd_devolvida: 0,
						envio_status: "ABERTO",
					},
				],
				movimentos: [{ modelo_id: M, tipo: "ENVIO", delta: 10 }],
			}),
		)[0];

		assert.equal(misto.disponivel, soAntigo.disponivel);
		assert.equal(misto.em_consignacao, soAntigo.em_consignacao);
	});

	test("sem livro, nada muda", () => {
		const semCampo = calcularEstoque(
			entrada({ producoes: [{ modelo_id: M, quantidade: 20 }] }),
		)[0];
		const comVazio = calcularEstoque(
			entrada({ producoes: [{ modelo_id: M, quantidade: 20 }], movimentos: [] }),
		)[0];
		assert.deepEqual(semCampo, comVazio);
	});

	test("o disponível leve conhece o livro também", () => {
		const mapa = calcularDisponivelPorModelo({
			producoes: [{ modelo_id: M, quantidade: 30 }],
			envioItens: [],
			vendaDiretaItens: [],
			movimentos: [{ modelo_id: M, tipo: "ENVIO", delta: 12 }],
		});
		assert.equal(mapa.get(M), 18);
	});
});
