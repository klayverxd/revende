import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import {
	DISPONIBILIDADES,
	ordemAoMover,
	ordemEntre,
	paraSlug,
	PASSO_ORDEM,
	precisaRenumerar,
	renumerar,
	slugUnico,
	slugValido,
	TEMAS_SAZONAIS,
} from "@/modules/vitrine/estrutura";

describe("slug", () => {
	test("tira acento, caixa e pontuação", () => {
		assert.equal(paraSlug("Decoração"), "decoracao");
		assert.equal(paraSlug("Carimbos & Cortadores"), "carimbos-cortadores");
		assert.equal(paraSlug("Miniaturas e colecionáveis"), "miniaturas-e-colecionaveis");
	});

	test("nunca começa nem termina com hífen", () => {
		assert.equal(paraSlug("  -- Natal --  "), "natal");
		assert.equal(paraSlug("!!!"), "");
	});

	test("nunca produz dois hífens seguidos", () => {
		assert.equal(paraSlug("Dia  das   Crianças"), "dia-das-criancas");
		assert.equal(paraSlug("A / B"), "a-b");
	});

	/**
	 * O CHECK do banco recusa o que esta função deixar passar, e o usuário vê
	 * o erro cru do Postgres. Então todo slug gerado precisa ser válido —
	 * menos o vazio, que a tela trata antes de gravar.
	 */
	test("tudo que sai daqui passa no CHECK do banco", () => {
		const entradas = [
			"Chaveiros",
			"Decoração",
			"Carimbos & Cortadores",
			"Dia dos Professores",
			"100% algodão",
			"peça 3D — nº 1",
			"   espaços   ",
			"ÁÉÍÓÚÃÕÇ",
			"emoji 🎄 natal",
			"a".repeat(120),
		];
		for (const entrada of entradas) {
			const slug = paraSlug(entrada);
			if (slug === "") continue;
			assert.ok(slugValido(slug), `"${entrada}" virou "${slug}", que o CHECK recusa`);
		}
	});

	test("corta em 60 sem deixar hífen no fim", () => {
		const slug = paraSlug("palavra ".repeat(20));
		assert.ok(slug.length <= 60);
		assert.ok(slugValido(slug));
	});

	test("desempata somando sufixo", () => {
		assert.equal(slugUnico("Chaveiro", []), "chaveiro");
		assert.equal(slugUnico("Chaveiro", ["chaveiro"]), "chaveiro-2");
		assert.equal(slugUnico("Chaveiro", ["chaveiro", "chaveiro-2"]), "chaveiro-3");
	});

	test("nome que vira slug vazio ganha um nome qualquer, mas válido", () => {
		assert.equal(slugUnico("???", []), "item");
		assert.ok(slugValido(slugUnico("???", ["item"])));
	});
});

describe("ordem", () => {
	test("entre dois, o ponto médio", () => {
		assert.equal(ordemEntre(100, 200), 150);
	});

	test("nas pontas, afasta um passo", () => {
		assert.equal(ordemEntre(null, 100), 100 - PASSO_ORDEM);
		assert.equal(ordemEntre(100, null), 100 + PASSO_ORDEM);
		assert.equal(ordemEntre(null, null), PASSO_ORDEM);
	});

	test("mover para o próprio lugar não gera gravação", () => {
		const lista = [{ ordem: 1000 }, { ordem: 2000 }, { ordem: 3000 }];
		assert.equal(ordemAoMover(lista, 1, 1), null);
	});

	test("índice fora da lista não gera gravação", () => {
		const lista = [{ ordem: 1000 }, { ordem: 2000 }];
		assert.equal(ordemAoMover(lista, 5, 0), null);
		assert.equal(ordemAoMover(lista, 0, 9), null);
	});

	/**
	 * Este é o caso que o cálculo ingênuo erra: ao descer um item, as posições
	 * de destino mudam porque o próprio item saiu da lista. Sem remover o item
	 * antes, mover o primeiro para a última posição o coloca em penúltimo.
	 */
	test("descer o primeiro para o fim realmente o deixa por último", () => {
		const lista = [{ ordem: 1000 }, { ordem: 2000 }, { ordem: 3000 }];
		const nova = ordemAoMover(lista, 0, 2);
		assert.ok(nova !== null);
		assert.ok(nova > 3000, `esperava depois de 3000, veio ${nova}`);
	});

	test("subir o último para o começo o deixa antes de todos", () => {
		const lista = [{ ordem: 1000 }, { ordem: 2000 }, { ordem: 3000 }];
		const nova = ordemAoMover(lista, 2, 0);
		assert.ok(nova !== null && nova < 1000);
	});

	test("mover para o meio cai entre os vizinhos certos", () => {
		const lista = [{ ordem: 1000 }, { ordem: 2000 }, { ordem: 3000 }, { ordem: 4000 }];
		const nova = ordemAoMover(lista, 3, 1);
		assert.ok(nova !== null && nova > 1000 && nova < 2000);
	});

	test("lista empatada precisa de renumeração", () => {
		assert.equal(precisaRenumerar([{ ordem: 0 }, { ordem: 0 }, { ordem: 0 }]), true);
		assert.equal(precisaRenumerar([{ ordem: 1 }, { ordem: 2 }]), false);
		assert.equal(precisaRenumerar([{ ordem: 1 }]), false);
	});

	test("renumerar separa todo mundo", () => {
		const nova = renumerar([{ ordem: 0 }, { ordem: 0 }, { ordem: 0 }]);
		assert.deepEqual(nova, [1000, 2000, 3000]);
		assert.equal(precisaRenumerar(nova.map(ordem => ({ ordem }))), false);
	});
});

