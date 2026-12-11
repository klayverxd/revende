"use client";

import { Check, Minus, Pencil } from "lucide-react";
import { Button, RowActionsMenu } from "@/components/ui";
import type { Rolo } from "@/lib/queries/filamentos";
import {
	fracaoDoRolo,
	ROTULO_SITUACAO,
	situacaoRolo,
	type Limites,
	type SituacaoRolo,
} from "@/modules/filamento/estoque";
import { EXPLICACAO_NATUREZA, seloDaNatureza } from "@/modules/filamento/natureza";

/**
 * O cartão de um rolo.
 *
 * Substitui a linha da planilha, e a amostra de cor grande é o que faz achar
 * o rolo certo numa grade de 109. O Nº é o maior elemento porque é o que está
 * escrito na etiqueta do carretel: é por ele que se confere o rolo na mão.
 *
 * AS AÇÕES SÃO TRÊS, E SÓ TRÊS. A primeira versão tinha seis botões em fila,
 * o cartão não cabia quatro por linha e as ações raras disputavam espaço com
 * a única que se usa toda hora. Agora:
 *
 *   −100 g    o ajuste do dia a dia, e o único botão cheio
 *   o peso    é o botão de definir o peso exato — o lápis fica colado no
 *             número, que é o que a pessoa olha quando quer mudá-lo
 *   Acabou    fecha a vida do rolo; leve, porque é uma vez por rolo
 *
 * Corrigir, duplicar e excluir são raras e foram para o menu do canto.
 */

const COR_BARRA: Record<SituacaoRolo, string> = {
	ACABANDO: "bg-danger",
	MEDIO: "bg-warning",
	OK: "bg-success",
};

const COR_TEXTO: Record<SituacaoRolo, string> = {
	ACABANDO: "text-danger",
	MEDIO: "text-warning",
	OK: "text-mid-gray",
};

export default function CartaoRolo({
	rolo,
	limites,
	ocupado,
	aoAjustar,
	aoDefinirPeso,
	aoBaixar,
	aoCorrigir,
	aoDuplicar,
	aoExcluir,
}: {
	readonly rolo: Rolo;
	readonly limites: Limites;
	readonly ocupado: boolean;
	readonly aoAjustar: (delta: number) => void;
	readonly aoDefinirPeso: () => void;
	readonly aoBaixar: () => void;
	readonly aoCorrigir: () => void;
	readonly aoDuplicar: () => void;
	readonly aoExcluir: () => void;
}) {
	const situacao = situacaoRolo(rolo.gramas, limites);
	const selo = seloDaNatureza(rolo.natureza, rolo.cores);
	const fracao = fracaoDoRolo(rolo.gramas);
	const vazio = rolo.gramas === 0;

	return (
		<article className="flex flex-col gap-3 rounded-card border border-hairline bg-paper p-3 shadow-card">
			<div className="flex items-start gap-2.5">
				{/*
				 * A amostra leva um anel por dentro: branco, transparente e prata
				 * desapareceriam no papel claro, e preto, no tema escuro.
				 */}
				<span
					aria-hidden
					className="mt-0.5 size-9 shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgb(127_127_127/0.45)]"
					style={{ background: rolo.fundo }}
				/>

				<div className="min-w-0 flex-1">
					<div className="flex items-baseline gap-1.5">
						<span className="text-lg leading-none font-semibold text-ink tabular-nums">
							{rolo.numero}
						</span>
						<span className="truncate text-sm font-medium text-ink">{rolo.tom}</span>
					</div>
					<p className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-mid-gray">
						<span className="truncate">
							{rolo.tipo} · {rolo.marca}
						</span>
						{/*
						 * Bicolor, degradê e outlet ficam escritos no rolo, não só na
						 * bolinha: quem pega o rolo para um pedido precisa saber que a
						 * peça vai sair com duas cores, ou que aquela cor não volta.
						 */}
						{selo && (
							<span
								title={EXPLICACAO_NATUREZA[rolo.natureza]}
								className="shrink-0 rounded-full border border-hairline px-1.5 py-px text-xs leading-4 font-medium text-ink"
							>
								{selo}
							</span>
						)}
					</p>
				</div>

				<RowActionsMenu
					label={`Rolo ${rolo.numero}`}
					actions={[
						{ label: "Corrigir tipo, cor ou marca", onClick: aoCorrigir, disabled: ocupado },
						{ label: "Cadastrar outro igual", onClick: aoDuplicar, disabled: ocupado },
						{
							label: "Excluir (cadastro errado)",
							onClick: aoExcluir,
							variant: "danger",
							disabled: ocupado,
						},
					]}
				/>
			</div>

			<div>
				<div className="flex items-baseline justify-between gap-2">
					{/* O número é o botão: é nele que se clica para mudá-lo. */}
					<button
						type="button"
						onClick={aoDefinirPeso}
						disabled={ocupado}
						aria-label={`Definir o peso do rolo ${rolo.numero}`}
						className="group -mx-1 inline-flex cursor-pointer items-baseline gap-1.5 rounded-nested px-1 text-sm font-semibold text-ink tabular-nums transition-colors hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed"
					>
						{rolo.gramas} g
						<Pencil
							aria-hidden
							className="size-3.5 self-center text-mid-gray transition-colors group-hover:text-accent"
						/>
					</button>
					<span className={`shrink-0 text-xs font-medium ${COR_TEXTO[situacao]}`}>
						{ROTULO_SITUACAO[situacao]}
					</span>
				</div>

				<div
					className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-canvas"
					role="img"
					aria-label={`${rolo.gramas} gramas restantes, ${ROTULO_SITUACAO[situacao]}`}
				>
					<div
						className={`h-full rounded-full transition-[width] duration-200 ${COR_BARRA[situacao]}`}
						style={{ width: `${fracao * 100}%` }}
					/>
				</div>
			</div>

			<div className="flex items-center gap-2">
				<Button
					variant="outline"
					size="sm"
					className="flex-1"
					disabled={ocupado || vazio}
					onClick={() => aoAjustar(-100)}
					aria-label={`Tirar 100 gramas do rolo ${rolo.numero}`}
				>
					<Minus /> 100 g
				</Button>
				<Button
					variant="ghost"
					size="sm"
					disabled={ocupado}
					onClick={aoBaixar}
					className="text-mid-gray hover:text-ink"
				>
					<Check /> Acabou
				</Button>
			</div>
		</article>
	);
}
