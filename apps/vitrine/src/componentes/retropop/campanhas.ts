import type { Secao, TemaId } from "@/dados/catalogo";

/**
 * A capa sazonal vestida por cada época.
 *
 * A seção sazonal do catálogo é uma só ("Dia dos Professores"), mas o seletor
 * de tema precisa provar que a MESMA seção — mesma grade, mesmos produtos,
 * mesma tipografia — veste as quatro datas só trocando a pele. Então a cópia
 * da capa vem daqui, e para `professores` ela é exatamente a do catálogo.
 *
 * Quando a Vitrine for real, isto vira coluna da tabela de seções; não é
 * código fixo nem aqui, é dado.
 */
export interface Campanha {
	etiqueta: string;
	titulo: string;
	subtitulo: string;
	chamada: string;
}

const POR_TEMA: Record<Exclude<TemaId, "professores">, Campanha> = {
	neutro: {
		etiqueta: "Coleção do mês",
		titulo: "Para dar sem motivo",
		subtitulo: "Uma peça pequena resolve o presente da semana",
		chamada: "Ver a coleção",
	},
	natal: {
		etiqueta: "Natal",
		titulo: "Enfeite que fica no ano que vem",
		subtitulo: "Nome da família na árvore, lembrancinha para a ceia",
		chamada: "Ver a coleção de Natal",
	},
	religioso: {
		etiqueta: "Batizado, comunhão e crisma",
		titulo: "Lembrança da data",
		subtitulo: "Peças sóbrias, com o nome e a data de quem celebra",
		chamada: "Ver as lembranças",
	},
};

export function campanhaDoTema(tema: TemaId, secao: Secao): Campanha {
	if (tema === "professores") {
		return {
			etiqueta: "Dia dos Professores",
			titulo: secao.titulo,
			subtitulo: secao.subtitulo,
			chamada: secao.chamada,
		};
	}
	return POR_TEMA[tema];
}
