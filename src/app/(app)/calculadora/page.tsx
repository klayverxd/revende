import Link from "next/link";
import { Settings2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { carregarConfigCalculadora, carregarPadroes } from "@/lib/queries/calculadora";
import { buttonClasses } from "@/components/ui/button-classes";
import CalculadoraView, {
	type EquipamentoAtivo,
	type MateriaPrimaAtiva,
	type ModeloOption,
	type CustoExtraAtivo,
} from "./CalculadoraView";

export default async function CalculadoraPage() {
	const supabase = await createClient();

	const [
		{ data: energia },
		{ data: equipamentos },
		{ data: materias },
		{ data: modelos },
		{ data: custosExtras },
		config,
		padroes,
	] = await Promise.all([
		supabase
			.from("config_energia")
			.select("preco_kwh, pct_falhas")
			.order("updated_at", { ascending: false })
			.limit(1)
			.maybeSingle(),
		supabase
			.from("config_equipamento")
			.select("equipamento_id, nome, potencia_watts, depreciacao_hora")
			.eq("ativa", true)
			.is("deleted_at", null)
			.order("nome"),
		supabase
			.from("config_materia_prima")
			.select("materia_prima_id, nome, preco_por_unidade, unidade_medida")
			.eq("ativo", true)
			.is("deleted_at", null)
			.order("nome"),
		supabase
			.from("modelo")
			.select("modelo_id, nome, codigo")
			.is("deleted_at", null)
			.order("nome"),
		supabase
			.from("config_custo_extra")
			.select("custo_extra_id, nome, valor")
			.eq("ativo", true)
			.is("deleted_at", null)
			.order("nome"),
		carregarConfigCalculadora(),
		carregarPadroes(),
	]);

	return (
		<div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
			<header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
				<div className="min-w-0">
					<h1 className="text-2xl font-semibold tracking-tight text-ink">
						Calculadora de custo
					</h1>
					<p className="mt-1 text-sm text-ink/70">
						Tempo e peso do fatiador viram custo por peça e preço em cada canal.
					</p>
				</div>
				<Link href="/calculadora/config" className={buttonClasses({ variant: "outline" })}>
					<Settings2 aria-hidden />
					Configurar custos
				</Link>
			</header>

			<CalculadoraView
				precoKwh={(energia?.preco_kwh as number | null) ?? 0}
				pctFalhasPadrao={(energia?.pct_falhas as number | null) ?? 0.05}
				equipamentos={((equipamentos ?? []) as unknown as EquipamentoAtivo[]).map(e => ({
					...e,
					padrao: e.equipamento_id === padroes.equipamentoId,
				}))}
				materias={((materias ?? []) as unknown as MateriaPrimaAtiva[]).map(m => ({
					...m,
					padrao: m.materia_prima_id === padroes.materiaId,
				}))}
				modelos={(modelos ?? []) as unknown as ModeloOption[]}
				custosExtras={(custosExtras ?? []) as unknown as CustoExtraAtivo[]}
				config={config}
			/>
		</div>
	);
}
