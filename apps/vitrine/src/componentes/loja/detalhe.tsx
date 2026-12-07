"use client";

import { useState } from "react";
import { linkProduto, type Cor, type Produto } from "@/dados/loja";
import { Sacola, Whats } from "./arte";
import { useCarrinho } from "./carrinho";

/**
 * A parte da ficha que reage ao toque: escolher a cor e jogar no carrinho.
 *
 * A cor fica aqui e não no carrinho global de propósito — é uma escolha da
 * página, e levá-la para o contexto faria cada cartão da grade re-renderizar
 * quando alguém troca de cor na ficha.
 */
export function AcoesProduto({ produto }: { produto: Produto }) {
	const { adicionar, abrir } = useCarrinho();
	const [cor, setCor] = useState<Cor | null>(produto.cores[0] ?? null);

	return (
		<div>
			{produto.cores.length > 1 && (
				<div className="mt-6">
					<p className="lj-olho mb-2">Cor</p>
					<div className="flex flex-wrap gap-1">
						{produto.cores.map(c => (
							<button
								key={c.hex}
								type="button"
								className="lj-cor"
								style={{ "--cor": c.hex } as React.CSSProperties}
								aria-pressed={cor?.hex === c.hex}
								aria-label={`Cor ${c.nome}`}
								title={c.nome}
								onClick={() => setCor(c)}
							/>
						))}
					</div>
					{/* "Outras cores sob consulta" vai na mesma linha da escolhida:
					    sozinha, ocupava uma linha inteira por meia frase. */}
					<p className="lj-mini mt-2">
						{cor && <>Escolhida: {cor.nome} · </>}Outras cores sob consulta
					</p>
				</div>
			)}

			<div className="mt-7 flex flex-col gap-3 sm:flex-row">
				<button
					type="button"
					className="lj-btn flex-1"
					onClick={() => {
						adicionar(produto, cor);
						abrir();
					}}
				>
					<Sacola tamanho={18} />
					Adicionar ao carrinho
				</button>
				<a
					className="lj-btn lj-btn-claro flex-1"
					href={linkProduto(produto)}
					target="_blank"
					rel="noopener noreferrer"
				>
					<Whats tamanho={18} />
					Tirar uma dúvida
				</a>
			</div>
		</div>
	);
}
