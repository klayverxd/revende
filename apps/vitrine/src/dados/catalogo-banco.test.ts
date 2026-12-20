import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
	montarCatalogo,
	produtoDaLinha,
	MAXIMO_NA_SECAO,
	MAXIMO_NO_HEROI,
	type LinhaProduto,
	type LinhaSecao,
	type LinhasDoBanco,
} from "./catalogo-banco";
import { buscar, filtrar, FILTRO_VAZIO, produtosDoHeroi } from "./loja";
import { nichosComCapa } from "./nichos";

function linha(slug: string, extra: Partial<LinhaProduto> = {}): LinhaProduto {
	return {
		slug,
		nome: slug,
		descricao: null,
		disponibilidade: "SOB_ENCOMENDA",
		personalizavel: false,
		destaque: false,
		atacado: false,
		prazo: null,
		medidas: null,
		forma: null,
		foto_url: null,
		categoria: "religioso",
		preco: 10,
		preco_de: null,
		ocasioes: [],
		temas: [],
		...extra,
	};
}

function secao(id: string, extra: Partial<LinhaSecao> = {}): LinhaSecao {
	return {
		secao_id: id,
		titulo: id,
		subtitulo: null,
		chamada: "Ver",
		tema: "neutro",
		ordem: 0,
		filtro_categoria: null,
		filtro_tag: null,
		filtro_tag_tipo: null,
		filtro_disponibilidade: null,
		filtro_personalizavel: null,
		produtos: [],
		...extra,
	};
}

const VAZIO: LinhasDoBanco = { produtos: [], secoes: [], categorias: [], tags: [] };

describe("um produto do banco", () => {
	test("o slug vira o id e a foto vira a primeira (e única) da lista", () => {
		const p = produtoDaLinha(
			linha("terco", { foto_url: "https://x.supabase.co/storage/v1/object/public/produto-fotos/a/foto.webp" }),
		);
		assert.equal(p?.id, "terco");
		assert.deepEqual(p?.fotos, ["https://x.supabase.co/storage/v1/object/public/produto-fotos/a/foto.webp"]);
		assert.deepEqual(p?.cores, []);
	});

	test("a galeria vem em ordem, sem vazio nem repetida", () => {
		const p = produtoDaLinha(linha("kit", { foto_url: "https://a/capa.webp" }), [
			"https://a/capa.webp",
			" ",
			null,
			"https://a/lado.webp",
			"https://a/capa.webp",
		]);
		assert.deepEqual(p?.fotos, ["https://a/capa.webp", "https://a/lado.webp"]);
	});

	test("sem galeria, a capa sozinha", () => {
		assert.deepEqual(produtoDaLinha(linha("a", { foto_url: "https://a/capa.webp" }), [])?.fotos, [
			"https://a/capa.webp",
		]);
	});

	test("sem foto, não há lista de fotos — o cartão desenha a peça", () => {
		assert.equal(produtoDaLinha(linha("a"))?.fotos, undefined);
		assert.equal(produtoDaLinha(linha("a", { foto_url: "  " }))?.fotos, undefined);
	});

	test("texto nulo vira vazio, nunca 'null' na tela", () => {
		const p = produtoDaLinha(linha("a"));
		assert.equal(p?.descricao, "");
		assert.equal(p?.prazo, "");
		assert.equal(p?.medidas, "");
		assert.equal(p?.forma, "");
	});

	test("o numeric que chega como texto vira número", () => {
		assert.equal(produtoDaLinha(linha("a", { preco: "12.50" }))?.preco, 12.5);
	});

	test("sem preço que preste, o produto entra sob consulta", () => {
		assert.equal(produtoDaLinha(linha("a", { preco: null }))?.preco, null);
		assert.equal(produtoDaLinha(linha("a", { preco: "abc" }))?.preco, null);
		assert.equal(produtoDaLinha(linha("a", { preco: 0 }))?.preco, null);
		// Preço "de" sem preço "por" não é promoção.
		assert.equal(produtoDaLinha(linha("a", { preco: null, preco_de: 15 }))?.precoDe, null);
	});

	test("sem endereço o produto não entra", () => {
		assert.equal(produtoDaLinha(linha("a", { slug: "" })), null);
	});

	test("o preço de só conta quando é maior que o preço", () => {
		assert.equal(produtoDaLinha(linha("a", { preco: 10, preco_de: 15 }))?.precoDe, 15);
		assert.equal(produtoDaLinha(linha("a", { preco: 10, preco_de: 8 }))?.precoDe, null);
		assert.equal(produtoDaLinha(linha("a", { preco: 10, preco_de: 10 }))?.precoDe, null);
	});

	test("estado de entrega desconhecido vira sob encomenda, o que promete menos", () => {
		assert.equal(produtoDaLinha(linha("a", { disponibilidade: "ESGOTADO" }))?.disponibilidade, "SOB_ENCOMENDA");
		assert.equal(produtoDaLinha(linha("a", { disponibilidade: "PRONTA_ENTREGA" }))?.disponibilidade, "PRONTA_ENTREGA");
	});

	test("ocasiões e temas nulos viram listas vazias", () => {
		const p = produtoDaLinha(linha("a", { ocasioes: null, temas: null }));
		assert.deepEqual(p?.ocasioes, []);
		assert.deepEqual(p?.temas, []);
	});
});

