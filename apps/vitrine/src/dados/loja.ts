/**
 * Catálogo da loja — os tipos e as regras puras de busca e filtro.
 *
 * Aqui não mora DADO nenhum, só a forma dele. O catálogo chega por
 * `carregarCatalogo()` (`catalogo-servidor.ts`), que lê o banco ou, com a
 * chave desligada, o `produtos.json` — e desce para os componentes por
 * props. Por isso toda função que precisa de um nome de categoria recebe o
 * catálogo: não existe lista global para consultar escondido.
 *
 * Tudo abaixo (busca, filtro, contagem, ordenação) é função pura — e é por
 * isso que mora aqui, e não dentro de um componente.
 *
 * As amostras de direção visual (`/amostras/*`) usam o catálogo antigo e
 * congelado em `catalogo.ts`; não misture os dois.
 */

/**
 * As três respostas para "quando chega?", que é a primeira pergunta de quem
 * compra peça impressa. Não existe "esgotado": sendo tudo impresso sob demanda, o que
 * acabou volta a ser feito — muda o prazo, não a existência do produto.
 */
export type Disponibilidade = "PRONTA_ENTREGA" | "EM_PRODUCAO" | "SOB_ENCOMENDA";

export const DISPONIBILIDADES: Disponibilidade[] = [
	"PRONTA_ENTREGA",
	"EM_PRODUCAO",
	"SOB_ENCOMENDA",
];

export const ROTULO_DISPONIBILIDADE: Record<
	Disponibilidade,
	/** `null` quando o estado não precisa de frase: o selo já diz. */
	{ curto: string; longo: string; explica: string | null }
> = {
	PRONTA_ENTREGA: {
		curto: "Pronta entrega",
		longo: "Pronta entrega",
		explica: "Já está impresso e embalado aqui. Sai hoje.",
	},
	EM_PRODUCAO: {
		curto: "Em produção",
		longo: "Em produção",
		explica: "Está na impressora agora. Poucos dias até sair.",
	},
	SOB_ENCOMENDA: {
		curto: "Sob encomenda",
		longo: "Sob encomenda",
		// "Feito depois do seu pedido, do jeito que você pedir" saiu a pedido
		// do usuário (2026-12-07).
		explica: null,
	},
};

export interface Categoria {
	id: string;
	nome: string;
	resumo: string;
	/**
	 * O produto cuja foto representa o nicho em "O que você procura?", quando
	 * a escolha automática (`capaDoNicho`) passa a mensagem errada. Opcional:
	 * sem ele, a regra escolhe sozinha.
	 */
	capa?: string;
}

export interface Rotulo {
	id: string;
	nome: string;
}

/**
 * Uma cor de filamento tem nome e hex — os dois.
 *
 * Só o hex não basta: a bolinha é desenhada com ele, mas o cliente escolhe
 * "Azul", e a mensagem que chega no WhatsApp precisa dizer "Azul". Chegou a
 * sair "cor #1E56D6" num teste, que é exatamente o que ninguém consegue ler.
 */
export interface Cor {
	nome: string;
	hex: string;
}

export interface Produto {
	id: string;
	nome: string;
	categoria: string;
	ocasioes: string[];
	temas: string[];
	personalizavel: boolean;
	disponibilidade: Disponibilidade;
	/**
	 * `null` = sob consulta: o produto está no catálogo antes de ter preço.
	 * Ele aparece, entra no carrinho e o pedido pergunta o valor — esconder o
	 * produto até ter preço deixaria a vitrine vazia justamente no lançamento.
	 */
	preco: number | null;
	precoDe: number | null;
	cores: Cor[];
	descricao: string;
	prazo: string;
	medidas: string;
	destaque: boolean;
	atacado: boolean;
	forma: string;
	/**
	 * Os caminhos das fotos, na ordem da ficha — a primeira é a do cartão.
	 *
	 * É o CAMINHO, nunca a imagem: é o que o banco vai guardar quando a
	 * Vitrine ler `catalogo_publico`. Sem foto o produto não quebra, aparece
	 * desenhado (`Peca`), e por isso o campo é opcional.
	 */
	fotos?: string[];
	/** Um vídeo curto da peça, que entra por último na galeria da ficha. */
	video?: string;
}

export interface Secao {
	id: string;
	tema: TemaId;
	titulo: string;
	subtitulo: string;
	chamada: string;
	filtro: FiltroLink;
	produtos: string[];
}

