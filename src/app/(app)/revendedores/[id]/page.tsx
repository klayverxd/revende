import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Card, Stat } from "@/components/ui";
import { buttonClasses } from "@/components/ui/button-classes";
import { fmtBRL } from "@/lib/format";
import { CopiarLinkExtrato } from "./CopiarLinkExtrato";
import UltimosEnviosTable, { type UltimoEnvioRow } from "./UltimosEnviosTable";

interface Props {
	readonly params: Promise<{ id: string }>;
}

export default async function RevendedorVisaoGeralPage({ params }: Props) {
	const { id } = await params;
	const supabase = await createClient();

	const { data: revendedor } = await supabase
		.from("revendedor")
		.select("revendedor_id, nome, modelo_acerto, telefone, email, extrato_token, extrato_ativo")
		.eq("revendedor_id", id)
		.is("deleted_at", null)
		.single();

	if (!revendedor) notFound();

	const [{ data: enviosRaw }, { data: acertosRaw }] = await Promise.all([
		supabase
			.from("envio")
			.select(
				"envio_id, data_envio, status, envio_item(qtd_enviada, qtd_vendida)"
			)
			.eq("revendedor_id", id)
			.is("deleted_at", null)
			.order("data_envio", { ascending: false }),
		supabase
			.from("acerto")
			.select(
				"valor_a_receber, valor_liquido, valor_repassado, status, modelo_acerto"
			)
			.eq("revendedor_id", id)
			.is("deleted_at", null),
	]);

	// KPI calculations
	let totalEnviado = 0;
	let totalVendido = 0;

	for (const envio of enviosRaw ?? []) {
		const items = envio.envio_item as Array<{
			qtd_enviada: number;
			qtd_vendida: number | null;
		}>;
		for (const item of items ?? []) {
			totalEnviado += item.qtd_enviada ?? 0;
			if (["CONFERIDO", "ENCERRADO"].includes(envio.status as string)) {
				totalVendido += item.qtd_vendida ?? 0;
			}
		}
	}

	let receitaGerada = 0;
	let acertosPendentes = 0;

	for (const acerto of acertosRaw ?? []) {
		const val =
			acerto.modelo_acerto === "COMISSAO"
				? ((acerto.valor_liquido as number) ?? 0)
				: ((acerto.valor_a_receber as number) ?? 0);
		if (acerto.status === "PENDENTE") acertosPendentes += val;
		if (acerto.status === "RECEBIDO") receitaGerada += val;
	}

	const giro =
		totalEnviado > 0 ? Math.round((totalVendido / totalEnviado) * 100) : 0;

	const telefone = (revendedor.telefone as string | null) ?? null;
	const email = (revendedor.email as string | null) ?? null;

	// Últimos 5 envios
	const ultimos5: UltimoEnvioRow[] = (enviosRaw ?? []).slice(0, 5).map(envio => {
		const items = envio.envio_item as Array<{
			qtd_enviada: number;
			qtd_vendida: number | null;
		}>;
		return {
			envio_id: envio.envio_id as string,
			data_envio: envio.data_envio as string,
			status: envio.status as string,
			enviado: items.reduce((acc, i) => acc + (i.qtd_enviada ?? 0), 0),
			vendido: items.reduce((acc, i) => acc + (i.qtd_vendida ?? 0), 0),
			vendidoVisivel: ["CONFERIDO", "ENCERRADO"].includes(envio.status as string),
		};
	});

	const kpis = [
		{ label: "Total enviado", value: `${totalEnviado} un.` },
		{ label: "Total vendido", value: `${totalVendido} un.` },
		{ label: "Giro", value: `${giro}%` },
		{ label: "Receita gerada", value: fmtBRL(receitaGerada) },
		{ label: "Acertos pendentes", value: fmtBRL(acertosPendentes) },
	];

	return (
		<div className="flex flex-col gap-6">
			{/* Contato e ações */}
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div className="flex min-w-0 flex-col gap-0.5">
					{telefone && (
						<p className="text-sm text-ink/70">
							<span className="font-medium text-ink">Tel:</span> {telefone}
						</p>
					)}
					{email && (
						<p className="truncate text-sm text-ink/70">
							<span className="font-medium text-ink">E-mail:</span> {email}
						</p>
					)}
				</div>
				<div className="flex flex-wrap items-center gap-2">
					<Link href={`/envios/novo?revendedor=${id}`} className={buttonClasses()}>
						<Plus aria-hidden />
						Novo envio
					</Link>
					<CopiarLinkExtrato
						revendedorId={id}
						token={revendedor.extrato_token as string}
						ativo={(revendedor.extrato_ativo as boolean | null) ?? true}
					/>
				</div>
			</div>

			{/* Indicadores */}
			<Card>
				<div className="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-5">
					{kpis.map(kpi => (
						<Stat
							key={kpi.label}
							rotulo={kpi.label}
							valor={<span className="text-lg sm:text-2xl">{kpi.value}</span>}
						/>
					))}
				</div>
			</Card>

			{/* Últimos envios */}
			<Card
				title="Últimos envios"
				action={
					<Link
						href={`/envios?revendedor=${id}`}
						className={buttonClasses({ variant: "outline", size: "sm" })}
					>
						Ver todos
					</Link>
				}
			>
				<UltimosEnviosTable envios={ultimos5} />
			</Card>
		</div>
	);
}
