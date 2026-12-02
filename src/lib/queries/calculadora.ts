import { createClient } from "@/lib/supabase/server";
import {
	normalizarFaixas,
	MARKUP_ATACADO_PADRAO,
	MARKUP_VAREJO_PADRAO,
	type Canal,
	type FaixaAtacado,
} from "@/modules/custo/preco";

/**
 * A configuração de preço da calculadora: canais, markups, piso, atacado,
 * mão de obra, insumos e embalagem.
 *
 * **Nunca estoura.** A calculadora é a tela mais usada do sistema; sem a
 * migration 028 — ou com o banco fora do ar — ela carrega com o padrão
 * abaixo, que é exatamente o que estava escrito no código antes de existir
 * configuração. A tela avisa, em uma linha, que os valores são os de fábrica.
 */

export interface ConfigPreco {
	readonly markupVarejoPct: number;
	readonly markupAtacadoPct: number;
	readonly markupMinimoPct: number;
}

export interface TipoMaoDeObra {
	readonly tipo_id: string;
	readonly nome: string;
	readonly valor_hora: number;
}

export interface InsumoCadastrado {
	readonly insumo_id: string;
	readonly nome: string;
	readonly custo_unitario: number;
	readonly unidade: string;
}

export interface EmbalagemCadastrada {
	readonly embalagem_id: string;
	readonly nome: string;
	readonly custo: number;
	readonly canal_id: string | null;
	readonly padrao: boolean;
}

export interface ConfigCalculadora {
	readonly canais: Canal[];
	readonly preco: ConfigPreco;
	readonly faixasAtacado: FaixaAtacado[];
	readonly maoDeObra: TipoMaoDeObra[];
	readonly insumos: InsumoCadastrado[];
	readonly embalagens: EmbalagemCadastrada[];
	/** `false` quando os canais vêm do padrão de fábrica, não do cadastro. */
	readonly configurada: boolean;
	/**
	 * `true` quando a tabela de canais existe mas está vazia — workspace novo,
	 * cuja semente da 028 não alcançou. Separado de `configurada` porque a
	 * saída é outra: ali é rodar a migration, aqui é cadastrar um canal.
	 */
	readonly semCanaisCadastrados: boolean;
}

/**
 * O padrão de fábrica — o que estava escrito no código antes da 028.
 *
 * A tabela da Shopee veio de `FAIXAS_SHOPEE`, em `@/modules/preco/canais`; o
 * markup de varejo de 300% veio da skill `regras-calculadora`.
 *
 * O de atacado era 175% e passou a 200% em 2026-12-02, por decisão do
 * usuário: é com esses dois que o produto novo nasce precificado, e 175%
 * era um número que nunca tinha sido usado para nada — a escada de markup
 * da tabela nunca o leu.
 */
export const CONFIG_PADRAO: ConfigCalculadora = {
	canais: [
		{ id: "direto", slug: "direto", nome: "Venda direta", comissaoFrac: 0, taxaFixa: 0 },
		{
			id: "shopee",
			slug: "shopee",
			nome: "Shopee",
			comissaoFrac: 0.2,
			taxaFixa: 4,
			faixas: [
				{ ateValor: 79.99, comissaoFrac: 0.2, taxaFixa: 4 },
				{ ateValor: null, comissaoFrac: 0.14, taxaFixa: 20 },
			],
		},
		{ id: "consignado", slug: "consignado", nome: "Consignado", comissaoFrac: 0.3, taxaFixa: 0 },
	],
	preco: {
		markupVarejoPct: MARKUP_VAREJO_PADRAO,
		markupAtacadoPct: MARKUP_ATACADO_PADRAO,
		markupMinimoPct: 80,
	},
	faixasAtacado: [],
	maoDeObra: [],
	insumos: [],
	embalagens: [],
	configurada: false,
	semCanaisCadastrados: false,
};