describe("o catálogo montado", () => {
	test("categorias e tags saem na ordem do cadastro, e as tags se separam por tipo", () => {
		const c = montarCatalogo({
			...VAZIO,
			produtos: [linha("bola", { categoria: "pet" }), linha("terco", { categoria: "religioso" })],
			categorias: [
				{ slug: "pet", nome: "Pet", resumo: null, ordem: 2 },
				{ slug: "religioso", nome: "Religioso", resumo: "Fé", ordem: 1 },
			],
			tags: [
				{ slug: "geek", nome: "Geek", tipo: "TEMA", ordem: 1 },
				{ slug: "natal", nome: "Natal", tipo: "OCASIAO", ordem: 2 },
				{ slug: "comunhao", nome: "Primeira comunhão", tipo: "OCASIAO", ordem: 1 },
			],
		});
		assert.deepEqual(c.categorias.map(x => x.id), ["religioso", "pet"]);
		assert.equal(c.categorias[1]?.resumo, "");
		assert.deepEqual(c.ocasioes.map(x => x.id), ["comunhao", "natal"]);
		assert.deepEqual(c.temasProduto.map(x => x.id), ["geek"]);
	});

	test("categoria sem produto no site fica fora do menu", () => {
		const c = montarCatalogo({
			...VAZIO,
			produtos: [linha("terco", { categoria: "religioso" })],
			categorias: [
				{ slug: "religioso", nome: "Religioso", resumo: null, ordem: 1 },
				{ slug: "geek", nome: "Geek", resumo: null, ordem: 2 },
			],
		});
		assert.deepEqual(c.categorias.map(x => x.id), ["religioso"]);
	});

	test("o herói são os destaques com foto, no máximo seis", () => {
		const foto = "https://x.supabase.co/f.webp";
		const c = montarCatalogo({
			...VAZIO,
			produtos: [
				linha("sem-foto", { destaque: true }),
				linha("comum", { foto_url: foto }),
				...Array.from({ length: 8 }, (_, i) => linha(`d${i}`, { destaque: true, foto_url: foto })),
			],
		});
		assert.equal(c.heroi.length, MAXIMO_NO_HEROI);
		assert.ok(!c.heroi.includes("sem-foto"));
		assert.ok(!c.heroi.includes("comum"));
		assert.equal(produtosDoHeroi(c).length, MAXIMO_NO_HEROI);
	});

	test("a seção leva o filtro da tag pelo tipo dela", () => {
		const c = montarCatalogo({
			...VAZIO,
			secoes: [
				secao("a", { filtro_tag: "natal", filtro_tag_tipo: "OCASIAO", ordem: 2 }),
				secao("b", { filtro_tag: "fe", filtro_tag_tipo: "TEMA", ordem: 1 }),
				secao("c", { filtro_categoria: "religioso", filtro_personalizavel: true, ordem: 3 }),
			],
		});
		assert.deepEqual(c.secoes.map(s => s.id), ["b", "a", "c"]);
		assert.deepEqual(c.secoes[0]?.filtro, { tema: "fe" });
		assert.deepEqual(c.secoes[1]?.filtro, { ocasiao: "natal" });
		assert.deepEqual(c.secoes[2]?.filtro, { categoria: "religioso", personalizavel: true });
	});

	test("tema de seção inventado cai no neutro", () => {
		const c = montarCatalogo({ ...VAZIO, secoes: [secao("a", { tema: "carnaval" }), secao("b", { tema: "natal" })] });
		assert.deepEqual(c.secoes.map(s => s.tema), ["neutro", "natal"]);
	});

	test("as peças escolhidas à mão valem, na ordem, e as que saíram do site somem", () => {
		const c = montarCatalogo({
			...VAZIO,
			produtos: [linha("a"), linha("b")],
			secoes: [secao("s", { produtos: ["b", "fora-do-site", "a"], filtro_tag: "natal", filtro_tag_tipo: "OCASIAO" })],
		});
		assert.deepEqual(c.secoes[0]?.produtos, ["b", "a"]);
	});

	test("seção sem peça escolhida puxa as do filtro dela", () => {
		const c = montarCatalogo({
			...VAZIO,
			produtos: [
				linha("arvore", { ocasioes: ["natal"] }),
				linha("terco", { ocasioes: ["comunhao"] }),
				...Array.from({ length: 20 }, (_, i) => linha(`bola${i}`, { ocasioes: ["natal"] })),
			],
			secoes: [secao("natal", { filtro_tag: "natal", filtro_tag_tipo: "OCASIAO" })],
		});
		const ids = c.secoes[0]?.produtos ?? [];
		assert.equal(ids.length, MAXIMO_NA_SECAO);
		assert.ok(!ids.includes("terco"));
	});

	test("seção sem peça e sem filtro fica vazia — e some da home", () => {
		const c = montarCatalogo({ ...VAZIO, produtos: [linha("a")], secoes: [secao("s")] });
		assert.deepEqual(c.secoes[0]?.produtos, []);
	});
});