describe("as três listas de disponibilidade são a mesma", () => {
	/**
	 * A mesma lista vive em três lugares que não se importam: este módulo, o
	 * CHECK da migration 025 e o catálogo da Vitrine. Divergir significa um
	 * valor que a tela oferece e o banco recusa — ou pior, que o banco aceita
	 * e o site não sabe desenhar.
	 */
	test("o CHECK da migration 025 usa exatamente esta lista", () => {
		const sql = readFileSync("supabase/migrations/025_vitrine.sql", "utf8");
		const m = sql.match(/disponibilidade\s+TEXT\s+NOT NULL\s+DEFAULT[^\n]*\n\s*CHECK \(disponibilidade IN \(([^)]+)\)\)/);
		assert.ok(m, "não achei o CHECK de disponibilidade na migration");
		const doBanco = m[1].split(",").map(s => s.trim().replace(/'/g, ""));
		assert.deepEqual(doBanco, [...DISPONIBILIDADES]);
	});

	test("a Vitrine usa exatamente esta lista", () => {
		const ts = readFileSync("apps/vitrine/src/dados/loja.ts", "utf8");
		const m = ts.match(/export const DISPONIBILIDADES: Disponibilidade\[\] = \[([^\]]+)\]/);
		assert.ok(m, "não achei DISPONIBILIDADES em apps/vitrine/src/dados/loja.ts");
		const daVitrine = m[1]
			.split(",")
			.map(s => s.trim().replace(/"/g, ""))
			.filter(Boolean);
		assert.deepEqual(daVitrine, [...DISPONIBILIDADES]);
	});

	/**
	 * Vale o CHECK da ÚLTIMA migration que o define: a 025 criou com as
	 * épocas, e a 042 trocou pela lista com os nichos.
	 */
	test("o CHECK de tema da seção usa exatamente a lista de temas", () => {
		const pasta = "supabase/migrations";
		const ultimo = readdirSync(pasta)
			.filter(nome => nome.endsWith(".sql"))
			.sort()
			.map(nome => readFileSync(`${pasta}/${nome}`, "utf8").match(/CHECK \(tema IN \(([^)]+)\)\)/))
			.filter((m): m is RegExpMatchArray => m !== null)
			.at(-1);
		assert.ok(ultimo, "não achei o CHECK de tema nas migrations");
		const doBanco = ultimo[1].split(",").map(s => s.trim().replace(/'/g, ""));
		assert.deepEqual(doBanco, [...TEMAS_SAZONAIS]);
	});

	/** Tema que o sistema oferece e o site não sabe pintar viraria azul. */
	test("a Vitrine tem exatamente os mesmos temas", () => {
		const ts = readFileSync("apps/vitrine/src/dados/tema.ts", "utf8");
		const m = ts.match(/export const TEMAS = \[([^\]]+)\] as const/);
		assert.ok(m, "não achei TEMAS em apps/vitrine/src/dados/tema.ts");
		const daVitrine = m[1]
			.split(",")
			.map(s => s.trim().replace(/"/g, ""))
			.filter(Boolean);
		assert.deepEqual(daVitrine, [...TEMAS_SAZONAIS]);
	});
});
