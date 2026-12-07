/**
 * Catálogo da loja — dados e as regras puras de busca e filtro.
 *
 * Fonte fictícia local (`produtos.json`). Quando a Vitrine ligar no banco, só
 * `carregarCatalogo()` muda: lê a view pública `catalogo_publico` e devolve as
 * mesmas estruturas. Tudo abaixo disso (busca, filtro, contagem, ordenação) é
 * função pura e continua igual — e é por isso que mora aqui, e não dentro de
 * um componente.
 *
 * As amostras de direção visual (`/amostras/*`) usam o catálogo antigo e
 * congelado em `catalogo.ts`; não misture os dois.
 */
import dados from "./produtos.json";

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
	preco: number;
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

export type TemaId = "neutro" | "natal" | "professores" | "religioso";

export const categorias = dados.categorias as Categoria[];
export const ocasioes = dados.ocasioes as Rotulo[];
export const temasProduto = dados.temasProduto as Rotulo[];
export const produtos = dados.produtos as Produto[];
export const secoes = dados.secoes as Secao[];
export const temas = dados.temas as Rotulo[];

/**
 * As peças que passam no herói, na ordem. É uma escolha editorial, não uma
 * regra — por isso é uma lista no arquivo, e não "os destaques com foto".
 * Produto sem foto fica de fora: o herói é feito de fotografia.
 */
export const produtosDoHeroi: Produto[] = (dados.heroi as string[])
	.map(id => produtos.find(p => p.id === id))
	.filter((p): p is Produto => p !== undefined && (p.fotos?.length ?? 0) > 0);

export function produtoPorId(id: string): Produto | undefined {
	return produtos.find(p => p.id === id);
}

export function produtosPorIds(ids: string[]): Produto[] {
	return ids.map(produtoPorId).filter((p): p is Produto => p !== undefined);
}

export function nomeCategoria(id: string): string {
	return categorias.find(c => c.id === id)?.nome ?? id;
}

export function nomeOcasiao(id: string): string {
	return ocasioes.find(o => o.id === id)?.nome ?? id;
}

export function nomeTema(id: string): string {
	return temasProduto.find(t => t.id === id)?.nome ?? id;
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
function textoDeBusca(p: Produto): string {
	return normalizar(
		[
			p.nome,
			nomeCategoria(p.categoria),
			...p.ocasioes.map(nomeOcasiao),
			...p.temas.map(nomeTema),
			p.personalizavel ? "personalizado personalizavel com nome" : "",
			ROTULO_DISPONIBILIDADE[p.disponibilidade].curto,
			p.descricao,
		].join(" "),
	);
}

/** Toda palavra digitada precisa aparecer em algum lugar do produto. */
export function buscar(lista: Produto[], termo: string): Produto[] {
	const palavras = normalizar(termo).split(/\s+/).filter(Boolean);
	if (palavras.length === 0) return lista;
	return lista.filter(p => {
		const alvo = textoDeBusca(p);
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
export function filtrar(lista: Produto[], f: Filtro): Produto[] {
	let saida = lista;
	if (f.categorias.length > 0) saida = saida.filter(p => f.categorias.includes(p.categoria));
	if (f.ocasioes.length > 0)
		saida = saida.filter(p => p.ocasioes.some(o => f.ocasioes.includes(o)));
	if (f.temas.length > 0) saida = saida.filter(p => p.temas.some(t => f.temas.includes(t)));
	if (f.disponibilidades.length > 0)
		saida = saida.filter(p => f.disponibilidades.includes(p.disponibilidade));
	if (f.personalizavel) saida = saida.filter(p => p.personalizavel);
	if (f.promocao) saida = saida.filter(p => p.precoDe !== null);
	return buscar(saida, f.termo);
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
	{ id: "nome", nome: "Nome (A–Z)" },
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

export function ordenar(lista: Produto[], ordem: Ordem): Produto[] {
	const copia = [...lista];
	switch (ordem) {
		case "menor-preco":
			return copia.sort((a, b) => a.preco - b.preco);
		case "maior-preco":
			return copia.sort((a, b) => b.preco - a.preco);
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
): Record<string, number> {
	const saida: Record<string, number> = {};
	for (const valor of valores) {
		const hipotese = { ...f, [campo]: [valor] } as Filtro;
		saida[valor] = filtrar(lista, hipotese).length;
	}
	return saida;
}

/* --------------------------------------------------------------- dinheiro --- */

const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function preco(v: number): string {
	return BRL.format(v);
}

export function percentualOff(p: Produto): number | null {
	if (p.precoDe === null || p.precoDe <= p.preco) return null;
	return Math.round(((p.precoDe - p.preco) / p.precoDe) * 100);
}

/* ------------------------------------------------------------- whatsapp --- */

/** O número do WhatsApp. Troque por um `.env` quando a Vitrine for ao ar. */
export const WHATSAPP = "5527999999999";

export interface ItemCarrinho {
	produto: Produto;
	qtd: number;
	cor: Cor | null;
}

export function totalCarrinho(itens: ItemCarrinho[]): number {
	return itens.reduce((s, i) => s + i.produto.preco * i.qtd, 0);
}

/** O pedido chega por aqui: mensagem pronta, com cor, quantidade e prazo. */
export interface DadosDoPedido {
	/** Como a pessoa quer ser chamada. Opcional. */
	nome?: string;
	/** Cor, tamanho, personalização, prazo desejado. Opcional. */
	observacao?: string;
}

/**
 * A mensagem que abre no WhatsApp com o pedido montado.
 *
 * Nome e observação entram aqui, e não num formulário que a gente receberia
 * por e-mail, porque o atendimento já acontece no WhatsApp: o que o cliente
 * escreve precisa chegar na MESMA conversa em que ele vai tirar dúvida.
 *
 * A observação vai no fim, depois do total, por um motivo prático: ela é a
 * parte que pode ser longa, e no WhatsApp a prévia da mensagem corta. O que
 * precisa ser lido de relance — itens e total — fica em cima.
 */
export function linkCarrinho(itens: ItemCarrinho[], dados: DadosDoPedido = {}): string {
	const nome = dados.nome?.trim();
	const observacao = dados.observacao?.trim();

	const linhas = itens.map(i => {
		const cor = i.cor ? ` · cor ${i.cor.nome}` : "";
		return `• ${i.qtd}x ${i.produto.nome}${cor} — ${preco(i.produto.preco * i.qtd)}`;
	});

	const texto = [
		nome ? `Oi! Aqui é ${nome}. Quero pedir:` : "Oi! Quero pedir:",
		...linhas,
		"",
		`Total: ${preco(totalCarrinho(itens))}`,
		...(observacao ? ["", `Observação: ${observacao}`] : []),
	].join("\n");

	return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
}

export function linkProduto(p: Produto): string {
	const texto = `Oi! Tenho interesse no ${p.nome} (${preco(p.preco)}).`;
	return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
}

export function linkAssunto(assunto: string): string {
	return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(assunto)}`;
}
