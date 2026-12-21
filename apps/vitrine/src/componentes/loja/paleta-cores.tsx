"use client";

import { useState, type CSSProperties } from "react";
import { etiquetasDaCor, temBrilho, tintaCss, type CorFilamento } from "@/dados/cores";

/**
 * A PALETA DA FICHA: as mesmas cores do leque da home ("Nossas cores"), em
 * versão de bolso — uma bolinha de carretel por cor, a mesma `.lj-cor` da
 * escolha de cor, ao lado dos detalhes da peça.
 *
 * Existe porque quase toda descrição fecha com "a cor você escolhe no
 * pedido", e até aqui a ficha não mostrava cor nenhuma: o cliente tinha de
 * voltar para a home e achar o leque para saber o que pedir.
 *
 * É só para ver, não escolhe nada: o carrinho não guarda cor de peça que
 * não tem cores próprias, e a cor é dita no pedido. Tocar numa bolinha
 * mostra o nome embaixo — sem depender de passar o mouse, que no celular não
 * existe (o `title` fica de brinde para quem está de mouse).
 *
 * As cores vêm de `cores_publicas`: só os tons com rolo ativo, então a
 * paleta acompanha a prateleira sozinha.
 */
export function PaletaCores({ cores }: { readonly cores: readonly CorFilamento[] }) {
	const [sel, setSel] = useState<number | null>(null);
	if (cores.length === 0) return null;
	const atual = sel === null ? null : cores[sel];
	const etiquetas = atual ? etiquetasDaCor(atual) : [];

	return (
		<div>
			<h2 className="lj-h3">Cores disponíveis</h2>
			<p className="lj-mini mt-1">Toque numa cor para ver o nome. A que você quiser, é só dizer no pedido.</p>

			<div className="lj-paleta mt-3" role="group" aria-label="Cores disponíveis">
				{cores.map((c, i) => (
					<button
						key={c.nome}
						type="button"
						className="lj-cor"
						data-tinta=""
						data-translucida={c.translucida ? "" : undefined}
						data-brilho={temBrilho(c) ? "" : undefined}
						style={{ "--tinta": tintaCss(c) } as CSSProperties}
						aria-pressed={sel === i}
						aria-label={[c.nome, ...etiquetasDaCor(c)].join(", ")}
						title={c.nome}
						onClick={() => setSel(sel === i ? null : i)}
					/>
				))}
			</div>

			{/* Altura reservada de uma linha: o nome entra sem empurrar a página. */}
			<p className="lj-mini lj-paleta-nome mt-1" aria-live="polite">
				{atual ? (
					<>
						<strong className="text-[var(--lj-tinta)]">{atual.nome}</strong>
						{etiquetas.length > 0 && <> · {etiquetas.join(" · ")}</>}
					</>
				) : (
					`${cores.length} cores com filamento aqui agora.`
				)}
			</p>
		</div>
	);
}
