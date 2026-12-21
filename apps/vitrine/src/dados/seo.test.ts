import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { dadosDaLoja, dadosDoProduto, DISPONIBILIDADE_SCHEMA, paraScript } from "./seo";
import { DISPONIBILIDADES, type Produto } from "./loja";

const SITE = new URL("https://imprimimos3d.com.br");

const produto = (extra: Partial<Produto> = {}): Produto => ({
	id: "arvore-de-natal",
	nome: "Árvore de Natal",
	categoria: "decoracao",
	ocasioes: [],
	temas: [],
	personalizavel: true,
	disponibilidade: "SOB_ENCOMENDA",
	preco: null,
	precoDe: null,
	cores: [],
	descricao: "Os nomes da família em forma de árvore.",
	prazo: "",
	medidas: "",
	destaque: false,
	atacado: false,
	forma: "",
	fotos: ["https://x.supabase.co/storage/v1/object/public/produto-fotos/a.webp", "/produtos/b.jpg"],
	...extra,
});

const tipos = (d: { "@graph": { "@type": string }[] }) => d["@graph"].map(b => b["@type"]);

describe("a loja para o Google", () => {
	const loja = dadosDaLoja({
		site: SITE,
		nome: "Imprimimos 3D",
		apelidos: ["Imprimimos"],
		descricao: "Impressão 3D.",
		logo: "/marca/logo.png",
		perfis: ["https://www.instagram.com/impri.mimos3d/"],
	});
	const [org, site] = loja["@graph"];

	test("empresa e site, ligados pelo id", () => {
		assert.deepEqual(tipos(loja), ["Organization", "WebSite"]);
		assert.equal(site.publisher?.["@id"], org["@id"]);
	});

	test("logo com endereço completo, e o Instagram como a mesma empresa", () => {
		assert.equal(org.logo, "https://imprimimos3d.com.br/marca/logo.png");
		assert.deepEqual(org.sameAs, ["https://www.instagram.com/impri.mimos3d/"]);
	});
});

describe("o produto para o Google", () => {
	const categoria = { id: "decoracao", nome: "Decoração" };

	test("sem preço, só o caminho: um Product sem oferta é item inválido no Search Console", () => {
		assert.deepEqual(tipos(dadosDoProduto(SITE, "Imprimimos 3D", produto(), categoria)), ["BreadcrumbList"]);
	});

	test("com preço, o Product entra com a oferta em reais", () => {
		const d = dadosDoProduto(SITE, "Imprimimos 3D", produto({ preco: 39.9 }), categoria);
		assert.deepEqual(tipos(d), ["BreadcrumbList", "Product"]);
		const p = d["@graph"][1] as unknown as { offers: { price: string; priceCurrency: string }; image: string[] };
		assert.equal(p.offers.price, "39.90");
		assert.equal(p.offers.priceCurrency, "BRL");
		// A foto do banco fica como está; a do próprio site ganha o domínio.
		assert.deepEqual(p.image, [
			"https://x.supabase.co/storage/v1/object/public/produto-fotos/a.webp",
			"https://imprimimos3d.com.br/produtos/b.jpg",
		]);
	});

	test("o caminho termina no produto, sem link para a própria página", () => {
		const trilha = dadosDoProduto(SITE, "Imprimimos 3D", produto(), categoria)["@graph"][0] as unknown as {
			itemListElement: { name: string; item?: string; position: number }[];
		};
		assert.deepEqual(
			trilha.itemListElement.map(i => [i.position, i.name, i.item ?? null]),
			[
				[1, "Início", "https://imprimimos3d.com.br/"],
				[2, "Produtos", "https://imprimimos3d.com.br/produtos"],
				[3, "Decoração", "https://imprimimos3d.com.br/produtos?categoria=decoracao"],
				[4, "Árvore de Natal", null],
			],
		);
	});

	test("produto sem categoria pula o degrau dela", () => {
		const trilha = dadosDoProduto(SITE, "Imprimimos 3D", produto(), null)["@graph"][0] as unknown as {
			itemListElement: unknown[];
		};
		assert.equal(trilha.itemListElement.length, 3);
	});

	test("todo estado de entrega tem tradução, e nenhum diz fora de estoque", () => {
		for (const d of DISPONIBILIDADES) {
			assert.match(DISPONIBILIDADE_SCHEMA[d], /^https:\/\/schema\.org\/(InStock|MadeToOrder)$/);
		}
	});
});

describe("o JSON dentro do <script>", () => {
	test("uma descrição com </script> não fecha a tag", () => {
		const texto = paraScript({ d: 'oi </script><script>alert("x")</script> & tchau' });
		assert.ok(!texto.includes("<"));
		assert.ok(!texto.includes(">"));
		assert.deepEqual(JSON.parse(texto), { d: 'oi </script><script>alert("x")</script> & tchau' });
	});
});