describe("a busca usa os nomes do catálogo que chegou", () => {
	const c = montarCatalogo({
		...VAZIO,
		produtos: [linha("terco", { nome: "Terço", ocasioes: ["comunhao"] }), linha("bola", { nome: "Bola", categoria: "pet" })],
		categorias: [
			{ slug: "religioso", nome: "Religioso", resumo: null, ordem: 1 },
			{ slug: "pet", nome: "Pet", resumo: null, ordem: 2 },
		],
		tags: [{ slug: "comunhao", nome: "Primeira comunhão", tipo: "OCASIAO", ordem: 1 }],
	});

	test("acha pelo nome da ocasião, sem acento", () => {
		assert.deepEqual(buscar(c.produtos, "comunhao", c).map(p => p.id), ["terco"]);
	});

	test("acha pelo nome da categoria", () => {
		assert.deepEqual(filtrar(c.produtos, { ...FILTRO_VAZIO, termo: "pet" }, c).map(p => p.id), ["bola"]);
	});
});

describe("a galeria (fotos_publicas, migration 037)", () => {
	test("junta pelo slug, e cada produto fica com a sua", () => {
		const c = montarCatalogo({
			...VAZIO,
			produtos: [
				linha("kit", { foto_url: "https://a/kit-capa.webp" }),
				linha("terco", { foto_url: "https://a/terco.webp" }),
			],
			fotos: [{ slug: "kit", fotos: ["https://a/kit-capa.webp", "https://a/kit-lado.webp"] }],
		});
		const porId = new Map(c.produtos.map(p => [p.id, p.fotos]));
		assert.deepEqual(porId.get("kit"), ["https://a/kit-capa.webp", "https://a/kit-lado.webp"]);
		assert.deepEqual(porId.get("terco"), ["https://a/terco.webp"]);
	});

	test("sem a view (antes da 037), o catálogo sai igual, só com a capa", () => {
		const c = montarCatalogo({ ...VAZIO, produtos: [linha("kit", { foto_url: "https://a/kit-capa.webp" })] });
		assert.deepEqual(c.produtos[0]?.fotos, ["https://a/kit-capa.webp"]);
	});

	test("galeria com fotos nulas não apaga a capa", () => {
		const c = montarCatalogo({
			...VAZIO,
			produtos: [linha("kit", { foto_url: "https://a/kit-capa.webp" })],
			fotos: [{ slug: "kit", fotos: null }],
		});
		assert.deepEqual(c.produtos[0]?.fotos, ["https://a/kit-capa.webp"]);
	});
});

describe("a foto do nicho (capas_publicas, migration 041)", () => {
	const religioso = { slug: "religioso", nome: "Religioso", resumo: null, ordem: 1 };
	const produtos = [
		linha("terco", { destaque: true, foto_url: "https://a/terco.webp" }),
		linha("presepio", { foto_url: "https://a/presepio.webp" }),
	];

	test("a escolha do sistema vence o destaque", () => {
		const c = montarCatalogo({
			...VAZIO,
			produtos,
			categorias: [religioso],
			capas: [{ categoria: "religioso", produto: "presepio" }],
		});
		assert.equal(c.categorias[0]?.capa, "presepio");
		assert.equal(nichosComCapa(c)[0]?.capa.id, "presepio");
	});

	test("sem escolha (ou sem a 041), o nicho escolhe sozinho: o destaque com foto", () => {
		const c = montarCatalogo({ ...VAZIO, produtos, categorias: [religioso] });
		assert.equal(c.categorias[0]?.capa, undefined);
		assert.equal(nichosComCapa(c)[0]?.capa.id, "terco");
	});

	test("escolha de um produto que não está no nicho cai no automático", () => {
		const c = montarCatalogo({
			...VAZIO,
			produtos,
			categorias: [religioso],
			capas: [{ categoria: "religioso", produto: "nao-existe" }],
		});
		assert.equal(nichosComCapa(c)[0]?.capa.id, "terco");
	});
});
