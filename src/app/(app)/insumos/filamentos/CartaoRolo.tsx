"use client";

import { Check, Copy, Minus, Pencil } from "lucide-react";
import { Button } from "@/components/ui";
import type { Rolo } from "@/lib/queries/filamentos";
import {
	fracaoDoRolo,
	ROTULO_SITUACAO,
	situacaoRolo,
	type Limites,
	type SituacaoRolo,
} from "@/modules/filamento/estoque";

/**
 * O cartão de um rolo.
 *
 * Substitui a linha da planilha e é a diferença prática do módulo: a amostra
 * de cor grande é o que faz achar o rolo certo numa grade de 109, e os
 * atalhos de −50 g e −100 g são o que torna possível ajustar o peso de pé,
 * ao lado da impressora, sem abrir nada.
 *
 * O Nº é o maior elemento do cartão porque é o que está escrito na etiqueta
 * do carretel: é por ele que se confere o rolo que está na mão.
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
}: {
	readonly rolo: Rolo;
	readonly limites: Limites;
	readonly ocupado: boolean;
	readonly aoAjustar: (delta: number) => void;
	readonly aoDefinirPeso: () => void;
	readonly aoBaixar: () => void;
	readonly aoCorrigir: () => void;
	readonly aoDuplicar: () => void;
}) {
	const situacao = situacaoRolo(rolo.gramas, limites);
	const fracao = fracaoDoRolo(rolo.gramas);

	return (
		<article className="flex flex-col gap-3 rounded-card border border-hairline bg-paper p-3 shadow-card">
			<div className="flex items-start gap-3">
				{/*
				 * A amostra leva um anel por dentro: branco, transparente e prata
				 * desapareceriam no papel claro, e preto, no tema escuro.
				 */}
				<span
					aria-hidden
					className="mt-0.5 size-10 shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgb(127_127_127/0.45)]"
					style={{ backgroundColor: rolo.grupoCor }}
				/>

				<div className="min-w-0 flex-1">
					<div className="flex items-baseline gap-2">
						<span className="text-lg leading-none font-semibold text-ink tabular-nums">
							{rolo.numero}
						</span>
						<span className="truncate text-sm font-medium text-ink">{rolo.tom}</span>
					</div>
					<p className="mt-1 truncate text-xs text-mid-gray">
						{rolo.tipo} · {rolo.marca}
					</p>
				</div>

				<span className={`shrink-0 text-xs font-medium ${COR_TEXTO[situacao]}`}>
					{ROTULO_SITUACAO[situacao]}
				</span>
			</div>

			<div>
				<div className="flex items-baseline justify-between gap-2">
					<span className="text-sm font-semibold text-ink tabular-nums">
						{rolo.gramas} g
					</span>
					<span className="text-xs text-mid-gray">{Math.round(fracao * 100)}%</span>
				</div>
				<div
					className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-canvas"
					role="img"
					aria-label={`${rolo.gramas} gramas restantes, ${ROTULO_SITUACAO[situacao]}`}
				>
					<div
						className={`h-full rounded-full transition-[width] duration-200 ${COR_BARRA[situacao]}`}
						style={{ width: `${fracao * 100}%` }}
					/>
				</div>
			</div>

			<div className="flex flex-wrap items-center gap-1">
				<Button
					variant="outline"
					size="sm"
					disabled={ocupado || rolo.gramas === 0}
					onClick={() => aoAjustar(-50)}
					aria-label={`Tirar 50 gramas do rolo ${rolo.numero}`}
				>
					<Minus /> 50
				</Button>
				<Button
					variant="outline"
					size="sm"
					disabled={ocupado || rolo.gramas === 0}
					onClick={() => aoAjustar(-100)}
					aria-label={`Tirar 100 gramas do rolo ${rolo.numero}`}
				>
					<Minus /> 100
				</Button>
				<Button
					variant="ghost"
					size="sm"
					disabled={ocupado}
					onClick={aoDefinirPeso}
					aria-label={`Definir o peso do rolo ${rolo.numero}`}
				>
					<Pencil />
				</Button>
				<Button
					variant="ghost"
					size="sm"
					disabled={ocupado}
					onClick={aoDuplicar}
					aria-label={`Cadastrar outro rolo igual ao ${rolo.numero}`}
				>
					<Copy />
				</Button>
				<Button
					variant="ghost"
					size="sm"
					disabled={ocupado}
					onClick={aoCorrigir}
					className="text-xs"
				>
					Corrigir
				</Button>
				<Button
					variant="outline"
					size="sm"
					disabled={ocupado}
					onClick={aoBaixar}
					className="ml-auto"
				>
					<Check /> Acabou
				</Button>
			</div>
		</article>
	);
}