/** O que a chamada da capa abre no catálogo — a seção e o filtro são a mesma ideia. */
export interface FiltroLink {
	categoria?: string;
	ocasiao?: string;
	tema?: string;
	disponibilidade?: Disponibilidade;
	personalizavel?: boolean;
}

import type { TemaId } from "./tema";

export type { TemaId };

/**
 * O catálogo inteiro, como a loja o enxerga — venha do banco ou do JSON.
 */
export interface Catalogo {
	produtos: Produto[];
	categorias: Categoria[];
	ocasioes: Rotulo[];
	temasProduto: Rotulo[];
	secoes: Secao[];
	/**
	 * As peças que passam no herói, na ordem. No JSON é uma escolha
	 * editorial; no banco são os destaques com foto.
	 */
	heroi: string[];
}

/** O pedaço do catálogo que traduz um id em nome. A busca precisa dele. */
export type Nomes = Pick<Catalogo, "categorias" | "ocasioes" | "temasProduto">;

/** Produto sem foto fica de fora: o herói é feito de fotografia. */
export function produtosDoHeroi(c: Catalogo): Produto[] {
	return produtosPorIds(c, c.heroi).filter(p => (p.fotos?.length ?? 0) > 0);
}

export function produtoPorId(c: Pick<Catalogo, "produtos">, id: string): Produto | undefined {
	return c.produtos.find(p => p.id === id);
}

export function produtosPorIds(c: Pick<Catalogo, "produtos">, ids: string[]): Produto[] {
	return ids.map(id => produtoPorId(c, id)).filter((p): p is Produto => p !== undefined);
}

export function nomeCategoria(n: Nomes, id: string): string {
	return n.categorias.find(c => c.id === id)?.nome ?? id;
}

export function nomeOcasiao(n: Nomes, id: string): string {
	return n.ocasioes.find(o => o.id === id)?.nome ?? id;
}

export function nomeTema(n: Nomes, id: string): string {
	return n.temasProduto.find(t => t.id === id)?.nome ?? id;
}

/* ------------------------------------------------------------------ busca --- */

/**
 * Normaliza para comparar: sem acento, sem caixa, sem espaço sobrando.
 *
 * Sem isto, "cortador de coracao" não acha "Cortador de coração" — e quem
 * digita no celular quase nunca põe acento.
 */
export function normalizar(texto: string): string {
	return texto
		.normalize("NFD")
		.replace(/[̀-ͯ]/g, "")
		.toLowerCase()
		.trim();
}

/**
 * O texto onde a busca procura: nome, categoria, ocasiões, temas e descrição.
 *
 * Buscar só no nome deixa "natal" sem resposta, porque nenhum produto se chama
 * "Natal" — mas cinco são de Natal.
 */
function textoDeBusca(p: Produto, n: Nomes): string {
	return normalizar(
		[
			p.nome,
			nomeCategoria(n, p.categoria),
			...p.ocasioes.map(o => nomeOcasiao(n, o)),
			...p.temas.map(t => nomeTema(n, t)),
			p.personalizavel ? "personalizado personalizavel com nome" : "",
			ROTULO_DISPONIBILIDADE[p.disponibilidade].curto,
			p.descricao,
		].join(" "),
	);
}

/** Toda palavra digitada precisa aparecer em algum lugar do produto. */
export function buscar(lista: Produto[], termo: string, n: Nomes): Produto[] {
	const palavras = normalizar(termo).split(/\s+/).filter(Boolean);
	if (palavras.length === 0) return lista;
	return lista.filter(p => {
		const alvo = textoDeBusca(p, n);
		return palavras.every(palavra => alvo.includes(palavra));
	});
}

/* ----------------------------------------------------------------- filtro --- */

export interface Filtro {
	termo: string;
	categorias: string[];
	ocasioes: string[];
	temas: string[];
	disponibilidades: Disponibilidade[];
	personalizavel: boolean;
	promocao: boolean;
}

export const FILTRO_VAZIO: Filtro = {
	termo: "",
	categorias: [],
	ocasioes: [],
	temas: [],
	disponibilidades: [],
	personalizavel: false,
	promocao: false,
};

/**
 * Entre valores do mesmo campo, OU; entre campos diferentes, E.
 *
 * É o que o cliente espera: marcar "Chaveiros" e "Brinquedos" mostra os dois,
 * mas marcar "Chaveiros" e "Natal" mostra só chaveiro de Natal.
 */
