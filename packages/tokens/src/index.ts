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
	/** Nome curto, usado na interface do sistema e no manifesto do PWA. */
	nomeCurto: "Imprimimos",
} as const;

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
