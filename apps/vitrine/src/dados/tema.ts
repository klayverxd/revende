/**
 * Qual pele o site veste hoje.
 *
 * O tema sazonal já existia, mas só na capa de uma seção — e ficava escondido
 * porque a cor era quase branca. Agora ele veste a PÁGINA INTEIRA na época
 * certa: em dezembro o site é verde, na semana do Dia dos Professores é
 * âmbar, no resto do ano é o azul da marca.
 *
 * A época é decidida aqui, em função pura, e não espalhada em condicionais
 * dentro das telas: trocar a janela do Natal é mudar um número neste arquivo.
 *
 * Não importa React nem Next.
 */

/**
 * As épocas e, desde a migration 042, os nichos: cada seção da página
 * inicial tem o seu (usuário, 2026-12-20). Só as épocas têm janela no
 * calendário; os nichos vestem apenas a capa da própria seção. A lista é a
 * mesma do sistema (`src/modules/vitrine/estrutura.ts`) e do CHECK do banco.
 */
export const TEMAS = [
	"neutro",
	"natal",
	"professores",
	"religioso",
	"sacramentos",
	"confeitaria",
	"negocios",
	"personalizado",
	"antiestresse",
	"utilidades",
] as const;
export type TemaId = (typeof TEMAS)[number];

export const ROTULO_TEMA: Record<TemaId, string> = {
	neutro: "Azul da marca",
	natal: "Natal",
	professores: "Escola e professores",
	religioso: "Datas religiosas",
	sacramentos: "Batizado e comunhão",
	confeitaria: "Confeitaria",
	negocios: "Brindes para empresas",
	personalizado: "Personalizados",
	antiestresse: "Sensorial",
	utilidades: "Utilidades",
};

/** Uma janela do calendário, em `mmdd` — 1101 é 1º de novembro. */
export interface Janela {
	readonly tema: TemaId;
	readonly de: number;
	readonly ate: number;
}

/**
 * As janelas, na ordem em que são testadas.
 *
 * O Natal começa em NOVEMBRO porque é quando a lembrancinha de fim de ano
 * começa a ser encomendada — quem procura em dezembro já está atrasado para
 * o prazo de produção. E termina NO DIA 25: no dia seguinte o Natal passou,
 * e o site verde vira site atrasado (usuário, 2026-12-26).
 */
export const JANELAS: readonly Janela[] = [
	{ tema: "natal", de: 1101, ate: 1225 },
	{ tema: "professores", de: 925, ate: 1020 },
];

/**
 * O tema da data. `neutro` — o azul da marca — é o ano todo menos as janelas.
 *
 * Recebe a data em vez de ler o relógio para poder ser testada e para o
 * servidor e o cliente nunca discordarem sobre que dia é hoje.
 */
export function temaDaData(data: Date): TemaId {
	const hoje = (data.getMonth() + 1) * 100 + data.getDate();
	for (const { tema, de, ate } of JANELAS) {
		// Janela que vira o ano (dezembro a janeiro) testa os dois lados.
		const dentro = de <= ate ? hoje >= de && hoje <= ate : hoje >= de || hoje <= ate;
		if (dentro) return tema;
	}
	return "neutro";
}

/** Aceita só o que é tema de verdade — o resto da URL não vira CSS. */
export function temaValido(valor: string | undefined | null): TemaId | null {
	return TEMAS.includes(valor as TemaId) ? (valor as TemaId) : null;
}

/**
 * O tema que a página veste: a pré-visualização vence o calendário.
 *
 * `?tema=natal` existe para vocês dois verem a pele de dezembro em novembro,
 * e para mandar o link um para o outro. Não muda nada para quem chega do
 * Instagram sem o parâmetro.
 */
export function temaDaPagina(data: Date, previa?: string | null): TemaId {
	return temaValido(previa) ?? temaDaData(data);
}
