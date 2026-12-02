import { createClient } from "@/lib/supabase/server";
import { exigirSemErro } from "./erro";
import {
	fundoDaCor,
	LIMITES_PADRAO,
	type Limites,
	type StatusCompra,
} from "@/modules/filamento/estoque";

/**
 * Leituras do controle de filamentos.
 *
 * Carrega e devolve: a conta fica em `@/modules/filamento/estoque`, que não
 * conhece Supabase e por isso tem teste. Uma passada só traz tudo — são
 * poucas centenas de linhas no total, e paginar isso custaria mais do que
 * ganharia.
 */

export interface Tipo {
	tipo_id: string;
	nome: string;
	ordem: number;
}

export interface GrupoCor {
	grupo_id: string;
	nome: string;
	cor_hex: string;
	cor_hex2: string | null;
	cor_hex3: string | null;
	ordem: number;
	/** `background` CSS pronto: sólido, ou degradê quando há mais de uma cor. */
	fundo: string;
}

export interface Tom {
	tom_id: string;
	grupo_id: string;
	nome: string;
	cor_hex: string | null;
	cor_hex2: string | null;
	cor_hex3: string | null;
	ordem: number;
	/** `background` CSS pronto. Cai na cor do grupo quando o tom não tem a sua. */
	fundo: string;
}

export interface Marca {
	marca_id: string;
	nome: string;
	peso_carretel_g: number | null;
	ativo: boolean;
}

export interface Rolo {
	rolo_id: string;
	numero: number;
	gramas: number;
	status: "ATIVO" | "ACABADO";
	data_entrada: string;
	data_fim: string | null;
	observacao: string | null;
	tipo_id: string;
	tom_id: string;
	marca_id: string;
	/** Desnormalizado na leitura — a tela e a ordenação precisam dos nomes. */
	tipo: string;
	tipoOrdem: number;
	tom: string;
	tomOrdem: number;
	grupo: string;
	grupoOrdem: number;
	/** `background` CSS da amostra — degradê quando o filamento tem mais de uma cor. */
	fundo: string;
	marca: string;
}

export interface Compra {
	compra_id: string;
	data_compra: string | null;
	rolos: number;
	gramas_por_rolo: number;
	loja: string | null;
	previsao: string | null;
	status: StatusCompra;
	valor_pago: number | null;
	recebida_em: string | null;
	observacao: string | null;
	tipo_id: string;
	tom_id: string;
	marca_id: string;
	tipo: string;
	tipoOrdem: number;
	tom: string;
	tomOrdem: number;
	grupo: string;
	grupoOrdem: number;
	fundo: string;
	marca: string;
}

export interface DadosFilamentos {
	tipos: Tipo[];
	grupos: GrupoCor[];
	tons: Tom[];
	marcas: Marca[];
	rolos: Rolo[];
	compras: Compra[];
	limites: Limites;
	configId: string | null;
}

/**
 * O catálogo inteiro numa chamada.
 *
 * As quatro telas do módulo usam quase os mesmos dados — a de estoque precisa
 * das marcas para filtrar, a de marcas precisa dos rolos para contar — então
 * carregar tudo junto é mais simples e mais rápido do que quatro leituras
 * parciais que se repetem.
 */
