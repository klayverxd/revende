"use client";

import { AlertTriangle } from "lucide-react";
import { Input } from "@/components/ui";
import { HINT, LABEL } from "@/components/ui/field-classes";
import { fmtBRL, fmtPct, parseNum } from "@/lib/format";
import type { ResultadoCusto } from "@/modules/custo";
import { lucroNoConsignado, lucroPorHora } from "@/modules/custo/preco";

/**
 * O caminho inverso: a loja diz o preço, você descobre o lucro.
 *
 * É como a conversa acontece de verdade — a parceira fala "aqui eu vendo a
 * R$8" e a pergunta é se vale. Calcular o preço a partir do markup não
 * responde isso, e era a única direção que a calculadora tinha.
 */

interface Props {
	readonly custo: ResultadoCusto;
	readonly preco: string;
	readonly onPreco: (v: string) => void;
	readonly comissaoPct: number;
	readonly onComissaoPct: (v: number) => void;
}

export default function ConsignadoInverso({
	custo,
	preco,
	onPreco,
	comissaoPct,
	onComissaoPct,
}: Props) {
	const valor = parseNum(preco);
	const r = lucroNoConsignado(custo, valor, comissaoPct / 100);
	const porHora = lucroPorHora(custo, r.lucro);
	const temPreco = valor > 0 && custo.unidade.total > 0;

	return (
		<div className="flex flex-col gap-4">
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<Input
					label="Preço de prateleira"
					type="number"
					step="0.5"
					suffix="R$"
					hint="O que a loja parceira vai cobrar do cliente."
					value={preco}
					onChange={e => onPreco(e.target.value)}
				/>
				<div className="flex flex-col gap-1.5">
					<label htmlFor="comissao-consignado" className={LABEL}>
						Comissão do consignatário
					</label>
					<div className="flex h-10 items-center gap-3 sm:h-9">
						<input
							id="comissao-consignado"
							type="range"
							min={5}
							max={50}
							step={5}
							value={comissaoPct}
							onChange={e => onComissaoPct(Number(e.target.value))}
							aria-valuetext={`${comissaoPct}%`}
							aria-describedby="comissao-consignado-dica"
							className="h-1.5 flex-1 cursor-pointer rounded-full accent-primary outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
						/>
						<output
							htmlFor="comissao-consignado"
							className="w-10 text-right text-sm font-medium text-ink tabular-nums"
						>
							{comissaoPct}%
						</output>
					</div>
					<p id="comissao-consignado-dica" className={HINT}>
						Fica com o estabelecimento; você recebe {100 - comissaoPct}%.
					</p>
				</div>
			</div>

			{temPreco ? (
				<div
					className={`rounded-nested bg-canvas p-4 ${
						r.abaixoDoCusto ? "ring-1 ring-warning/50" : ""
					}`}
				>
					<dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm @lg:grid-cols-4">
						<Numero rotulo="Comissão da loja" valor={fmtBRL(r.comissao)} />
						<Numero rotulo="Você recebe" valor={fmtBRL(r.recebido)} />
						<Numero rotulo="Custo da peça" valor={fmtBRL(custo.unidade.total)} />
						<Numero
							rotulo="Lucro por peça"
							valor={fmtBRL(r.lucro)}
							destaque
							alerta={r.abaixoDoCusto}
						/>
					</dl>

					<p className="mt-3 border-t border-hairline pt-3 text-sm text-ink/75">
						{r.abaixoDoCusto ? (
							<span className="flex items-start gap-2">
								<AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
								<span>
									A {fmtBRL(valor)} você <strong className="font-medium">perde</strong>{" "}
									{fmtBRL(Math.abs(r.lucro))} por peça. Para empatar, a prateleira precisa
									ser de ao menos {fmtBRL(custo.unidade.total / (1 - comissaoPct / 100))}.
								</span>
							</span>
						) : (
							<>
								É um lucro real de{" "}
								<strong className="font-medium text-ink">{fmtPct(r.markupReal / 100)}</strong>{" "}
								sobre o custo
								{porHora > 0 && (
									<>
										, ou{" "}
										<strong className="font-medium text-ink">{fmtBRL(porHora)}</strong> por
										hora de impressora ocupada
									</>
								)}
								.
							</>
						)}
					</p>
				</div>
			) : (
				<p className="rounded-nested bg-canvas px-4 py-6 text-center text-sm text-ink/75">
					Informe o preço que a loja vai cobrar para ver quanto sobra.
				</p>
			)}
		</div>
	);
}

function Numero({
	rotulo,
	valor,
	destaque,
	alerta,
}: {
	rotulo: string;
	valor: string;
	destaque?: boolean;
	alerta?: boolean;
}) {
	return (
		<div>
			<dt className="text-mid-gray">{rotulo}</dt>
			<dd
				className={`mt-0.5 tabular-nums ${
					destaque ? "text-lg font-semibold" : "font-medium"
				} ${alerta ? "text-warning" : "text-ink"}`}
			>
				{valor}
			</dd>
		</div>
	);
}
