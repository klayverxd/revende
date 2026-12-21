/**
 * O que o Google lê da loja além do texto: os dados estruturados (JSON-LD,
 * schema.org) e o endereço canônico de cada página.
 *
 * Puro de propósito: recebe o endereço do site e os dados, devolve objetos.
 * As páginas só desenham o `<script>`, pelo `DadosEstruturados`.
 *
 * - **A loja** (`dadosDaLoja`, na página inicial): diz ao Google que o site e
 *   o perfil do Instagram são a mesma empresa, com nome e logo. É o que faz
 *   a busca por "imprimimos" mostrar "Imprimimos 3D" como nome do site, com
 *   o site e o Instagram reconhecidos como uma coisa só.
 * - **O produto** (`dadosDoProduto`, na ficha): o caminho Início › Produtos ›
 *   categoria sempre, e o bloco `Product` só quando há preço. O Google pede
 *   preço, avaliação ou nota para aceitar um `Product`, e sem nenhum dos três
 *   o Search Console marca cada ficha como item inválido. O catálogo foi ao
 *   ar antes dos preços (migration 040), então o bloco aparece sozinho, ficha
 *   por ficha, conforme os preços chegam.
 */
import type { Disponibilidade, Produto } from "./loja";

export interface DadosLoja {
	/** O endereço da marca (`SITE_URL`), base de todos os links. */
	site: URL;
	nome: string;
	/** Outros nomes pelos quais procuram a loja. */
	apelidos: readonly string[];
	descricao: string;
	/** Caminho do logo no site, quadrado e com mais de 112 px. */
	logo: string;
	/** Perfis da própria loja em outros sites (o Instagram). */
	perfis: readonly string[];
}

const SCHEMA = "https://schema.org";

const absoluto = (site: URL, caminho: string) => new URL(caminho, site).toString();

/**
 * Os `@id` ligam um bloco ao outro: o vendedor da ficha aponta para a loja
 * descrita na página inicial, em vez de repeti-la em cada produto.
 */
const idDaLoja = (site: URL) => absoluto(site, "/#loja");
const idDoSite = (site: URL) => absoluto(site, "/#site");

export function dadosDaLoja(l: DadosLoja) {
	const inicio = absoluto(l.site, "/");
	return {
		"@context": SCHEMA,
		"@graph": [
			{
				"@type": "Organization",
				"@id": idDaLoja(l.site),
				name: l.nome,
				alternateName: [...l.apelidos],
				url: inicio,
				logo: absoluto(l.site, l.logo),
				description: l.descricao,
				sameAs: [...l.perfis],
			},
			{
				"@type": "WebSite",
				"@id": idDoSite(l.site),
				name: l.nome,
				alternateName: [...l.apelidos],
				url: inicio,
				inLanguage: "pt-BR",
				publisher: { "@id": idDaLoja(l.site) },
			},
		],
	};
}

/**
 * Peça pronta está em estoque. As outras duas são feitas para o pedido, e
 * o schema.org tem o termo exato (`MadeToOrder`). Nunca "fora de estoque":
 * o que acabou volta a ser impresso.
 */
export const DISPONIBILIDADE_SCHEMA: Record<Disponibilidade, string> = {
	PRONTA_ENTREGA: `${SCHEMA}/InStock`,
	EM_PRODUCAO: `${SCHEMA}/MadeToOrder`,
	SOB_ENCOMENDA: `${SCHEMA}/MadeToOrder`,
};

export function dadosDoProduto(
	site: URL,
	marca: string,
	p: Produto,
	categoria: { id: string; nome: string } | null,
) {
	const url = absoluto(site, `/produto/${p.id}`);
	const trilha = [
		{ nome: "Início", item: absoluto(site, "/") },
		{ nome: "Produtos", item: absoluto(site, "/produtos") },
		...(categoria
			? [{ nome: categoria.nome, item: absoluto(site, `/produtos?categoria=${encodeURIComponent(categoria.id)}`) }]
			: []),
		// O último degrau é a própria página, e o Google dispensa o link dele.
		{ nome: p.nome, item: null },
	];

	const migalha = {
		"@type": "BreadcrumbList",
		itemListElement: trilha.map((d, i) => ({
			"@type": "ListItem",
			position: i + 1,
			name: d.nome,
			...(d.item ? { item: d.item } : {}),
		})),
	};

	const fotos = (p.fotos ?? []).map(f => absoluto(site, f));
	const produto =
		p.preco === null
			? null
			: {
					"@type": "Product",
					"@id": `${url}#produto`,
					name: p.nome,
					description: p.descricao,
					url,
					sku: p.id,
					...(fotos.length > 0 ? { image: fotos } : {}),
					brand: { "@type": "Brand", name: marca },
					...(categoria ? { category: categoria.nome } : {}),
					offers: {
						"@type": "Offer",
						url,
						priceCurrency: "BRL",
						price: p.preco.toFixed(2),
						availability: DISPONIBILIDADE_SCHEMA[p.disponibilidade],
						itemCondition: `${SCHEMA}/NewCondition`,
						seller: { "@id": idDaLoja(site) },
					},
				};

	return { "@context": SCHEMA, "@graph": produto ? [migalha, produto] : [migalha] };
}

/**
 * O JSON pronto para ir dentro de `<script>`. A descrição vem do banco, e um
 * `</script>` escrito nela fecharia a tag e viraria HTML na página. Trocar
 * `<`, `>` e `&` pelos escapes do JSON mantém o mesmo dado para quem lê o
 * JSON e tira do navegador qualquer chance de ver uma tag ali.
 */
export function paraScript(dados: unknown): string {
	return JSON.stringify(dados)
		.replace(/</g, "\\u003c")
		.replace(/>/g, "\\u003e")
		.replace(/&/g, "\\u0026")
		.replace(/\u2028/g, "\\u2028")
		.replace(/\u2029/g, "\\u2029");
}
