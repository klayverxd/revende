import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { crc16, gerarPixCopiaECola, pixValido } from "@/modules/pix/brcode";

/**
 * O Pix copia e cola.
 *
 * Um tamanho errado em qualquer campo invalida o código inteiro, e o app do
 * banco só diz "QR inválido" — sem dizer onde. Daí a quantidade de teste
 * para um formato que parece simples.
 */

describe("CRC16/CCITT-FALSE", () => {
	/** Vetor canônico do algoritmo: "123456789" → 0x29B1. */
	test("o vetor canônico fecha", () => {
		assert.equal(crc16("123456789"), "29B1");
	});

	test("sempre quatro dígitos hexadecimais maiúsculos", () => {
		for (const t of ["", "a", "payload qualquer", "0".repeat(300)]) {
			assert.match(crc16(t), /^[0-9A-F]{4}$/);
		}
	});
});

describe("estrutura do payload", () => {
	const codigo = gerarPixCopiaECola({
		chave: "pix@imprimimos3d.com.br",
		nome: "Imprimimos 3D",
		cidade: "Fortaleza",
		valor: 24,
		referencia: "ACERTO123",
	});

	test("começa pelo indicador de formato", () => {
		assert.ok(codigo.startsWith("000201"));
	});

	test("declara o GUI do Pix e a chave", () => {
		assert.ok(codigo.includes("br.gov.bcb.pix"));
		assert.ok(codigo.includes("pix@imprimimos3d.com.br"));
	});

	test("moeda 986 e país BR", () => {
		assert.ok(codigo.includes("5303986"));
		assert.ok(codigo.includes("5802BR"));
	});

	test("o valor vai com duas casas", () => {
		assert.ok(codigo.includes("54052400") || codigo.includes("540524.00"));
	});

	/** O marcador `6304` entra no próprio cálculo do CRC. */
	test("o CRC do que geramos confere", () => {
		assert.equal(pixValido(codigo), true);
	});

	test("cada campo declara o tamanho certo", () => {
		// Percorre o payload inteiro lendo id+tamanho+valor; se algum tamanho
		// estiver errado, a varredura sai do lugar e não chega ao fim redondo.
		// Varre o código INTEIRO: o CRC também é um campo (`63`, tamanho 04),
		// e parar antes dele faria a conta sobrar justamente esses 4 bytes.
		let i = 0;
		while (i < codigo.length) {
			const tamanho = Number(codigo.slice(i + 2, i + 4));
			assert.ok(Number.isFinite(tamanho), `tamanho ilegível na posição ${i}`);
			i += 4 + tamanho;
		}
		assert.equal(i, codigo.length, "a soma dos campos tem de fechar com o payload");
	});
});

describe("o que o padrão não aceita", () => {
	test("acento e cedilha são removidos do nome e da cidade", () => {
		const codigo = gerarPixCopiaECola({
			chave: "chave",
			nome: "Imprimimos Três Dê",
			cidade: "São Paulo",
		});
		assert.ok(codigo.includes("IMPRIMIMOS TRES DE"));
		assert.ok(codigo.includes("SAO PAULO"));
		assert.equal(pixValido(codigo), true);
	});

	test("hífen na referência é descartado", () => {
		const codigo = gerarPixCopiaECola({
			chave: "chave",
			nome: "Loja",
			cidade: "Fortaleza",
			referencia: "ACERTO-2026-03",
		});
		assert.ok(codigo.includes("ACERTO202603"));
		assert.equal(pixValido(codigo), true);
	});

	test("nome longo é cortado em 25, cidade em 15", () => {
		const codigo = gerarPixCopiaECola({
			chave: "chave",
			nome: "N".repeat(60),
			cidade: "C".repeat(40),
		});
		assert.ok(codigo.includes(`5925${"N".repeat(25)}`));
		assert.ok(codigo.includes(`6015${"C".repeat(15)}`));
		assert.equal(pixValido(codigo), true);
	});

	test("sem referência vai o padrão ***", () => {
		const codigo = gerarPixCopiaECola({ chave: "chave", nome: "Loja", cidade: "Fortaleza" });
		assert.ok(codigo.includes("62070503***"));
	});
});

describe("valor livre", () => {
	test("sem valor, o campo 54 não aparece — quem paga digita quanto quer", () => {
		const codigo = gerarPixCopiaECola({ chave: "chave", nome: "Loja", cidade: "Fortaleza" });
		assert.equal(codigo.includes("5303986540"), false);
		assert.equal(pixValido(codigo), true);
	});

	test("valor zero também é código livre", () => {
		const codigo = gerarPixCopiaECola({ chave: "c", nome: "L", cidade: "F", valor: 0 });
		assert.equal(pixValido(codigo), true);
	});

	test("centavos sobrevivem", () => {
		const codigo = gerarPixCopiaECola({ chave: "c", nome: "L", cidade: "F", valor: 1234.5 });
		assert.ok(codigo.includes("54071234.50"));
	});
});

describe("código inválido é reconhecido", () => {
	test("CRC trocado não passa", () => {
		const bom = gerarPixCopiaECola({ chave: "c", nome: "L", cidade: "F", valor: 10 });
		assert.equal(pixValido(`${bom.slice(0, -4)}0000`), false);
	});

	test("texto qualquer não passa", () => {
		assert.equal(pixValido("qualquer coisa"), false);
		assert.equal(pixValido(""), false);
	});
});
