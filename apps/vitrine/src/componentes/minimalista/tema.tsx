"use client";

import { temas, type TemaId } from "@/dados/catalogo";

/**
 * O seletor da época.
 *
 * Fica logo abaixo do herói, ainda na primeira tela do celular, porque é a
 * prova da direção: trocar a época muda três tokens (destaque, fundo da capa e
 * desenho) e não mexe em mais nada — a letra, a grade e os cartões continuam
 * idênticos.
 *
 * Em linha que quebra, e não em trilho rolável: são quatro opções que o dono
 * precisa ver de uma vez, e em 360px um trilho esconderia metade delas.
 */
export function SeletorTema({
	atual,
	aoTrocar,
}: {
	atual: TemaId;
	aoTrocar: (t: TemaId) => void;
}) {
	return (
		<section aria-labelledby="mi-tema-rotulo">
			<p id="mi-tema-rotulo" className="mi-olho">
				A mesma loja, vestida para
			</p>
			<div className="mt-3 flex flex-wrap gap-2">
				{temas.map(t => (
					<button
						key={t.id}
						type="button"
						className="mi-chip"
						aria-pressed={t.id === atual}
						onClick={() => aoTrocar(t.id)}
					>
						<span data-tema={t.id} className="mi-ponto" aria-hidden="true" />
						{t.nome}
					</button>
				))}
			</div>
		</section>
	);
}