export function filtrar(lista: Produto[], f: Filtro, n: Nomes): Produto[] {
	let saida = lista;
	if (f.categorias.length > 0) saida = saida.filter(p => f.categorias.includes(p.categoria));
	if (f.ocasioes.length > 0)
		saida = saida.filter(p => p.ocasioes.some(o => f.ocasioes.includes(o)));
	if (f.temas.length > 0) saida = saida.filter(p => p.temas.some(t => f.temas.includes(t)));
	if (f.disponibilidades.length > 0)
		saida = saida.filter(p => f.disponibilidades.includes(p.disponibilidade));
	if (f.personalizavel) saida = saida.filter(p => p.personalizavel);
	if (f.promocao) saida = saida.filter(p => p.precoDe !== null);
	return buscar(saida, f.termo, n);
}

/**
 * O filtro que a chamada de uma seção abre no catálogo. Serve também para
 * encher uma seção do banco que ninguém povoou à mão.
 */
export function filtroDoLink(f: FiltroLink): Filtro {
	return {
		...FILTRO_VAZIO,
		categorias: f.categoria ? [f.categoria] : [],
		ocasioes: f.ocasiao ? [f.ocasiao] : [],
		temas: f.tema ? [f.tema] : [],
		disponibilidades: f.disponibilidade ? [f.disponibilidade] : [],
		personalizavel: f.personalizavel === true,
	};
}

export function contarFiltros(f: Filtro): number {
	return (
		f.categorias.length +
		f.ocasioes.length +
		f.temas.length +
		f.disponibilidades.length +
		(f.personalizavel ? 1 : 0) +
		(f.promocao ? 1 : 0)
	);
}

export type Ordem = "relevancia" | "menor-preco" | "maior-preco" | "nome";

export const ORDENS: { id: Ordem; nome: string }[] = [
	{ id: "relevancia", nome: "Relevância" },
	{ id: "menor-preco", nome: "Menor preço" },
	{ id: "maior-preco", nome: "Maior preço" },
	{ id: "nome", nome: "Nome, de A a Z" },
];

/**
 * "Relevância" aqui é concreta: quem sai hoje aparece antes de quem leva duas
 * semanas, e destaque antes do resto. Sem isso a ordem seria a do arquivo JSON.
 */
const PESO_ENTREGA: Record<Disponibilidade, number> = {
	PRONTA_ENTREGA: 0,
	EM_PRODUCAO: 1,
	SOB_ENCOMENDA: 2,
};

function porPreco(a: Produto, b: Produto, sentido: 1 | -1): number {
	if (a.preco === null || b.preco === null) return Number(a.preco === null) - Number(b.preco === null);
	return (a.preco - b.preco) * sentido;
}

export function ordenar(lista: Produto[], ordem: Ordem): Produto[] {
	const copia = [...lista];
	switch (ordem) {
		// Sob consulta vai para o fim nos dois sentidos: não é o mais barato
		// nem o mais caro, é o que ainda não tem número.
		case "menor-preco":
			return copia.sort((a, b) => porPreco(a, b, 1));
		case "maior-preco":
			return copia.sort((a, b) => porPreco(a, b, -1));
		case "nome":
			return copia.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
		default:
			return copia.sort(
				(a, b) =>
					PESO_ENTREGA[a.disponibilidade] - PESO_ENTREGA[b.disponibilidade] ||
					Number(b.destaque) - Number(a.destaque) ||
					a.nome.localeCompare(b.nome, "pt-BR"),
			);
	}
}

/**
 * Quantos produtos cada opção traria **se marcada agora**, com os outros
 * filtros valendo. Um chip que levaria a zero resultado é desligado em vez de
 * dar "nada encontrado" depois do toque.
 */
export function contagemPorOpcao<K extends keyof Filtro>(
	lista: Produto[],
	f: Filtro,
	campo: K,
	valores: string[],
	n: Nomes,
): Record<string, number> {
	const saida: Record<string, number> = {};
	for (const valor of valores) {
		const hipotese = { ...f, [campo]: [valor] } as Filtro;
		saida[valor] = filtrar(lista, hipotese, n).length;
	}
	return saida;
}

/* --------------------------------------------------------------- dinheiro --- */

const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function preco(v: number): string {
	return BRL.format(v);
}

export const SOB_CONSULTA = "Sob consulta";