export async function carregarConfigCalculadora(): Promise<ConfigCalculadora> {
	try {
		const supabase = await createClient();
		const [canais, faixasCanal, preco, atacado, maoDeObra, insumos, embalagens] =
			await Promise.all([
				supabase
					.from("config_canal")
					.select("canal_id, nome, slug, comissao_pct, taxa_fixa, ordem")
					.eq("ativo", true)
					.is("deleted_at", null)
					.order("ordem"),
				supabase
					.from("config_canal_faixa")
					.select("canal_id, ate_valor, comissao_pct, taxa_fixa"),
				supabase
					.from("config_preco")
					.select("markup_varejo_pct, markup_atacado_pct, markup_minimo_pct")
					.maybeSingle(),
				supabase
					.from("config_faixa_atacado")
					.select("a_partir_de, markup_pct")
					.order("a_partir_de"),
				supabase
					.from("config_mao_de_obra")
					.select("tipo_id, nome, valor_hora")
					.eq("ativo", true)
					.is("deleted_at", null)
					.order("ordem"),
				supabase
					.from("config_insumo")
					.select("insumo_id, nome, custo_unitario, unidade")
					.eq("ativo", true)
					.is("deleted_at", null)
					.order("nome"),
				supabase
					.from("config_embalagem")
					.select("embalagem_id, nome, custo, canal_id, padrao")
					.eq("ativo", true)
					.is("deleted_at", null)
					.order("nome"),
			]);

		// Tabela inexistente é o caso esperado antes da 028. Qualquer outro erro
		// também cai aqui: a calculadora segue com o padrão de fábrica.
		if (canais.error || preco.error) return CONFIG_PADRAO;

		// A tabela respondeu: a migration está aplicada. Lista vazia é
		// workspace sem cadastro, não banco desatualizado.
		if ((canais.data ?? []).length === 0) {
			return { ...CONFIG_PADRAO, semCanaisCadastrados: true };
		}

		const porCanal = new Map<string, { ateValor: number | null; comissaoFrac: number; taxaFixa: number }[]>();
		for (const f of faixasCanal.data ?? []) {
			const lista = porCanal.get(f.canal_id as string) ?? [];
			lista.push({
				ateValor: (f.ate_valor as number | null) ?? null,
				comissaoFrac: Number(f.comissao_pct ?? 0) / 100,
				taxaFixa: Number(f.taxa_fixa ?? 0),
			});
			porCanal.set(f.canal_id as string, lista);
		}

		const listaCanais: Canal[] = (canais.data ?? []).map(c => ({
			id: c.canal_id as string,
			nome: c.nome as string,
			slug: (c.slug as string | null) ?? undefined,
			comissaoFrac: Number(c.comissao_pct ?? 0) / 100,
			taxaFixa: Number(c.taxa_fixa ?? 0),
			faixas: porCanal.get(c.canal_id as string) ?? [],
		}));

		return {
			canais: listaCanais,
			preco: {
				markupVarejoPct: Number(preco.data?.markup_varejo_pct ?? MARKUP_VAREJO_PADRAO),
				markupAtacadoPct: Number(preco.data?.markup_atacado_pct ?? MARKUP_ATACADO_PADRAO),
				markupMinimoPct: Number(preco.data?.markup_minimo_pct ?? 80),
			},
			faixasAtacado: normalizarFaixas(
				(atacado.data ?? []).map(f => ({
					aPartirDe: Number(f.a_partir_de ?? 0),
					markupPct: Number(f.markup_pct ?? 0),
				})),
			),
			maoDeObra: (maoDeObra.data ?? []).map(m => ({
				tipo_id: m.tipo_id as string,
				nome: m.nome as string,
				valor_hora: Number(m.valor_hora ?? 0),
			})),
			insumos: (insumos.data ?? []).map(i => ({
				insumo_id: i.insumo_id as string,
				nome: i.nome as string,
				custo_unitario: Number(i.custo_unitario ?? 0),
				unidade: (i.unidade as string) ?? "un",
			})),
			embalagens: (embalagens.data ?? []).map(e => ({
				embalagem_id: e.embalagem_id as string,
				nome: e.nome as string,
				custo: Number(e.custo ?? 0),
				canal_id: (e.canal_id as string | null) ?? null,
				padrao: Boolean(e.padrao),
			})),
			configurada: true,
			semCanaisCadastrados: false,
		};
	} catch {
		return CONFIG_PADRAO;
	}
}

/**
 * Qual impressora e qual matéria-prima a calculadora abre selecionadas.
 *
 * Vem em consulta separada porque a coluna `padrao` só existe depois da 028:
 * pedi-la junto do resto faria a consulta inteira falhar num banco sem a
 * migration, e a calculadora ficaria sem equipamento nenhum.
 */
export async function carregarPadroes(): Promise<{
	equipamentoId: string | null;
	materiaId: string | null;
}> {
	try {
		const supabase = await createClient();
		const [equip, materia] = await Promise.all([
			supabase
				.from("config_equipamento")
				.select("equipamento_id")
				.eq("padrao", true)
				.is("deleted_at", null)
				.maybeSingle(),
			supabase
				.from("config_materia_prima")
				.select("materia_prima_id")
				.eq("padrao", true)
				.is("deleted_at", null)
				.maybeSingle(),
		]);
		return {
			equipamentoId: (equip.data?.equipamento_id as string | undefined) ?? null,
			materiaId: (materia.data?.materia_prima_id as string | undefined) ?? null,
		};
	} catch {
		return { equipamentoId: null, materiaId: null };
	}
}

/**
 * Só os markups, para quem precisa sugerir preço sem abrir a calculadora.
 *
 * A tela de produtos não quer canais, mão de obra nem insumos — quer saber
 * por quanto vender. Uma consulta a `config_preco` em vez das sete de
 * `carregarConfigCalculadora`, e a mesma fonte: os markups moram na
 * configuração, nunca numa constante de componente.
 *
 * Falha em silêncio para o padrão de fábrica: produto novo com preço
 * sugerido errado é um campo para corrigir; tela de produtos que não abre é
 * o catálogo inteiro fora do ar.
 */
export async function carregarMarkups(): Promise<{
	varejoPct: number;
	atacadoPct: number;
}> {
	try {
		const supabase = await createClient();
		const { data } = await supabase
			.from("config_preco")
			.select("markup_varejo_pct, markup_atacado_pct")
			.maybeSingle();
		return {
			varejoPct: Number(data?.markup_varejo_pct ?? CONFIG_PADRAO.preco.markupVarejoPct),
			atacadoPct: Number(data?.markup_atacado_pct ?? CONFIG_PADRAO.preco.markupAtacadoPct),
		};
	} catch {
		return {
			varejoPct: CONFIG_PADRAO.preco.markupVarejoPct,
			atacadoPct: CONFIG_PADRAO.preco.markupAtacadoPct,
		};
	}
}