export async function carregarFilamentos(): Promise<DadosFilamentos> {
	const supabase = await createClient();

	const [tipos, grupos, tons, marcas, rolos, compras, config] = await Promise.all([
		supabase
			.from("filamento_tipo")
			.select("tipo_id, nome, ordem")
			.is("deleted_at", null)
			.eq("ativo", true)
			.order("ordem"),
		supabase
			.from("filamento_grupo_cor")
			.select("grupo_id, nome, cor_hex, cor_hex2, cor_hex3, ordem")
			.is("deleted_at", null)
			.eq("ativo", true)
			.order("ordem"),
		supabase
			.from("filamento_tom")
			.select("tom_id, grupo_id, nome, cor_hex, cor_hex2, cor_hex3, ordem")
			.is("deleted_at", null)
			.eq("ativo", true)
			.order("ordem"),
		supabase
			.from("filamento_marca")
			.select("marca_id, nome, peso_carretel_g, ativo")
			.is("deleted_at", null)
			.order("nome"),
		supabase
			.from("filamento_rolo")
			.select(
				"rolo_id, numero, gramas, status, data_entrada, data_fim, observacao, tipo_id, tom_id, marca_id",
			)
			.is("deleted_at", null),
		supabase
			.from("filamento_compra")
			.select(
				"compra_id, data_compra, rolos, gramas_por_rolo, loja, previsao, status, valor_pago, recebida_em, observacao, tipo_id, tom_id, marca_id",
			)
			.is("deleted_at", null)
			.order("created_at", { ascending: false }),
		supabase
			.from("filamento_config")
			.select("config_id, limite_acabando, limite_medio, limite_compra")
			.maybeSingle(),
	]);

	exigirSemErro(tipos.error, "carregar os tipos de filamento");
	exigirSemErro(grupos.error, "carregar os grupos de cor");
	exigirSemErro(tons.error, "carregar os tons");
	exigirSemErro(marcas.error, "carregar as marcas");
	exigirSemErro(rolos.error, "carregar os rolos");
	exigirSemErro(compras.error, "carregar as compras");
	exigirSemErro(config.error, "carregar os limites");

	const listaTipos = (tipos.data ?? []).map(t => ({
		tipo_id: t.tipo_id as string,
		nome: t.nome as string,
		ordem: Number(t.ordem ?? 0),
	}));
	const listaGrupos = (grupos.data ?? []).map(g => ({
		grupo_id: g.grupo_id as string,
		nome: g.nome as string,
		cor_hex: g.cor_hex as string,
		cor_hex2: (g.cor_hex2 as string | null) ?? null,
		cor_hex3: (g.cor_hex3 as string | null) ?? null,
		ordem: Number(g.ordem ?? 0),
		fundo: fundoDaCor(
			g.cor_hex as string,
			g.cor_hex2 as string | null,
			g.cor_hex3 as string | null,
		),
	}));
	const porGrupoId = new Map(listaGrupos.map(g => [g.grupo_id, g]));
	const listaTons = (tons.data ?? []).map(t => {
		const proprias = [t.cor_hex, t.cor_hex2, t.cor_hex3] as (string | null)[];
		// Tom sem cor própria herda a do grupo — é o caso da maioria. Só os
		// dual color e tricolor precisam das suas.
		const fundo = proprias.some(Boolean)
			? fundoDaCor(...proprias)
			: (porGrupoId.get(t.grupo_id as string)?.fundo ?? "transparent");
		return {
			tom_id: t.tom_id as string,
			grupo_id: t.grupo_id as string,
			nome: t.nome as string,
			cor_hex: (t.cor_hex as string | null) ?? null,
			cor_hex2: (t.cor_hex2 as string | null) ?? null,
			cor_hex3: (t.cor_hex3 as string | null) ?? null,
			ordem: Number(t.ordem ?? 0),
			fundo,
		};
	});
	const listaMarcas = (marcas.data ?? []).map(m => ({
		marca_id: m.marca_id as string,
		nome: m.nome as string,
		peso_carretel_g: (m.peso_carretel_g as number | null) ?? null,
		ativo: Boolean(m.ativo),
	}));

	const porTipo = new Map(listaTipos.map(t => [t.tipo_id, t]));
	const porTom = new Map(listaTons.map(t => [t.tom_id, t]));
	const porMarca = new Map(listaMarcas.map(m => [m.marca_id, m]));

	/**
	 * Um rolo cujo tom ou marca foi desativado continua existindo. Em vez de
	 * sumir da tela — que é como um rolo físico some do controle — ele aparece
	 * com o rótulo entre parênteses e vai para o fim da ordenação.
	 */
	function enriquecer(tipoId: string, tomId: string, marcaId: string) {
		const tipo = porTipo.get(tipoId);
		const tom = porTom.get(tomId);
		const grupo = tom ? porGrupoId.get(tom.grupo_id) : undefined;
		const marca = porMarca.get(marcaId);
		return {
			tipo: tipo?.nome ?? "(tipo removido)",
			tipoOrdem: tipo?.ordem ?? 9999,
			tom: tom?.nome ?? "(tom removido)",
			tomOrdem: tom?.ordem ?? 9999,
			grupo: grupo?.nome ?? "(grupo removido)",
			grupoOrdem: grupo?.ordem ?? 9999,
			fundo: tom?.fundo ?? "#9AA0A6",
			marca: marca?.nome ?? "(marca removida)",
		};
	}

	return {
		tipos: listaTipos,
		grupos: listaGrupos,
		tons: listaTons,
		marcas: listaMarcas,
		rolos: (rolos.data ?? []).map(r => ({
			rolo_id: r.rolo_id as string,
			numero: Number(r.numero),
			gramas: Number(r.gramas ?? 0),
			status: r.status as "ATIVO" | "ACABADO",
			data_entrada: r.data_entrada as string,
			data_fim: (r.data_fim as string | null) ?? null,
			observacao: (r.observacao as string | null) ?? null,
			tipo_id: r.tipo_id as string,
			tom_id: r.tom_id as string,
			marca_id: r.marca_id as string,
			...enriquecer(r.tipo_id as string, r.tom_id as string, r.marca_id as string),
		})),
		compras: (compras.data ?? []).map(c => ({
			compra_id: c.compra_id as string,
			data_compra: (c.data_compra as string | null) ?? null,
			rolos: Number(c.rolos ?? 1),
			gramas_por_rolo: Number(c.gramas_por_rolo ?? 1000),
			loja: (c.loja as string | null) ?? null,
			previsao: (c.previsao as string | null) ?? null,
			status: c.status as StatusCompra,
			valor_pago: c.valor_pago === null ? null : Number(c.valor_pago),
			recebida_em: (c.recebida_em as string | null) ?? null,
			observacao: (c.observacao as string | null) ?? null,
			tipo_id: c.tipo_id as string,
			tom_id: c.tom_id as string,
			marca_id: c.marca_id as string,
			...enriquecer(c.tipo_id as string, c.tom_id as string, c.marca_id as string),
		})),
		limites: config.data
			? {
					acabando: Number(config.data.limite_acabando),
					medio: Number(config.data.limite_medio),
					compra: Number(config.data.limite_compra),
				}
			: LIMITES_PADRAO,
		configId: (config.data?.config_id as string | null) ?? null,
	};
}

/** As últimas pesagens de um rolo, para a ficha mostrar o ritmo de consumo. */
export async function pesagensDoRolo(
	roloId: string,
): Promise<{ gramas: number; created_at: string; origem: string }[]> {
	const supabase = await createClient();
	const { data, error } = await supabase
		.from("filamento_pesagem")
		.select("gramas, created_at, origem")
		.eq("rolo_id", roloId)
		.order("created_at", { ascending: false })
		.limit(30);
	exigirSemErro(error, "carregar as pesagens do rolo");
	return (data ?? []).map(p => ({
		gramas: Number(p.gramas),
		created_at: p.created_at as string,
		origem: p.origem as string,
	}));
}