/** O preço do produto como o cliente lê: o valor, ou "Sob consulta". */
export function precoOuConsulta(v: number | null): string {
	return v === null ? SOB_CONSULTA : preco(v);
}

export function percentualOff(p: Produto): number | null {
	if (p.preco === null || p.precoDe === null || p.precoDe <= p.preco) return null;
	return Math.round(((p.precoDe - p.preco) / p.precoDe) * 100);
}

/* ------------------------------------------------------------- whatsapp --- */

/**
 * O WhatsApp da loja, como o wa.me pede: só dígitos, com o 55 na frente.
 *
 * São 8 dígitos depois do DDD, sem o nono, porque foi assim que o número
 * chegou (trocado em 2026-12-22) — é a forma que o próprio WhatsApp mostra
 * para contas registradas antes do nono dígito. Se o link abrir a conversa
 * errada, a troca é só aqui: todo link de pedido, produto e assunto passa
 * por esta linha.
 */
export const WHATSAPP = "558894582309";

export interface ItemCarrinho {
	produto: Produto;
	qtd: number;
	cor: Cor | null;
}

/** A soma do que tem preço. O que é sob consulta fica de fora — ver `rotuloTotal`. */
export function totalCarrinho(itens: ItemCarrinho[]): number {
	return itens.reduce((s, i) => s + (i.produto.preco ?? 0) * i.qtd, 0);
}

/**
 * O total que dá para afirmar. Com item sob consulta, somar só os outros e
 * mostrar como total seria prometer um valor menor do que o pedido vai dar.
 */
export function rotuloTotal(itens: ItemCarrinho[]): string {
	const semPreco = itens.filter(i => i.produto.preco === null).length;
	if (semPreco === 0) return preco(totalCarrinho(itens));
	if (semPreco === itens.length) return SOB_CONSULTA;
	return `${preco(totalCarrinho(itens))} + sob consulta`;
}

/** O pedido chega por aqui: mensagem pronta, com cor, quantidade e prazo. */
export interface DadosDoPedido {
	/** Como a pessoa quer ser chamada. Opcional. */
	nome?: string;
	/** Cor, tamanho, personalização, prazo desejado. Opcional. */
	observacao?: string;
}

/**
 * A mensagem que abre no WhatsApp quando o cliente vem do carrinho.
 *
 * É um COMEÇO DE CONVERSA, não um pedido fechado (usuário, 2026-12-21): sem
 * preço por linha, sem total, sem "sob consulta" e sem pergunta pronta sobre
 * valor. Cor, quantidade e detalhes se acertam conversando, e o valor sai no
 * fim. A tela do carrinho continua mostrando preço e total para o cliente; é
 * só a mensagem que não leva.
 *
 * Vai o que o próprio cliente escolheu: a peça, a cor quando ele marcou uma e
 * a quantidade quando passa de uma — uma unidade é o padrão do botão, e "1x"
 * na frente de cada linha só faz a mensagem parecer formulário.
 *
 * Nome e observação entram aqui, e não num formulário que a gente receberia
 * por e-mail, porque o atendimento já acontece no WhatsApp: o que o cliente
 * escreve precisa chegar na MESMA conversa. A observação vai no fim: é a
 * parte que pode ser longa, e a prévia do WhatsApp corta.
 */
export function linkCarrinho(itens: ItemCarrinho[], dados: DadosDoPedido = {}): string {
	const nome = dados.nome?.trim();
	const observacao = dados.observacao?.trim();

	const linhas = itens.map(i => {
		const qtd = i.qtd > 1 ? `${i.qtd}x ` : "";
		const cor = i.cor ? ` · cor ${i.cor.nome}` : "";
		return `• ${qtd}${i.produto.nome}${cor}`;
	});
	const sobre = itens.length === 1 ? "esta peça" : "estas peças";

	const texto = [
		`Olá!${nome ? ` Aqui é ${nome}.` : ""} Gostaria de saber sobre ${sobre}:`,
		...linhas,
		...(observacao ? ["", `Observação: ${observacao}`] : []),
	].join("\n");

	return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
}

/** O botão da ficha: o mesmo começo de conversa, para uma peça só. */
export function linkProduto(p: Produto): string {
	const texto = `Olá! Gostaria de saber sobre esta peça: ${p.nome}.`;
	return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
}

export function linkAssunto(assunto: string): string {
	return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(assunto)}`;
}
