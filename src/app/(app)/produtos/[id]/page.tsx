import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { carregarOuPedirMigration, exigirSemErro } from "@/lib/queries/erro";
import { FotoUpload } from "@/components/ui";
import ProdutoDadosGerais from "./ProdutoDadosGerais";
import FotosProduto, { type FotoDoProduto } from "./FotosProduto";

interface Props {
	readonly params: Promise<{ id: string }>;
}

export default async function ProdutoPage({ params }: Props) {
	const { id } = await params;
	const supabase = await createClient();

	const [{ data: modelo }, { data: precoRow }, { data: atacadoRow }, { data: ultimoCalculo }] =
		await Promise.all([
			supabase
				.from("modelo")
				.select(
					"modelo_id, codigo, nome, descricao, custo_producao, estoque_minimo, ativo, foto_url"
				)
				.eq("modelo_id", id)
				.is("deleted_at", null)
				.single(),
			supabase
				.from("modelo_preco")
				.select("preco")
				.eq("modelo_id", id)
				.eq("quantidade_minima", 1)
				.eq("ativo", true)
				.is("deleted_at", null)
				.maybeSingle(),
			supabase
				.from("modelo_preco")
				.select("preco, quantidade_minima")
				.eq("modelo_id", id)
				.eq("rotulo", "Atacado")
				.eq("ativo", true)
				.is("deleted_at", null)
				.maybeSingle(),
			supabase
				.from("calculo_custo")
				.select(
					"calculo_id, created_at, equipamento_id, materias_primas, custo_extra_id, tempo_impressao_min, quantidade, num_placas, custo_energia, custo_materias_primas, custo_depreciacao, custo_falhas, custo_extra, custo_total, custo_unitario, pct_falhas, config_equipamento(nome)"
				)
				.eq("salvo_em_modelo_id", id)
				.order("created_at", { ascending: false })
				.limit(1)
				.maybeSingle(),
		]);

	if (!modelo) notFound();

	// A galeria depende da 037. Sem ela, a página abre igual, com a foto
	// única de antes e um aviso — o resto do produto não tem nada a ver com
	// a migration e não deve sumir por causa dela.
	const galeria = await carregarOuPedirMigration(async () => {
		const { data, error } = await supabase
			.from("modelo_foto")
			.select("foto_id, url")
			.eq("modelo_id", id)
			.is("deleted_at", null)
			.order("ordem")
			.order("created_at");
		exigirSemErro(error, "Fotos do produto");
		return (data ?? []) as FotoDoProduto[];
	});

	type RawCalculo = Omit<
		NonNullable<typeof ultimoCalculo>,
		"config_equipamento"
	> & {
		config_equipamento: { nome: unknown }[] | null;
	};

	const raw = ultimoCalculo as RawCalculo | null;
	const calculoNormalizado = raw
		? {
				...raw,
				config_equipamento:
					Array.isArray(raw.config_equipamento) &&
					raw.config_equipamento.length > 0
						? { nome: String(raw.config_equipamento[0].nome) }
						: null,
			}
		: null;

	return (
		<ProdutoDadosGerais
			modelo={{
				...modelo,
				preco_unitario: (precoRow?.preco ?? null) as number | null,
				preco_atacado: (atacadoRow?.preco ?? null) as number | null,
				qtd_minima_atacado: (atacadoRow?.quantidade_minima ?? null) as number | null,
			}}
			ultimoCalculo={calculoNormalizado}
			fotos={
				galeria.pronto ? (
					<FotosProduto modeloId={modelo.modelo_id} fotos={galeria.dados} />
				) : (
					<div className="flex flex-col gap-2">
						<FotoUpload modeloId={modelo.modelo_id} fotoUrl={modelo.foto_url ?? null} />
						<p className="text-xs text-mid-gray">
							Para pôr várias fotos no produto, aplique{" "}
							<code>supabase/migrations/037_modelo_foto.sql</code> no SQL Editor do Supabase.
						</p>
					</div>
				)
			}
		/>
	);
}
