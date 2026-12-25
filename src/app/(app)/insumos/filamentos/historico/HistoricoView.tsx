"use client";

import { useMemo, useTransition } from "react";
import {
	Bar,
	BarChart,
	CartesianGrid,
	Legend,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";
import { Button, Card, DataTable, EmptyState, Stat, useToast, type ColunaTabela } from "@/components/ui";
import { fmtData } from "@/lib/format";
import type { DadosFilamentos, Rolo } from "@/lib/queries/filamentos";
import { consumoPorMes, ordenarAcabados, rotuloMes } from "@/modules/filamento/estoque";
import { reabrirRolo } from "../actions";
import { mensagemDeErro } from "@/lib/mensagem-erro";

/**
 * O histórico: o que já acabou, e em que ritmo.
 *
 * O gráfico é o que a planilha não conseguia mostrar de verdade — ela tinha a
 * contagem por mês numa coluna lateral, que ninguém olha. Aqui ele responde a
 * pergunta que importa na hora de comprar: quanto eu gasto por mês, e de quê.
 */

const CORES_TIPO = ["var(--color-primary)", "var(--color-accent)", "var(--color-mid-gray)"];

/**
 * Dias entre a entrada e o fim. Datas em texto `YYYY-MM-DD`, subtraídas como
 * UTC dos dois lados: o fuso se cancela e o resultado não escorrega um dia.
 */
function diasDeVida(r: Rolo): number | null {
	if (!r.data_fim || !r.data_entrada) return null;
	const inicio = Date.parse(`${r.data_entrada}T00:00:00Z`);
	const fim = Date.parse(`${r.data_fim}T00:00:00Z`);
	if (!Number.isFinite(inicio) || !Number.isFinite(fim) || fim < inicio) return null;
	return Math.round((fim - inicio) / 86400000);
}

export default function HistoricoView({ dados }: { dados: DadosFilamentos }) {
	const { showToast } = useToast();
	const [ocupado, iniciar] = useTransition();

	const acabados = useMemo(
		() => ordenarAcabados(dados.rolos.filter(r => r.status === "ACABADO")),
		[dados.rolos],
	);

	/**
	 * A posição de cada rolo nessa ordem, para a coluna "Acabou em": ordenar
	 * pelo texto da data voltaria a empatar os rolos do mesmo dia.
	 */
	const posicao = useMemo(
		() => new Map(acabados.map((r, i) => [r.rolo_id, acabados.length - i])),
		[acabados],
	);

	const tipos = dados.tipos.map(t => t.nome);

	const meses = useMemo(
		() => consumoPorMes(acabados.map(r => ({ dataFim: r.data_fim, tipo: r.tipo }))),
		[acabados],
	);

	/** Só os meses com data entram no gráfico; "sem data" não tem onde cair. */
	const serie = meses
		.filter(m => m.mes !== null)
		.map(m => ({
			mes: rotuloMes(m.mes),
			...Object.fromEntries(tipos.map(t => [t, m.porTipo[t] ?? 0])),
		}));

	const semData = meses.find(m => m.mes === null)?.rolos ?? 0;

	const mediaMensal =
		serie.length > 0
			? Math.round((acabados.length - semData) / serie.length)
			: 0;

	/**
	 * Quanto um rolo durou, da entrada até acabar.
	 *
	 * Substituiu o "quanto sobrava": aquele número era o erro da estimativa, e
	 * chamá-lo de sobra fazia a tela dizer que se joga filamento fora. Este
	 * responde a pergunta que de fato se faz na hora de comprar — quanto tempo
	 * um rolo dura aqui.
	 */
	const duracoes = acabados
		.map(diasDeVida)
		.filter((d): d is number => d !== null);
	const duracaoMedia =
		duracoes.length > 0
			? Math.round(duracoes.reduce((s, d) => s + d, 0) / duracoes.length)
			: null;

	function rodar(acao: () => Promise<void>, ok: string) {
		iniciar(async () => {
			try {
				await acao();
				showToast(ok, "success");
			} catch (e) {
				showToast(mensagemDeErro(e, "Deu erro"), "error");
			}
		});
	}

	const colunas: ColunaTabela<Rolo>[] = [
		{
			id: "numero",
			cabecalho: "Nº",
			alinhamento: "direita",
			larguraClasse: "w-16",
			ordenarPor: r => r.numero,
			celula: r => r.numero,
		},
		{
			id: "cor",
			cabecalho: "Cor",
			ordenarPor: r => `${r.grupo} ${r.tom}`,
			celula: r => (
				<span className="flex items-center gap-2">
					<span
						aria-hidden
						className="size-4 shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgb(127_127_127/0.45)]"
						style={{ background: r.fundo }}
					/>
					<span className="truncate text-ink">{r.tom}</span>
				</span>
			),
		},
		{
			id: "tipo",
			cabecalho: "Tipo",
			soDesktop: true,
			ordenarPor: r => r.tipo,
			celula: r => r.tipo,
		},
		{
			id: "marca",
			cabecalho: "Marca",
			soDesktop: true,
			ordenarPor: r => r.marca,
			celula: r => r.marca,
		},
		{
			id: "fim",
			cabecalho: "Acabou em",
			ordenarPor: r => posicao.get(r.rolo_id) ?? 0,
			celula: r => (r.data_fim ? fmtData(r.data_fim) : "—"),
		},
		{
			id: "durou",
			cabecalho: "Durou",
			alinhamento: "direita",
			soDesktop: true,
			ordenarPor: r => diasDeVida(r) ?? -1,
			celula: r => {
				const dias = diasDeVida(r);
				return dias === null ? "—" : `${dias} ${dias === 1 ? "dia" : "dias"}`;
			},
		},
		{
			id: "acao",
			cabecalho: "",
			larguraClasse: "w-24",
			celula: r => (
				<Button
					variant="ghost"
					size="sm"
					disabled={ocupado}
					onClick={() => {
						if (!confirm(`Reabrir o rolo ${r.numero} e devolvê-lo ao estoque?`)) return;
						rodar(() => reabrirRolo(r.rolo_id), `Rolo ${r.numero} voltou ao estoque`);
					}}
					className="text-xs"
				>
					Reabrir
				</Button>
			),
		},
	];

	if (acabados.length === 0) {
		return (
			<Card>
				<EmptyState
					titulo="Nenhum rolo acabou ainda"
					descricao="Quando um rolo terminar, dê baixa no estoque — ele vem para cá e começa a contar o consumo por mês."
				/>
			</Card>
		);
	}

	return (
		<>
			<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
				<Card>
					<Stat rotulo="Rolos que acabaram" valor={acabados.length} />
				</Card>
				<Card>
					<Stat
						rotulo="Por mês, em média"
						valor={mediaMensal}
						nota={serie.length > 0 ? `em ${serie.length} ${serie.length === 1 ? "mês" : "meses"}` : undefined}
					/>
				</Card>
				<Card>
					<Stat
						rotulo="Duração média"
						valor={duracaoMedia === null ? "—" : `${duracaoMedia} dias`}
						nota={
							duracaoMedia === null
								? "falta data de entrada"
								: "da entrada até acabar"
						}
					/>
				</Card>
				<Card>
					<Stat
						rotulo="Sem data"
						valor={semData}
						nota={semData > 0 ? "vieram da planilha" : "nenhum"}
					/>
				</Card>
			</div>

			{serie.length > 0 && (
				<Card title="Consumo por mês" description="Rolos que acabaram, por tipo.">
					<div className="h-64 w-full">
						<ResponsiveContainer width="100%" height="100%">
							<BarChart data={serie} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
								<CartesianGrid strokeDasharray="3 3" stroke="var(--color-hairline)" vertical={false} />
								<XAxis
									dataKey="mes"
									tick={{ fontSize: 12, fill: "var(--color-mid-gray)" }}
									tickLine={false}
									axisLine={{ stroke: "var(--color-hairline)" }}
								/>
								<YAxis
									allowDecimals={false}
									tick={{ fontSize: 12, fill: "var(--color-mid-gray)" }}
									tickLine={false}
									axisLine={false}
								/>
								<Tooltip
									contentStyle={{
										backgroundColor: "var(--color-paper)",
										border: "1px solid var(--color-hairline)",
										borderRadius: "var(--radius-nested)",
										color: "var(--color-ink)",
										fontSize: 13,
									}}
									cursor={{ fill: "var(--color-canvas)" }}
								/>
								<Legend wrapperStyle={{ fontSize: 12 }} />
								{tipos.map((t, i) => (
									<Bar
										key={t}
										dataKey={t}
										stackId="tipo"
										fill={CORES_TIPO[i % CORES_TIPO.length]}
										/* Sem teto, um mês sozinho ocupa a largura toda e some:
										   deixa de parecer barra e vira fundo do gráfico. */
										maxBarSize={72}
										radius={i === tipos.length - 1 ? [4, 4, 0, 0] : undefined}
									/>
								))}
							</BarChart>
						</ResponsiveContainer>
					</div>
					{semData > 0 && (
						<p className="mt-3 text-xs text-mid-gray">
							{semData} registro(s) sem data não entram no gráfico — vieram da planilha
							assim. Dá para corrigir reabrindo o rolo e dando baixa de novo com a data
							certa.
						</p>
					)}
				</Card>
			)}

			<Card title="Rolos que acabaram">
				<DataTable
					titulo="Histórico de rolos"
					colunas={colunas}
					linhas={acabados}
					chave={r => r.rolo_id}
				/>
			</Card>
		</>
	);
}
