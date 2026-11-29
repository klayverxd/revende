"use client";

import { AlertTriangle } from "lucide-react";
import { fmtBRL, fmtPct, fmtQtd } from "@/lib/format";
import { precoPorPeca, type ModoExtra, type ResultadoCusto } from "@/modules/custo";
import {
	abaixoDoPiso,
	arredondarPreco,
	markupParaQuantidade,
	precoNoCanal,
	type Canal,
	type FaixaAtacado,
	type Piso,
} from "@/modules/custo/preco";

/**
 * Uma tabela só, com os canais em colunas.
 *
 * Antes eram três tabelas repetidas — venda direta, Shopee e consignado —
 * com a tabela da Shopee escrita no código. Agora os canais vêm da
 * configuração: comissão, taxa fixa, faixas por preço e arredondamento são
 * do cadastro, e acrescentar o Mercado Livre é cadastrar uma linha.
 *
 * O preço de cada canal é calculado a partir do MESMO líquido, então o ganho
 * por peça é igual em todos — só a etiqueta muda. É por isso que "Você ganha"
 * aparece uma vez só.
 */

interface Props {
	readonly custo: ResultadoCusto;
	readonly canais: readonly Canal[];
	readonly markups: readonly number[];
	readonly markupDestacado: number;
	readonly modoExtra: ModoExtra;
	readonly piso: Piso;
	readonly faixasAtacado: readonly FaixaAtacado[];
	readonly markupVarejoPct: number;
	readonly quantidade: number;
	/** 1 para "por peça", a quantidade para "o lote". */
	readonly fator: number;
	readonly visao: "peca" | "lote";
}

function fmtLucro(pct: number) {
	return fmtPct(pct, { fracao: false, casas: Number.isInteger(pct) ? 0 : 1 });
}

export default function TabelaPrecos({
	custo,
	canais,
	markups,
	markupDestacado,
	modoExtra,
	piso,
	faixasAtacado,
	markupVarejoPct,
	quantidade,
	fator,
	visao,
}: Props) {
	const markupAtacado = markupParaQuantidade(faixasAtacado, quantidade, markupVarejoPct);
	const temAtacado = faixasAtacado.length > 0 && markupAtacado !== markupVarejoPct;

	const linhas = markups.map(pct => {
		const p = precoPorPeca(custo, pct, modoExtra);
		return {
			pct,
			ganho: p.ganho,
			margem: p.margemSobrePreco,
			/** O líquido que todo canal precisa devolver. */
			liquido: p.preco,
			furaPiso: abaixoDoPiso(p.preco, piso),
			canais: canais.map(c => ({
				id: c.id,
				nome: c.nome,
				...precoNoCanal(p.preco, c),
			})),
		};
	});

	return (
		<>
			{/* ── Piso e atacado ──────────────────────────────────────────── */}
			<div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-nested bg-canvas px-4 py-3 text-sm">
				<span className="text-ink/75">
					Preço mínimo{" "}
					<strong className="font-semibold text-ink tabular-nums">
						{fmtBRL(arredondarPreco(piso.preco, "nenhum"))}
					</strong>{" "}
					<span className="text-mid-gray">({fmtLucro(piso.markupPct)} sobre o custo)</span>
				</span>
				{temAtacado && (
					<span className="text-ink/75">
						Atacado para {fmtQtd(quantidade)} peças:{" "}
						<strong className="font-semibold text-ink">{fmtLucro(markupAtacado)}</strong>
					</span>
				)}
			</div>

			<div className="-mx-4 mt-4 overflow-x-auto sm:-mx-5">
				<table className="w-full text-sm">
					<caption className="sr-only">
						{visao === "lote"
							? `Preço do lote de ${quantidade} peças em cada canal, para cada lucro sobre o custo`
							: "Preço por peça em cada canal de venda, para cada lucro sobre o custo"}
					</caption>
					<thead>
						<tr className="border-b border-hairline text-xs font-medium text-mid-gray">
							<th scope="col" className="py-2 pr-2 pl-4 text-left font-medium sm:pl-5">
								Lucro
							</th>
							<th scope="col" className="hidden px-2 py-2 text-right font-medium sm:table-cell">
								Você ganha
							</th>
							{canais.map((c, i) => (
								<th
									key={c.id}
									scope="col"
									className={`px-2 py-2 text-right font-medium ${
										i === canais.length - 1 ? "pr-4 sm:pr-5" : ""
									}`}
								>
									{c.nome}
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{linhas.map(linha => {
							const destacada = linha.pct === markupDestacado;
							return (
								<tr
									key={linha.pct}
									className={`border-b border-hairline tabular-nums last:border-0 ${
										destacada ? "bg-primary-soft" : "hover:bg-surface-alt"
									}`}
								>
									<th
										scope="row"
										className={`py-2.5 pr-2 pl-4 text-left align-top sm:pl-5 ${
											destacada ? "font-semibold text-accent" : "font-medium text-ink"
										}`}
									>
										<span className="inline-flex items-center gap-1.5">
											{fmtLucro(linha.pct)}
											{linha.furaPiso && (
												<AlertTriangle
													className="size-3.5 shrink-0 text-warning"
													aria-label="Abaixo do preço mínimo"
												/>
											)}
										</span>
										{destacada && <span className="sr-only"> (lucro desejado)</span>}
										<span className="block text-xs font-normal text-ink/65 sm:hidden">
											+{fmtBRL(linha.ganho * fator)}
										</span>
									</th>
									<td className="hidden px-2 py-2.5 text-right align-top text-ink/75 sm:table-cell">
										+{fmtBRL(linha.ganho * fator)}
										<span className="block text-xs text-ink/55">
											{fmtPct(linha.margem)} do preço
										</span>
									</td>
									{linha.canais.map((c, i) => (
										<td
											key={c.id}
											className={`px-2 py-2.5 text-right align-top text-ink ${
												i === linha.canais.length - 1 ? "pr-4 sm:pr-5" : ""
											} ${destacada ? "font-semibold" : "font-medium"}`}
										>
											{fmtBRL(c.preco * fator)}
											{c.comissao > 0 && (
												<span className="hidden text-xs font-normal text-ink/65 sm:block">
													{c.rotulo}
												</span>
											)}
										</td>
									))}
								</tr>
							);
						})}
					</tbody>
				</table>
			</div>

			{linhas.some(l => l.furaPiso) && (
				<p className="mt-4 flex items-start gap-2 text-sm text-ink/75">
					<AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
					<span>
						As linhas marcadas ficam abaixo do preço mínimo de{" "}
						{fmtBRL(piso.preco)} por peça. É onde a margem escorre sem ninguém decidir —
						um desconto de 30% sobre um lucro de 40% deixa a peça saindo quase no custo.
					</span>
				</p>
			)}

			<p className="mt-4 text-xs text-mid-gray">
				Em todos os canais você recebe o mesmo por peça: a comissão e a taxa fixa de cada um
				já estão somadas ao preço, pela conta inversa.
			</p>
		</>
	);
}
