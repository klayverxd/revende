"use client";

import { temas, type TemaId } from "@/dados/catalogo";
import { MotivoTema } from "./arte";

/**
 * Seletor de tema sazonal.
 *
 * Existe para provar o que a direção promete: a pele muda (cor de destaque,
 * fundo de capa, motivo) e a base — tipografia, grade, card, barra — fica
 * exatamente onde estava. É um teste, não um componente da loja final.
 */
export function SeletorTema({
	atual,
	aoTrocar,
}: {
	atual: TemaId;
	aoTrocar: (t: TemaId) => void;
}) {
	return (
		<div>
			<p className="o-suave text-[15px] font-semibold">
				Prove que veste o ano todo — troque a época:
			</p>
			<div
				className="trilho o-trilho mt-2 gap-2"
				role="group"
				aria-label="Tema sazonal da página"
			>
				{temas.map(t => (
					<button
						key={t.id}
						type="button"
						className="o-chip"
						style={{ flexBasis: "auto", maxWidth: "none" }}
						aria-pressed={t.id === atual}
						onClick={() => aoTrocar(t.id)}
					>
						<span data-tema={t.id} className={t.id === atual ? undefined : "o-destaque"}>
							<MotivoTema tema={t.id} tamanho={20} />
						</span>
						{t.nome}
					</button>
				))}
			</div>
		</div>
	);
}
