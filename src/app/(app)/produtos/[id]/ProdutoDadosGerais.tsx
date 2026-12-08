"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card } from "@/components/ui";
import { fmtBRL, fmtDataHora, fmtPct, fmtQtd, fmtTempo } from "@/lib/format";
import ProdutoModal from "../ProdutoModal";

interface Modelo {
	modelo_id: string;
	codigo: string;
	nome: string;
	descricao?: string | null;
	custo_producao?: number | null;
	estoque_minimo?: number | null;
	ativo: boolean;
	preco_unitario?: number | null;
	preco_atacado?: number | null;
	qtd_minima_atacado?: number | null;
	foto_url?: string | null;
}

interface UltimoCalculo {
	calculo_id: string;
	created_at: string;
	equipamento_id: string | null;
	materias_primas: { materia_prima_id: string; quantidade: number }[] | null;
	custo_extra_id: string | null;
	tempo_impressao_min: number;
	quantidade: number;
	num_placas: number | null;
	custo_energia: number;
	custo_materias_primas: number;
	custo_depreciacao: number;
	custo_falhas: number;
	custo_extra: number | null;
	custo_total: number;
	custo_unitario: number;
	pct_falhas: number;
	config_equipamento: { nome: string } | null;
}

interface Props {
	readonly modelo: Modelo;
	readonly ultimoCalculo: UltimoCalculo | null;
	/** A galeria, montada pela página: depende de migration, e a página decide. */
	readonly fotos: React.ReactNode;
}

/** Rótulo em cima, valor embaixo — o par de um `<dl>` de ficha. */
function Campo({
	rotulo,
	children,
	className = "",
}: Readonly<{ rotulo: React.ReactNode; children: React.ReactNode; className?: string }>) {
	return (
		<div className={className}>
			<dt className="mb-0.5 text-xs tracking-wide text-mid-gray uppercase">{rotulo}</dt>
			<dd className="text-ink">{children}</dd>
		</div>
	);
}

/** Uma linha da composição do custo, como na calculadora. */
function LinhaCusto({ rotulo, valor }: Readonly<{ rotulo: string; valor: number | null }>) {
	return (
		<div className="flex items-baseline justify-between gap-3 py-1">
			<dt className="text-mid-gray">{rotulo}</dt>
			<dd className="text-ink tabular-nums">{fmtBRL(valor)}</dd>
		</div>
	);
}

interface UltimoCalculoCardProps {
	readonly calculo: UltimoCalculo;
	readonly aoPreencherCalculadora: () => void;
}

function UltimoCalculoCard({ calculo, aoPreencherCalculadora }: UltimoCalculoCardProps) {
	const composicao: { rotulo: string; valor: number }[] = [
		{ rotulo: "Energia", valor: calculo.custo_energia },
		{ rotulo: "Matéria-prima", valor: calculo.custo_materias_primas },
		{ rotulo: "Depreciação", valor: calculo.custo_depreciacao },
		{ rotulo: "Falhas", valor: calculo.custo_falhas },
	];
	if (calculo.custo_extra != null && calculo.custo_extra > 0) {
		composicao.push({ rotulo: "Custo extra", valor: calculo.custo_extra });
	}

	return (
		<div className="mt-2 flex flex-col gap-3 rounded-nested bg-canvas p-4">
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div className="min-w-0">
					<h3 className="text-sm font-semibold text-ink">Último cálculo vinculado</h3>
					<p className="mt-0.5 text-xs text-ink/70">{fmtDataHora(calculo.created_at)}</p>
				</div>
				<Button size="sm" variant="outline" onClick={aoPreencherCalculadora}>
					Preencher calculadora
				</Button>
			</div>

			<dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
				<div>
					<dt className="mb-0.5 text-xs text-ink/70">Equipamento</dt>
					<dd className="text-ink">{calculo.config_equipamento?.nome ?? "—"}</dd>
				</div>
				<div>
					<dt className="mb-0.5 text-xs text-ink/70">Tempo de impressão</dt>
					<dd className="text-ink tabular-nums">{fmtTempo(calculo.tempo_impressao_min)}</dd>
				</div>
				<div>
					<dt className="mb-0.5 text-xs text-ink/70">Placas</dt>
					<dd className="text-ink tabular-nums">{fmtQtd(calculo.num_placas ?? 1)}</dd>
				</div>
				<div>
					<dt className="mb-0.5 text-xs text-ink/70">Qtd total</dt>
					<dd className="text-ink tabular-nums">{fmtQtd(calculo.quantidade)} un.</dd>
				</div>
				<div>
					<dt className="mb-0.5 text-xs text-ink/70">Média de falhas</dt>
					<dd className="text-ink tabular-nums">{fmtPct(calculo.pct_falhas)}</dd>
				</div>
			</dl>

			<dl className="border-t border-hairline pt-2 text-xs">
				{composicao.map(linha => (
					<LinhaCusto key={linha.rotulo} rotulo={linha.rotulo} valor={linha.valor} />
				))}
				<div className="mt-1 flex items-baseline justify-between gap-3 border-t border-hairline pt-2 text-sm">
					<dt className="font-medium text-ink">Total do lote</dt>
					<dd className="font-semibold text-ink tabular-nums">{fmtBRL(calculo.custo_total)}</dd>
				</div>
				<div className="flex items-baseline justify-between gap-3 pt-1 text-sm">
					<dt className="font-medium text-accent">Por unidade</dt>
					<dd className="font-semibold text-accent tabular-nums">
						{fmtBRL(calculo.custo_unitario)}
					</dd>
				</div>
			</dl>
		</div>
	);
}

