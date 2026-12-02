/**
 * Tokens de marca da Imprimimos 3D, compartilhados pelo sistema e pela Vitrine.
 *
 * Aqui mora só o que é **da marca** e vale para os dois: o nome, o azul e as
 * suas variações. Tudo o mais é de cada app — o sistema tem a paleta neutra do
 * template Oficina, a Vitrine tem a paleta da direção visual escolhida —
 * e fica no `globals.css` de cada um.
 *
 * Sem dependências: é um módulo de constantes, consumido tanto por TypeScript
 * quanto pelo CSS (via o bloco `@theme` que cada app escreve a partir daqui).
 */

export const MARCA = {
	/** Nome completo do negócio. Use em documentos, e-mail e no site de vendas. */
	nome: "Imprimimos 3D",
	/**
	 * O nome na interface do sistema e no manifesto do PWA.
	 *
	 * **Decidido em 2026-12-02: é "Imprimimos 3D", igual ao nome completo.**
	 * A marca é *Imprimimos 3D* e a interface mostrava *Imprimimos* em dez
	 * pontos, inclusive no extrato que o consignatário abre pelo link — então
	 * o cliente via um nome e o site via outro. O campo continua existindo
	 * porque é por ele que `marca_config` sobrescreve sem deploy; o que saiu
	 * foi a ideia de que havia um apelido.
	 */
	nomeCurto: "Imprimimos 3D",
	/**
	 * O lema. Aparece no site, no rodapé dos documentos e no login.
	 *
	 * Estes três valores são o **padrão**: quando a migration 027 está
	 * aplicada, quem manda é a tabela `marca_config`, que o usuário edita sem
	 * precisar de deploy. Aqui é o que vale antes disso, e o que a Vitrine usa
	 * enquanto ainda lê JSON.
	 */
	lema: "Carinho impresso em 3D",
} as const;

/**
 * Os cinco formatos de logo que o sistema e o site usam. Cada um resolve um
 * problema que os outros não resolvem — não são tamanhos da mesma arte.
 */
export const FORMATOS_LOGO = [
	"HORIZONTAL_CLARA",
	"HORIZONTAL_ESCURA",
	"QUADRADA",
	"SIMBOLO",
	"FAVICON",
] as const;

export type FormatoLogo = (typeof FORMATOS_LOGO)[number];

export const LOGO_DESCRICAO: Record<FormatoLogo, { nome: string; onde: string }> = {
	HORIZONTAL_CLARA: {
		nome: "Horizontal, para fundo claro",
		onde: "Topo do site, documentos impressos, e-mail.",
	},
	HORIZONTAL_ESCURA: {
		nome: "Horizontal, para fundo escuro",
		onde: "Barra lateral do sistema, que é escura por padrão.",
	},
	QUADRADA: {
		nome: "Quadrada",
		onde: "Redes sociais, ícone do app no celular, prévia de link.",
	},
	SIMBOLO: {
		nome: "Só o símbolo",
		onde: "Marca d'água, etiqueta pequena, selo. Sem o nome escrito.",
	},
	FAVICON: {
		nome: "Favicon",
		onde: "O ícone da aba do navegador. Precisa funcionar a 16px.",
	},
};

export const AZUL = {
	/** Ação, seleção e foco. É a única cor de marca do sistema. */
	primary: "#1E56D6",
	/** Hover e pressionado do botão principal. */
	primaryHover: "#1847B3",
	/** Fundo de item ativo, linha selecionada e badge da marca. */
	primarySoft: "#EAF1FF",
	/** Anel de foco de campos. */
	primaryRing: "rgb(30 86 214 / 0.35)",
} as const;

/**
 * Contraste conferido: branco sobre `primary` = 6,25:1; `primary` sobre
 * `primarySoft` = 5,5:1. Os dois passam WCAG AA.
 *
 * Atenção: `primaryRing` tem 35% de opacidade e fica em 1,8:1 sobre branco —
 * serve como anel de campo, onde o fundo também muda, mas **não** como único
 * indicador de foco de um botão. Ver `docs/design-decisoes.md`.
 */
export const CONTRASTE_CONFERIDO = true;

export type Marca = typeof MARCA;
export type Azul = typeof AZUL;
