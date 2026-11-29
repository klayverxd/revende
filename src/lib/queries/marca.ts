import { MARCA } from "@imprimimos/tokens";
import { createClient } from "@/lib/supabase/server";
import { ehMigrationFaltando } from "./erro";

/**
 * A identidade da marca: nome, lema e as logos.
 *
 * Lido por quase toda tela (a barra lateral mostra a logo), então ele **nunca
 * estoura**: sem a migration 027, ou com o banco fora do ar, devolve o padrão
 * dos tokens. Uma logo que não carrega não pode derrubar o sistema inteiro.
 */

export interface LogoDaMarca {
	url: string;
	descricao: string | null;
	largura: number | null;
	altura: number | null;
}

export interface TextosDaMarca {
	nome: string;
	nome_curto: string;
	lema: string;
}

export interface IdentidadeDaMarca {
	textos: TextosDaMarca;
	logos: Record<string, LogoDaMarca>;
	/** `false` quando a 027 ainda não rodou — a tela de marca avisa. */
	configurada: boolean;
}

const PADRAO: TextosDaMarca = {
	nome: MARCA.nome,
	nome_curto: MARCA.nomeCurto,
	lema: MARCA.lema,
};

export async function carregarIdentidade(): Promise<IdentidadeDaMarca> {
	try {
		const supabase = await createClient();
		const [config, arquivos] = await Promise.all([
			supabase.from("marca_config").select("nome, nome_curto, lema").maybeSingle(),
			supabase.from("marca_arquivo").select("formato, url, descricao, largura, altura"),
		]);

		if (config.error || arquivos.error) {
			// Tabela inexistente é o caso esperado antes da 027; qualquer outro
			// erro também cai aqui, e o sistema segue com o nome padrão.
			return { textos: PADRAO, logos: {}, configurada: false };
		}

		const logos: Record<string, LogoDaMarca> = {};
		for (const a of arquivos.data ?? []) {
			logos[a.formato as string] = {
				url: a.url as string,
				descricao: (a.descricao as string | null) ?? null,
				largura: (a.largura as number | null) ?? null,
				altura: (a.altura as number | null) ?? null,
			};
		}

		return {
			textos: config.data
				? {
						nome: (config.data.nome as string) ?? PADRAO.nome,
						nome_curto: (config.data.nome_curto as string) ?? PADRAO.nome_curto,
						lema: (config.data.lema as string) ?? PADRAO.lema,
					}
				: PADRAO,
			logos,
			configurada: true,
		};
	} catch (e) {
		if (ehMigrationFaltando(e)) {
			return { textos: PADRAO, logos: {}, configurada: false };
		}
		return { textos: PADRAO, logos: {}, configurada: false };
	}
}
