import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { carregarOuPedirMigration, exigirSemErro } from "@/lib/queries/erro";
import { MigrationPendente, PageHeading, TabsNav } from "@/components/ui";
import { buttonClasses } from "@/components/ui/button-classes";
import PrecoConfigView, {
	type CanalRow,
	type EmbalagemRow,
	type FaixaAtacadoRow,
	type FaixaCanalRow,
	type InsumoRow,
	type MaoDeObraRow,
} from "./PrecoConfigView";

const ABAS = [
	{ href: "/calculadora/config", label: "Custos", exata: true },
	{ href: "/calculadora/config/preco", label: "Preço e canais" },
];

async function carregar() {
	const supabase = await createClient();
	const [preco, canais, faixasCanal, atacado, maoDeObra, insumos, embalagens] =
		await Promise.all([
			supabase
				.from("config_preco")
				.select("markup_varejo_pct, markup_atacado_pct, markup_minimo_pct")
				.maybeSingle(),
			supabase
				.from("config_canal")
				.select("canal_id, nome, slug, comissao_pct, taxa_fixa, arredondamento, ordem")
				.is("deleted_at", null)
				.order("ordem"),
			supabase
				.from("config_canal_faixa")
				.select("faixa_id, canal_id, ate_valor, comissao_pct, taxa_fixa"),
			supabase
				.from("config_faixa_atacado")
				.select("faixa_id, a_partir_de, markup_pct")
				.order("a_partir_de"),
			supabase
				.from("config_mao_de_obra")
				.select("tipo_id, nome, valor_hora, ordem")
				.is("deleted_at", null)
				.order("ordem"),
			supabase
				.from("config_insumo")
				.select("insumo_id, nome, custo_unitario, unidade")
				.is("deleted_at", null)
				.order("nome"),
			supabase
				.from("config_embalagem")
				.select("embalagem_id, nome, custo, canal_id, padrao")
				.is("deleted_at", null)
				.order("nome"),
		]);

	exigirSemErro(canais.error, "Canais de venda");
	exigirSemErro(preco.error, "Configuração de preço");
	exigirSemErro(faixasCanal.error, "Faixas de canal");
	exigirSemErro(atacado.error, "Faixas de atacado");
	exigirSemErro(maoDeObra.error, "Mão de obra");
	exigirSemErro(insumos.error, "Insumos");
	exigirSemErro(embalagens.error, "Embalagens");

	return {
		markups: {
			markup_varejo_pct: Number(preco.data?.markup_varejo_pct ?? 300),
			markup_atacado_pct: Number(preco.data?.markup_atacado_pct ?? 175),
			markup_minimo_pct: Number(preco.data?.markup_minimo_pct ?? 80),
		},
		canais: (canais.data ?? []) as unknown as CanalRow[],
		faixasCanal: (faixasCanal.data ?? []) as unknown as FaixaCanalRow[],
		faixasAtacado: (atacado.data ?? []) as unknown as FaixaAtacadoRow[],
		maoDeObra: (maoDeObra.data ?? []) as unknown as MaoDeObraRow[],
		insumos: (insumos.data ?? []) as unknown as InsumoRow[],
		embalagens: (embalagens.data ?? []) as unknown as EmbalagemRow[],
	};
}

export default async function PrecoConfigPage() {
	const r = await carregarOuPedirMigration(carregar);

	return (
		<div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
			<PageHeading
				titulo="Preço e canais"
				descricao="Markups, preço mínimo, atacado, canais de venda, mão de obra, insumos e embalagem."
				acao={
					<Link href="/calculadora" className={buttonClasses({ variant: "outline" })}>
						<ArrowLeft aria-hidden />
						Voltar à calculadora
					</Link>
				}
			/>

			<TabsNav abas={ABAS} label="Configurações da calculadora" />

			{r.pronto ? (
				<PrecoConfigView {...r.dados} />
			) : (
				<MigrationPendente
					arquivo="supabase/migrations/028_calculadora.sql"
					oQueCria="os canais de venda, o preço mínimo, as faixas de atacado, a mão de obra, os insumos e a embalagem"
					detalhe={r.detalhe}
					conferencia="supabase/consultas/conferir_calculadora.sql"
				/>
			)}
		</div>
	);
}
