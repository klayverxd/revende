import ConfigCalculadoraView, {
	type EquipamentoRow,
	type MateriaPrimaRow,
	type CustoExtraRow,
} from "./ConfigCalculadoraView";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "@/components/ui";
import { buttonClasses } from "@/components/ui/button-classes";

export default async function ConfigCalculadoraPage() {
	const supabase = await createClient();

	const [
		{ data: energia },
		{ data: equipamentos },
		{ data: materias },
		{ data: custosExtras },
	] = await Promise.all([
		supabase
			.from("config_energia")
			.select("id, preco_kwh, pct_falhas")
			.order("updated_at", { ascending: false })
			.limit(1)
			.maybeSingle(),
		supabase
			.from("config_equipamento")
			.select(
				"equipamento_id, nome, potencia_watts, depreciacao_hora, valor_maquina, tempo_meses, horas_por_dia, dias_por_mes, ativa"
			)
			.is("deleted_at", null)
			.order("nome"),
		supabase
			.from("config_materia_prima")
			.select(
				"materia_prima_id, nome, preco_por_unidade, unidade_medida, ativo"
			)
			.is("deleted_at", null)
			.order("nome"),
		supabase
			.from("config_custo_extra")
			.select("custo_extra_id, nome, valor, ativo")
			.is("deleted_at", null)
			.order("nome"),
	]);

	return (
		<div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
			<PageHeading
				titulo="Configurações da calculadora"
				descricao="Energia, equipamentos, matérias-primas e custos extras — a base de todo cálculo."
				acao={
					<Link href="/calculadora" className={buttonClasses({ variant: "outline" })}>
						<ArrowLeft aria-hidden />
						Voltar à calculadora
					</Link>
				}
			/>

			<ConfigCalculadoraView
				precoKwh={(energia?.preco_kwh as number | null) ?? 0}
				pctFalhasPadrao={(energia?.pct_falhas as number | null) ?? 0.05}
				equipamentos={(equipamentos ?? []) as unknown as EquipamentoRow[]}
				materias={(materias ?? []) as unknown as MateriaPrimaRow[]}
				custosExtras={(custosExtras ?? []) as unknown as CustoExtraRow[]}
			/>
		</div>
	);
}
