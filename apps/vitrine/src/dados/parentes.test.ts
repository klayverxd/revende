import { test, describe } from "node:test";
import assert from "node:assert/strict";
import type { Produto } from "./loja";
import { MAXIMO_COMBINAM, MAXIMO_MODELOS, nomeBase, parentes } from "./parentes";

function produto(id: string, extra: Partial<Produto> = {}): Produto {
	return {
		id,
		nome: id,
		categoria: "",
		ocasioes: [],
		temas: [],
		personalizavel: false,
		disponibilidade: "SOB_ENCOMENDA",
		preco: 10,
		precoDe: null,
		cores: [],
		descricao: "",
		prazo: "",
		medidas: "",
		destaque: false,
		atacado: false,
		forma: "",
		...extra,
	};
}

const ids = (l: Produto[]) => l.map(p => p.id);

describe("nomeBase", () => {
	test("corta no travessão, sem acento e sem caixa", () => {
		assert.equal(nomeBase("Presépio — Sagrada Família"), "presepio");
	});

	test("aceita meia-risca e hífen, que é o que o teclado do celular dá", () => {
		assert.equal(nomeBase("Presépio – completo"), "presepio");
		assert.equal(nomeBase("Presépio - de parede"), "presepio");
	});

	test("hífen sem espaço é parte da palavra, não separador", () => {
		assert.equal(nomeBase("Porta-retrato de batizado"), "porta-retrato de batizado");
	});

	test("sem separador, o nome inteiro é a base", () => {
		assert.equal(nomeBase("Terço de São Bento"), "terco de sao bento");
	});

	test("corta só no primeiro separador", () => {
		assert.equal(nomeBase("Kit de Natal — árvore — dourado"), "kit de natal");
	});
});

describe("parentes", () => {
	const religioso = { categoria: "religioso" };
	const natal = { ocasioes: ["natal"] };

	test("os outros presépios vêm como modelos, mesmo longe na ordem alfabética", () => {
		const atual = produto("p1", { nome: "Presépio — Sagrada Família", ...religioso, ...natal });
		const lista = [
			produto("anjo", { nome: "Anjo da guarda", ...religioso }),
			produto("biblia", { nome: "Bíblia de mesa", ...religioso }),
			produto("cruz", { nome: "Cruz de parede", ...religioso }),
			produto("divino", { nome: "Divino Espírito Santo", ...religioso }),
			atual,
			produto("p2", { nome: "Presépio — completo", ...religioso, ...natal }),
			produto("p3", { nome: "Presépio - de parede", ...religioso }),
		];
		const r = parentes(lista, atual);
		assert.deepEqual(ids(r.modelos), ["p2", "p3"]);
		assert.ok(!r.combinam.some(p => p.id.startsWith("p")), "irmão não repete na outra lista");
	});

	test("o próprio produto nunca é parente dele mesmo", () => {
		const atual = produto("p1", { nome: "Presépio — A", ...religioso });
		const r = parentes([atual, produto("p2", { nome: "Presépio — B" })], atual);
		assert.deepEqual(ids(r.modelos), ["p2"]);
		assert.deepEqual(ids(r.combinam), []);
	});

	test("o kit encontra as peças avulsas pela ocasião, mesmo em outra categoria", () => {
		const kit = produto("kit", { nome: "Kit de Natal — bandeja, árvore e Sagrada Família", categoria: "decoracao", ...natal });
		const lista = [
			kit,
			produto("arvore", { nome: "Árvore de Natal — vazada", categoria: "decoracao", ...natal }),
			produto("familia", { nome: "Sagrada Família — pequena", ...religioso, ...natal }),
			produto("vaso", { nome: "Vaso espiral", categoria: "decoracao" }),
			produto("chaveiro", { nome: "Chaveiro de time", categoria: "geek" }),
		];
		const r = parentes(lista, kit);
		// árvore: categoria + ocasião (4); família: ocasião (2); vaso: categoria (2).
		assert.deepEqual(ids(r.combinam), ["arvore", "familia", "vaso"]);
		assert.ok(!ids(r.combinam).includes("chaveiro"), "sem nada em comum, não aparece");
	});

	test("no empate, vale a ordem do catálogo", () => {
		const atual = produto("x", { ...religioso });
		const lista = [atual, produto("b", religioso), produto("a", religioso), produto("c", religioso)];
		assert.deepEqual(ids(parentes(lista, atual).combinam), ["b", "a", "c"]);
	});

	test("produto sem categoria não vira parente de outro sem categoria", () => {
		const atual = produto("x");
		const r = parentes([atual, produto("y"), produto("z")], atual);
		assert.deepEqual(r, { modelos: [], combinam: [] });
	});

	test("tema conta, mas menos que categoria e ocasião", () => {
		const atual = produto("x", { ...religioso, temas: ["anime"] });
		const lista = [
			atual,
			produto("tema", { temas: ["anime"] }),
			produto("cat", religioso),
		];
		assert.deepEqual(ids(parentes(lista, atual).combinam), ["cat", "tema"]);
	});

	test("as duas listas têm teto", () => {
		const atual = produto("base", { nome: "Presépio — 0", ...religioso });
		const lista = [atual];
		for (let i = 1; i <= 12; i++) lista.push(produto(`m${i}`, { nome: `Presépio — ${i}` }));
		for (let i = 1; i <= 12; i++) lista.push(produto(`c${i}`, { nome: `Outro ${i}`, ...religioso }));
		const r = parentes(lista, atual);
		assert.equal(r.modelos.length, MAXIMO_MODELOS);
		assert.equal(r.combinam.length, MAXIMO_COMBINAM);
	});
});
