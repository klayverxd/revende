"use client";

import { X } from "lucide-react";
import type { GrupoCor } from "@/lib/queries/filamentos";

/**
 * O filtro de cor, visto.
 *
 * Era um `<select>` com 21 nomes, e procurar "Verde" numa lista de palavras é
 * o oposto do que se faz com filamento: ninguém pensa "verde oliva", pensa na
 * cor. Aqui as amostras ficam à vista e filtrar é tocar na cor.
 *
 * Três regras que valem explicar:
 *
 * 1. **Só aparece a cor que existe na seleção atual.** Marcar "Silk" reduz a
 *    fileira às cores que existem em Silk. Mostrar apagada a cor inexistente
 *    ocupava espaço para dizer "não". A exceção é uma cor já escolhida que
 *    ficou sem rolo: ela continua visível, senão não haveria como desmarcar.
 *
 * 2. **Dá para escolher várias.** Entre cores vale OU — azul OU verde —, que
 *    é como se procura filamento: "qualquer coisa fria serve".
 *
 * 3. **Dual color e tricolor mostram as cores de verdade**, em degradê. Antes
 *    a amostra vinha do grupo, e os quatro multicolores eram a mesma bolinha.
 */
export default function FiltroCores({
	grupos,
	contagem,
	escolhidos,
	aoMudar,
}: {
	readonly grupos: GrupoCor[];
	/** Quantos rolos cada grupo traria com os outros filtros valendo. */
	readonly contagem: Map<string, number>;
	readonly escolhidos: string[];
	readonly aoMudar: (grupos: string[]) => void;
}) {
	const visiveis = grupos.filter(
		g => (contagem.get(g.nome) ?? 0) > 0 || escolhidos.includes(g.nome),
	);
	const total = [...contagem.values()].reduce((s, n) => s + n, 0);

	function alternar(nome: string) {
		aoMudar(
			escolhidos.includes(nome)
				? escolhidos.filter(n => n !== nome)
				: [...escolhidos, nome],
		);
	}

	if (visiveis.length === 0) return null;

	return (
		<div className="flex items-center gap-2">
			<button
				type="button"
				aria-pressed={escolhidos.length === 0}
				onClick={() => aoMudar([])}
				className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-sm transition-colors ${
					escolhidos.length === 0
						? "bg-primary font-medium text-white"
						: "text-mid-gray hover:bg-canvas hover:text-ink"
				}`}
			>
				{escolhidos.length === 0 ? (
					<>
						Todas
						<span className="ml-1.5 text-xs tabular-nums opacity-70">{total}</span>
					</>
				) : (
					<span className="flex items-center gap-1">
						<X aria-hidden className="size-3.5" />
						{escolhidos.length} {escolhidos.length === 1 ? "cor" : "cores"}
					</span>
				)}
			</button>

			{/*
			 * Rola na horizontal no celular. `overflow-y-hidden` junto porque
			 * pedir rolagem num eixo transforma `visible` em `auto` no outro, e o
			 * anel de selecionado (que passa de 2px para fora) criaria uma barra
			 * de rolagem VERTICAL numa fileira de bolinhas.
			 */}
			<div className="-my-1 flex min-w-0 flex-1 gap-1.5 overflow-x-auto overflow-y-hidden overscroll-x-contain py-1">
				{visiveis.map(g => {
					const quantos = contagem.get(g.nome) ?? 0;
					const ativo = escolhidos.includes(g.nome);
					return (
						<button
							key={g.grupo_id}
							type="button"
							aria-pressed={ativo}
							aria-label={`${g.nome}, ${quantos} ${quantos === 1 ? "rolo" : "rolos"}`}
							title={`${g.nome} · ${quantos}`}
							onClick={() => alternar(g.nome)}
							className={`size-7 shrink-0 cursor-pointer rounded-full transition-[transform,box-shadow] duration-150 ${
								ativo
									? "scale-110 shadow-[inset_0_0_0_1px_rgb(127_127_127/0.45),0_0_0_2px_var(--color-paper),0_0_0_4px_var(--color-primary)]"
									: "shadow-[inset_0_0_0_1px_rgb(127_127_127/0.45)] hover:scale-110"
							}`}
							style={{ background: g.fundo }}
						/>
					);
				})}
			</div>
		</div>
	);
}