export default function ProdutoDadosGerais({ modelo, ultimoCalculo, fotos }: Props) {
	const [editOpen, setEditOpen] = useState(false);
	const router = useRouter();

	function preencherCalculadora() {
		if (!ultimoCalculo) return;
		const primeiraMateria = ultimoCalculo.materias_primas?.[0];
		const qtdTotal = ultimoCalculo.quantidade;
		const placas = ultimoCalculo.num_placas ?? 1;
		const custoExtraUnitario =
			ultimoCalculo.custo_extra != null && qtdTotal > 0
				? ultimoCalculo.custo_extra / qtdTotal
				: 0;
		const load = {
			equipamento_id: ultimoCalculo.equipamento_id ?? "",
			tempo_impressao_min: ultimoCalculo.tempo_impressao_min,
			num_placas: placas,
			quantidade_total: qtdTotal,
			materia_prima_id: primeiraMateria?.materia_prima_id ?? "",
			materia_qtd_internal: primeiraMateria?.quantidade ?? 0,
			custo_extra_id: ultimoCalculo.custo_extra_id,
			custo_extra_unitario: custoExtraUnitario,
			// Todas, não só a primeira: com duas, a calculadora reabre em
			// placas diferentes em vez de perder a segunda.
			materias: ultimoCalculo.materias_primas ?? [],
		};
		localStorage.setItem("calculadora_load", JSON.stringify(load));
		router.push("/calculadora");
	}

	return (
		<Card
			title="Dados gerais"
			action={
				<Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
					Editar
				</Button>
			}
			className="flex max-w-xl flex-col gap-5"
		>
			{fotos}

			<dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
				<Campo rotulo="Código">
					<span className="font-mono">{modelo.codigo}</span>
				</Campo>
				<Campo rotulo="Status">
					<Badge variant={modelo.ativo ? "success" : "neutral"}>
						{modelo.ativo ? "Ativo" : "Inativo"}
					</Badge>
				</Campo>
				<Campo rotulo="Nome" className="col-span-2">
					<span className="uppercase">{modelo.nome}</span>
				</Campo>
				{modelo.descricao && (
					<Campo rotulo="Descrição" className="col-span-2">
						{modelo.descricao}
					</Campo>
				)}
				<Campo rotulo="Custo de produção">
					<span className="tabular-nums">{fmtBRL(modelo.custo_producao)}</span>
				</Campo>
				<Campo rotulo="Estoque mínimo">
					<span className="tabular-nums">{fmtQtd(modelo.estoque_minimo ?? 0)} un.</span>
				</Campo>
				<Campo rotulo="Varejo (≥1 un.)">
					<span className="font-medium tabular-nums">{fmtBRL(modelo.preco_unitario)}</span>
				</Campo>
				<Campo
					rotulo={
						<>
							Atacado
							{modelo.qtd_minima_atacado != null && (
								<span className="ml-1 font-normal normal-case">
									(≥{fmtQtd(modelo.qtd_minima_atacado)} un.)
								</span>
							)}
						</>
					}
				>
					<span className="font-medium tabular-nums">{fmtBRL(modelo.preco_atacado)}</span>
				</Campo>
			</dl>

			<ProdutoModal
				open={editOpen}
				onClose={() => setEditOpen(false)}
				produto={{
					modelo_id: modelo.modelo_id,
					nome: modelo.nome,
					codigo: modelo.codigo,
					descricao: modelo.descricao,
					custo_producao: modelo.custo_producao,
					estoque_minimo: modelo.estoque_minimo,
					preco_unitario: modelo.preco_unitario,
					preco_atacado: modelo.preco_atacado,
					qtd_minima_atacado: modelo.qtd_minima_atacado,
				}}
			/>

			{ultimoCalculo && (
				<UltimoCalculoCard
					calculo={ultimoCalculo}
					aoPreencherCalculadora={preencherCalculadora}
				/>
			)}
		</Card>
	);
}
