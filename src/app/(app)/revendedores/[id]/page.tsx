import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeftRight } from "lucide-react";
import { Card, MigrationPendente, Stat } from "@/components/ui";
import { buttonClasses } from "@/components/ui/button-classes";
import { fmtBRL } from "@/lib/format";
import { carregarOuPedirMigration } from "@/lib/queries/erro";
import { carregarEstadoDaLoja } from "@/lib/queries/consignado";
import { CopiarLinkExtrato } from "./CopiarLinkExtrato";
import UltimasMovimentacoes from "./UltimasMovimentacoes";

interface Props {
	readonly params: Promise<{ id: string }>;
}

/**
 * A visão geral da loja: contato, link do portal, indicadores e as últimas
 * movimentações.
 *
 * Lia `envio`/`envio_item` até 2026-12-02 — e por isso mostrava o retrato
 * congelado na data em que a migration 030 converteu os envios. Agora os
 * cinco números saem do livro, do mesmo jeito que a aba Saldo.
 */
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

	const [estado, { data: acertosRaw }] = await Promise.all([
		carregarOuPedirMigration(() => carregarEstadoDaLoja(id)),
		supabase
			.from("acerto")
			.select("valor_a_receber, valor_liquido, valor_repassado, status, modelo_acerto")
			.eq("revendedor_id", id)
			.is("deleted_at", null),
	]);

	const telefone = (revendedor.telefone as string | null) ?? null;
	const email = (revendedor.email as string | null) ?? null;

	const cabecalho = (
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
				<Link href={`/revendedores/${id}/saldo`} className={buttonClasses()}>
					<ArrowLeftRight aria-hidden />
					Movimentar
				</Link>
				<CopiarLinkExtrato
					revendedorId={id}
					token={revendedor.extrato_token as string}
					ativo={(revendedor.extrato_ativo as boolean | null) ?? true}
				/>
			</div>
		</div>
	);

	if (!estado.pronto) {
		return (
			<div className="flex flex-col gap-6">
				{cabecalho}
				<MigrationPendente
					arquivo="supabase/migrations/029_consignado_livro.sql"
					oQueCria="o livro de movimentações por loja, as conferências e o preço com data de vigência"
					detalhe={estado.detalhe}
					conferencia="supabase/consultas/conferir_consignado.sql"
				/>
			</div>
		);
	}

	const resumo = estado.dados.totais;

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

	const kpis = [
		{ label: "Na loja", value: `${estado.dados.parado.pecas} un.` },
		{ label: "Entregue", value: `${resumo.entregue} un.` },
		{ label: "Vendido", value: `${resumo.vendido} un.` },
		{ label: "Giro", value: `${resumo.giro}%` },
		{ label: "Acertos pendentes", value: fmtBRL(acertosPendentes) },
		{ label: "Receita gerada", value: fmtBRL(receitaGerada) },
	];

	return (
		<div className="flex flex-col gap-6">
			{cabecalho}

			<Card>
				<div className="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-6">
					{kpis.map(kpi => (
						<Stat
							key={kpi.label}
							rotulo={kpi.label}
							valor={<span className="text-lg sm:text-2xl">{kpi.value}</span>}
						/>
					))}
				</div>
			</Card>

			<Card
				title="Últimas movimentações"
				action={
					<Link
						href={`/revendedores/${id}/saldo`}
						className={buttonClasses({ variant: "outline", size: "sm" })}
					>
						Ver tudo
					</Link>
				}
			>
				<UltimasMovimentacoes movimentos={estado.dados.linhaDoTempo.slice(0, 6)} />
			</Card>
		</div>
	);
}
