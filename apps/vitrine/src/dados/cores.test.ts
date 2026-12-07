import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
	comAlfa,
	deLinhas,
	etiquetasDaCor,
	indiceInicial,
	temBrilho,
	tintaCss,
	type LinhaCor,
} from "./cores";

function linha(nome: string, extra: Partial<LinhaCor> = {}): LinhaCor {
	return {
		nome,
		grupo: "Azul",
		cor_hex: "#1E63C8",
		cor_hex2: null,
		cor_hex3: null,
		ordem_grupo: 8,
		ordem_tom: 1,
		tipos: ["PLA"],
		...extra,
	};
}

describe("deLinhas", () => {
	test("ordena pela prateleira: grupo, depois tom", () => {
		const cores = deLinhas([
			linha("Preto", { grupo: "Preto", ordem_grupo: 20 }),
			linha("Azul escuro", { ordem_tom: 4 }),
			linha("Amarelo", { grupo: "Amarelo", ordem_grupo: 1 }),
			linha("Azul claro", { ordem_tom: 1 }),
		]);
		assert.deepEqual(
			cores.map(c => c.nome),
			["Amarelo", "Azul claro", "Azul escuro", "Preto"],
		);
	});

	test("linha torta é descartada, não derruba a lista", () => {
		const cores = deLinhas([
			linha("Azul"),
			null,
			"lixo",
			{ nome: "Sem cor" },
			linha("Hex errado", { cor_hex: "azul" }),
			linha("", { cor_hex: "#000000" }),
		]);
		assert.deepEqual(cores.map(c => c.nome), ["Azul"]);
	});

	test("resposta que não é lista vira lista vazia", () => {
		assert.deepEqual(deLinhas({ message: "relation does not exist" }), []);
		assert.deepEqual(deLinhas(null), []);
	});

	test("o mesmo nome duas vezes aparece uma vez só", () => {
		const cores = deLinhas([linha("Azul"), linha("azul ", { ordem_tom: 2 })]);
		assert.equal(cores.length, 1);
	});

	test("guarda as duas ou três cores de quem troca de cor, e ignora hex inválido", () => {
		const [arco] = deLinhas([
			linha("Arco-íris", { cor_hex: "#d32f2f", cor_hex2: "#F2C200", cor_hex3: "nada" }),
		]);
		assert.deepEqual(arco.tintas, ["#D32F2F", "#F2C200"]);
	});

	test("transparente e translúcido deixam ver através", () => {
		const cores = deLinhas([
			linha("Transparente", { grupo: "Transparente" }),
			linha("Branco translúcido", { grupo: "Transparente" }),
			linha("Branco", { grupo: "Branco" }),
		]);
		assert.deepEqual(
			Object.fromEntries(cores.map(c => [c.nome, c.translucida])),
			{ Transparente: true, "Branco translúcido": true, Branco: false },
		);
	});
});

describe("em palavras de cliente", () => {
	const [soBrilho, comEsem, comum, translucida] = deLinhas([
		linha("Azul royal", { tipos: ["Silk"], ordem_tom: 1 }),
		linha("Vermelho", { tipos: ["PLA", "Silk", "PETG"], ordem_tom: 2 }),
		linha("Azul", { tipos: ["PLA", "PETG"], ordem_tom: 3 }),
		linha("Branco translúcido", {
			grupo: "Transparente",
			cor_hex2: "#D8E6EE",
			tipos: ["PETG"],
			ordem_tom: 4,
		}),
	]);

	test("só brilha na amostra quem existe SÓ com brilho", () => {
		assert.equal(temBrilho(soBrilho), true);
		assert.equal(temBrilho(comEsem), false);
		assert.equal(temBrilho(comum), false);
	});

	test("nenhuma etiqueta fala em PLA, PETG ou Silk", () => {
		assert.deepEqual(etiquetasDaCor(soBrilho), ["Com brilho"]);
		assert.deepEqual(etiquetasDaCor(comEsem), ["Também com brilho"]);
		assert.deepEqual(etiquetasDaCor(comum), []);
		assert.deepEqual(etiquetasDaCor(translucida), ["Translúcida", "Mais de uma cor"]);
		for (const c of [soBrilho, comEsem, comum, translucida]) {
			assert.ok(!etiquetasDaCor(c).some(t => /PLA|PETG|Silk/i.test(t)));
		}
	});
});

describe("tinta", () => {
	test("é sempre imagem, para a folha poder empilhar brilho e xadrez", () => {
		const [liso, dupla] = deLinhas([
			linha("Azul"),
			linha("Duo", { cor_hex2: "#7B4BC4", ordem_tom: 2 }),
		]);
		assert.equal(tintaCss(liso), "linear-gradient(#1E63C8, #1E63C8)");
		assert.equal(tintaCss(dupla), "linear-gradient(160deg, #1E63C8, #7B4BC4)");
	});

	test("translúcida leva transparência", () => {
		const [t] = deLinhas([linha("Transparente", { grupo: "Transparente", cor_hex: "#D8E6EE" })]);
		assert.equal(comAlfa("#D8E6EE", 0.55), "rgb(216 230 238 / 0.55)");
		assert.match(tintaCss(t), /rgb\(216 230 238 \/ 0\.55\)/);
	});

	test("o leque abre no meio", () => {
		const cinco = deLinhas(["a", "b", "c", "d", "e"].map((n, i) => linha(n, { ordem_tom: i })));
		assert.equal(indiceInicial(cinco), 2);
		assert.equal(indiceInicial([]), 0);
	});
});

describe("a amostra de desenvolvimento", () => {
	/**
	 * `cores-desenvolvimento.json` sai da própria view, rodada sobre a
	 * planilha importada. Se a view mudar de forma e o arquivo não for gerado
	 * de novo, o servidor local mostraria um leque diferente do de produção.
	 */
	test("é uma resposta válida da view, sem perder linha", () => {
		const bruto = JSON.parse(
			readFileSync(new URL("./cores-desenvolvimento.json", import.meta.url), "utf8"),
		) as unknown[];
		const cores = deLinhas(bruto);
		assert.equal(cores.length, bruto.length);
		assert.ok(cores.every(c => c.tipos.length > 0));
	});
});
