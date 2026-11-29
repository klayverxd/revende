"use client";

import { temas, type TemaId } from "@/dados/catalogo";
import { MotivoTema } from "./arte";

/**
 * Seletor de tema sazonal — o teste da direção, não um recurso da loja.
 *
 * Trocar aqui muda o atributo `data-tema` da página inteira. O que se move é
 * a cor do selo, o fundo da capa e o motivo. A serifa, a grade, a moldura do
 * cartão e a barra de baixo ficam exatamente onde estão: é por isso que a
 * direção serve para Natal, para o Dia dos Professores e para um batizado sem
 * virar outra loja em cada data.
 */
export function SeletorTema({
	atual,
	aoTrocar,
}: {
	atual: TemaId;
	aoTrocar: (t: TemaId) => void;
}) {
	return (
		<div className="t-moldura p-4">
			<p className="t-serif text-[17px]">A mesma loja, o ano inteiro</p>
			<p className="t-suave mt-1 text-[15px]">
				Troque a época e veja o que muda: a cor do selo, o fundo da capa e o motivo. A
				letra, a grade e os cartões não se mexem.
			</p>

			<div className="trilho mt-3 gap-2" role="group" aria-label="Tema sazonal da página">
				{temas.map(t => (
					<button
						key={t.id}
						type="button"
						className="t-chip gap-2"
						aria-pressed={t.id === atual}
						onClick={() => aoTrocar(t.id)}
					>
						<span
							data-tema={t.id}
							style={{ color: t.id === atual ? "currentColor" : "var(--tema-destaque)" }}
							className="inline-flex"
						>
							<MotivoTema tema={t.id} tamanho={18} />
						</span>
						{t.nome}
					</button>
				))}
			</div>
		</div>
	);
}
