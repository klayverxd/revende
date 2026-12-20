import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
	faltasDoProduto,
	prontoParaOSite,
	resumoDeCompletude,
	urgenciaDoProduto,
	type ProdutoParaCompletude,
} from "@/modules/vitrine/completude";

/** Um produto completo. Cada teste estraga só o campo que está examinando. */
function completo(ajustes: Partial<ProdutoParaCompletude> = {}): ProdutoParaCompletude {
	return {
		foto_url: "https://exemplo/foto.jpg",
		preco: 45,
		precoPromo: null,
		categoria_id: "11111111-1111-1111-1111-111111111111",
		descricao_site: "Uma árvore de Natal impressa em 3D.",
		prazo_producao: "3 dias",
		medidas: "18 cm de altura",
		tags: ["22222222-2222-2222-2222-222222222222"],
		custo: 12,
		vitrine_visivel: true,
		...ajustes,
	};
}

function campos(p: ProdutoParaCompletude): string[] {
	return faltasDoProduto(p).map(f => f.campo);
}

describe("faltas do produto", () => {
	test("produto completo não tem falta nenhuma", () => {
		assert.deepEqual(campos(completo()), []);
		assert.equal(prontoParaOSite(completo()), true);
	});

	test("o que impede de ir ao ar: foto e categoria", () => {
		assert.deepEqual(campos(completo({ foto_url: null })), ["foto"]);
		assert.deepEqual(campos(completo({ categoria_id: null })), ["categoria"]);

		for (const p of [
			completo({ foto_url: null }),
			completo({ categoria_id: null }),
		]) {
			assert.equal(prontoParaOSite(p), false);
		}
	});

	test("sem preço vai ao ar sob consulta, mas vende menos (040)", () => {
		const p = completo({ preco: null, precoPromo: null });
		assert.deepEqual(campos(p), ["preco"]);
		assert.equal(faltasDoProduto(p)[0]?.gravidade, "PREJUDICA");
		assert.equal(prontoParaOSite(p), true);
	});

	test("promoção sozinha já é preço", () => {
		assert.deepEqual(campos(completo({ preco: null, precoPromo: 39 })), []);
	});

	test("texto em branco conta como ausente", () => {
		// O formulário grava "" quando o campo é esvaziado, e "   " quando alguém
		// digita só espaço. Os dois são tão vazios quanto NULL.
		assert.deepEqual(campos(completo({ descricao_site: "" })), ["descricao_site"]);
		assert.deepEqual(campos(completo({ medidas: "   " })), ["medidas"]);
		assert.deepEqual(campos(completo({ foto_url: "" })), ["foto"]);
	});

	test("o que só prejudica: descrição, tags, medidas e prazo", () => {
		const p = completo({
			descricao_site: null,
			tags: [],
			medidas: null,
			prazo_producao: null,
		});
		assert.deepEqual(campos(p), ["descricao_site", "tags", "medidas", "prazo_producao"]);
		// Nenhuma delas impede: o produto pode ir ao ar assim.
		assert.equal(prontoParaOSite(p), true);
	});

	test("custo zero é custo ausente, não custo de graça", () => {
		assert.deepEqual(campos(completo({ custo: null })), ["custo"]);
		assert.deepEqual(campos(completo({ custo: 0 })), ["custo"]);
		assert.deepEqual(campos(completo({ custo: 0.01 })), []);
	});

	test("a ordem é estável e vai do mais grave para o menos", () => {
		const p = completo({
			foto_url: null,
			categoria_id: null,
			descricao_site: null,
			custo: null,
		});
		const g = faltasDoProduto(p).map(f => f.gravidade);
		assert.deepEqual(g, ["IMPEDE", "IMPEDE", "PREJUDICA", "INTERNO"]);
		// Duas chamadas seguidas dão exatamente a mesma lista.
		assert.deepEqual(campos(p), campos(p));
	});

	test("toda falta explica a consequência", () => {
		const p = completo({
			preco: null,
			precoPromo: null,
			foto_url: null,
			categoria_id: null,
			descricao_site: null,
			tags: [],
			medidas: null,
			prazo_producao: null,
			custo: null,
		});
		assert.equal(faltasDoProduto(p).length, 8);
		for (const f of faltasDoProduto(p)) {
			assert.ok(f.rotulo.length > 0, `${f.campo} sem rótulo`);
			assert.ok(f.porque.length > 10, `${f.campo} sem explicação`);
		}
	});
});

describe("urgência", () => {
	test("no site com falta que impede é o pior caso", () => {
		const p = completo({ vitrine_visivel: true, foto_url: null });
		assert.equal(urgenciaDoProduto(p), "NO_AR_QUEBRADO");
	});

	test("fora do site e sem nada que impeça é um clique", () => {
		// É o caso que a versão antiga não enxergava: o filtro só olhava
		// produto JÁ visível, e este nunca aparecia.
		const p = completo({ vitrine_visivel: false });
		assert.equal(urgenciaDoProduto(p), "QUASE_LA");
	});

	test("fora do site, com descrição faltando, ainda é um clique", () => {
		const p = completo({ vitrine_visivel: false, descricao_site: null, medidas: null });
		assert.equal(urgenciaDoProduto(p), "QUASE_LA");
	});

	test("fora do site e sem foto é o que a carga em lote produz", () => {
		const p = completo({ vitrine_visivel: false, foto_url: null, categoria_id: null });
		assert.equal(urgenciaDoProduto(p), "A_COMPLETAR");
	});

	test("no site, inteiro, mas sem descrição: vende menos", () => {
		const p = completo({ vitrine_visivel: true, descricao_site: null });
		assert.equal(urgenciaDoProduto(p), "A_COMPLETAR");
	});

	test("no site, só sem custo: o site não liga, a margem sim", () => {
		const p = completo({ vitrine_visivel: true, custo: null });
		assert.equal(urgenciaDoProduto(p), "SO_INTERNO");
	});

	test("completo e no site é PRONTO; completo e desligado é um clique", () => {
		assert.equal(urgenciaDoProduto(completo({ vitrine_visivel: true })), "PRONTO");
		assert.equal(urgenciaDoProduto(completo({ vitrine_visivel: false })), "QUASE_LA");
	});
});

describe("resumo", () => {
	test("conta cada produto uma vez só", () => {
		const r = resumoDeCompletude([
			completo({ vitrine_visivel: true, foto_url: null }), // no ar quebrado
			completo({ vitrine_visivel: false }), // quase lá
			completo({ vitrine_visivel: false, categoria_id: null }), // a completar
			completo({ vitrine_visivel: true, custo: null }), // só interno
			completo({ vitrine_visivel: true }), // pronto
		]);
		assert.deepEqual(r, {
			noArQuebrado: 1,
			quaseLa: 1,
			aCompletar: 1,
			soInterno: 1,
			pronto: 1,
			total: 5,
		});
		assert.equal(
			r.noArQuebrado + r.quaseLa + r.aCompletar + r.soInterno + r.pronto,
			r.total,
		);
	});

	test("lista vazia não quebra", () => {
		assert.equal(resumoDeCompletude([]).total, 0);
	});
});
