"use client";

import { AlertTriangle } from "lucide-react";
import { arredondar, fmtBRL, fmtPct, fmtQtd } from "@/lib/format";
import { precoPorPeca, type ResultadoCusto } from "@/modules/custo";
import {
	abaixoDoPiso,
	faixaDaMargem,
	MARGEM_IDEAL,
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
 * configuração: comissão, taxa fixa e faixas por preço são do cadastro, e
 * acrescentar o Mercado Livre é cadastrar uma linha.
 *
 * O preço de cada canal é calculado a partir do MESMO líquido, então o ganho
 * por peça é igual em todos — só a etiqueta muda. É por isso que "Você ganha"
 * aparece uma vez só.
 *
 * **A ordem das colunas é a da leitura:** o preço de cada canal primeiro —
 * começando pela venda direta, que é o preço de todo dia — e "Você ganha" no
 * fim, como o resultado da linha. Com o ganho logo depois do lucro, os dois
 * primeiros números da linha diziam a mesma coisa duas vezes e empurravam
 * para a direita justamente o preço que se vai dizer ao cliente.
 *
 * **O lote é o preço da peça, em centavos, vezes a quantidade.** Multiplicar
 * a fração cheia dava um total quatro centavos acima da conta que qualquer
 * um faz de cabeça a partir do preço mostrado — e a de cabeça é a certa:
 * não se cobra fração de centavo por peça. A mensagem de orçamento usa a
 * mesma regra, e há teste prendendo as duas.
 *
 * **A margem tem coluna própria** (usuário, 2026-12-10), e a faixa ideal,
 * de 65% (atacado) a 75% (varejo), ganha um ponto verde. Antes ela vinha miúda ao lado de "Você
 * ganha", e o olho lia "300%" na primeira coluna sem ver que isso é 75% do
 * preço. É a coluna que responde "estou cobrando o suficiente?", e por isso
 * fecha a linha. A faixa é conferida linha a linha porque a argola repassada
 * muda a margem de um mesmo markup.
 *
 * **Sem arredondamento de canal.** O preço sai com centavos. Fechar em inteiro ou em
 * ,90 colapsava linhas: com custo de R$0,86, 50% e 100% de lucro davam os
 * mesmos R$2,00. A tabela existe para mostrar a diferença entre um markup e
 * outro, e era justamente ela que sumia.
 */

interface Props {
	readonly custo: ResultadoCusto;
	readonly canais: readonly Canal[];
	readonly markups: readonly number[];
	readonly markupDestacado: number;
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

/** 75% e 65% sem casa; 66,7% e 71,4% com uma, para a borda da faixa não enganar. */
function fmtMargem(frac: number) {
	const pts = frac * 100;
	return fmtPct(pts, { fracao: false, casas: Math.abs(pts - Math.round(pts)) < 0.05 ? 0 : 1 });
}

export default function TabelaPrecos({
	custo,
	canais,
	markups,
	markupDestacado,
	piso,
	faixasAtacado,
	markupVarejoPct,
	quantidade,
	fator,
	visao,
}: Props) {
	const markupAtacado = markupParaQuantidade(faixasAtacado, quantidade, markupVarejoPct);
	const temAtacado = faixasAtacado.length > 0 && markupAtacado !== markupVarejoPct;
	// A margem do atacado com a conta da peça (argola incluída), para comparar com os 65%.
	const margemAtacado = precoPorPeca(custo, markupAtacado).margemSobrePreco;

	const linhas = markups.map(pct => {
		const p = precoPorPeca(custo, pct);
		return {
			pct,
			ganho: p.ganho,
			margem: p.margemSobrePreco,
			faixa: faixaDaMargem(p.margemSobrePreco),
			furaPiso: abaixoDoPiso(p.preco, piso),
			canais: canais.map(c => ({ id: c.id, ...precoNoCanal(p.preco, c) })),
		};
	});

	const algumFura = linhas.some(l => l.furaPiso);

	return (
		<div className="flex flex-col gap-3">
			<div className="-mx-4 overflow-x-auto overscroll-x-contain sm:-mx-5">
				<table className="w-full text-sm">
					<caption className="sr-only">
						{visao === "lote"
							? `Preço do lote de ${quantidade} peças em cada canal, para cada lucro sobre o custo, com a margem sobre o preço`
							: "Preço por peça em cada canal de venda, para cada lucro sobre o custo, com a margem sobre o preço"}
					</caption>
					<thead>
						<tr className="border-b border-hairline text-xs font-medium text-mid-gray">
							<th scope="col" className="py-2 pr-2 pl-4 text-left font-medium sm:pl-5">
								Lucro
							</th>
							{canais.map(c => (
								<th key={c.id} scope="col" className="px-2 py-2 text-right font-medium">
									{c.nome}
								</th>
							))}
							<th scope="col" className="px-2 py-2 text-right font-medium">
								Você ganha
							</th>
							<th scope="col" className="px-2 py-2 pr-4 text-right font-medium sm:pr-5">
								Margem
							</th>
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
										className={`py-2 pr-2 pl-4 text-left align-middle whitespace-nowrap sm:pl-5 ${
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
									</th>
									{linha.canais.map(c => (
										<td
											key={c.id}
											className={`px-2 py-2 text-right align-middle whitespace-nowrap text-ink ${
												destacada ? "font-semibold" : "font-medium"
											}`}
										>
											{fmtBRL(arredondar(c.preco, 2) * fator)}
										</td>
									))}
									<td className="px-2 py-2 text-right align-middle whitespace-nowrap text-ink/75">
										{fmtBRL(arredondar(linha.ganho, 2) * fator)}
									</td>
									<td
										className={`px-2 py-2 pr-4 text-right align-middle whitespace-nowrap sm:pr-5 ${
											linha.faixa === "ideal" ? "font-medium text-ink" : "text-ink/75"
										}`}
									>
										<span className="inline-flex items-center gap-1.5">
											{linha.faixa === "ideal" && (
												<span aria-hidden className="size-1.5 shrink-0 rounded-full bg-success" />
											)}
											{fmtMargem(linha.margem)}
										</span>
										{linha.faixa === "ideal" && <span className="sr-only"> (margem ideal)</span>}
									</td>
								</tr>
							);
						})}
					</tbody>
				</table>
			</div>

			{/* ── O que a tabela não cabe dizer em cada linha ──────────────── */}
			<div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 px-4 text-xs text-mid-gray sm:px-5">
				<span className="inline-flex items-center gap-1.5 self-center">
					<span aria-hidden className="size-1.5 shrink-0 rounded-full bg-success" />
					<span>
						Margem ideal:{" "}
						<strong className="font-semibold text-ink tabular-nums">
							{fmtMargem(MARGEM_IDEAL.atacado)}
						</strong>{" "}
						no atacado,{" "}
						<strong className="font-semibold text-ink tabular-nums">
							{fmtMargem(MARGEM_IDEAL.varejo)}
						</strong>{" "}
						no varejo
					</span>
				</span>
				<span>
					Mínimo{" "}
					<strong className="font-semibold text-ink tabular-nums">
						{fmtBRL(piso.preco * fator)}
					</strong>{" "}
					({fmtLucro(piso.markupPct)})
				</span>
				{temAtacado && (
					<span>
						Atacado para {fmtQtd(quantidade)} peças:{" "}
						<strong className="font-semibold text-ink">{fmtLucro(markupAtacado)}</strong>{" "}
						({fmtMargem(margemAtacado)} de margem)
					</span>
				)}
				{canais.map(c =>
					c.comissaoFrac > 0 || c.taxaFixa > 0 ? (
						<span key={c.id}>
							{c.nome}:{" "}
							{c.faixas?.length
								? "taxa por faixa de preço"
								: `${fmtPct(c.comissaoFrac)}${c.taxaFixa > 0 ? ` + ${fmtBRL(c.taxaFixa)}` : ""}`}
						</span>
					) : null,
				)}
			</div>

			{algumFura && (
				<p className="flex items-start gap-2 px-4 text-xs text-ink/75 sm:px-5">
					<AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden />
					<span>
						As linhas marcadas ficam abaixo do preço mínimo. É onde a margem escorre sem
						ninguém decidir — um desconto de 30% sobre um lucro de 40% deixa a peça saindo
						quase no custo.
					</span>
				</p>
			)}
		</div>
	);
}
