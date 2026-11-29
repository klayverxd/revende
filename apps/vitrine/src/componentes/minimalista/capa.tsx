"use client";

import type { TemaId } from "@/dados/catalogo";
import { useAoEntrar } from "./ao-entrar";
import { FioFigura, Seta } from "./fio";

/**
 * A capa divisória de uma seção.
 *
 * O mesmo componente serve a seção neutra e a sazonal: o que muda é o
 * `data-tema`, que troca três tokens (destaque, fundo e tinta). Tipografia,
 * grade e espaçamento ficam exatamente onde estavam — é isso que a direção
 * precisa provar.
 *
 * O gesto da tela é um só: o fio se dobra no desenho da época e se desenha
 * uma vez, quando a capa aparece.
 */
export function CapaSecao({
	tema,
	etiqueta,
	titulo,
	subtitulo,
	chamada,
	alvo,
}: {
	tema: TemaId;
	etiqueta: string;
	titulo: string;
	subtitulo: string;
	chamada: string;
	alvo: string;
}) {
	const { ref, visivel } = useAoEntrar<HTMLDivElement>();

	return (
		<div ref={ref} data-tema={tema} className="mi-capa">
			<div className="mi-capa-camadas camadas" aria-hidden="true" />
			<FioFigura tema={tema} visivel={visivel} className="mi-capa-figura" />

			<div className="mi-capa-texto">
				<p className="mi-olho">{etiqueta}</p>
				<h2 className="mi-h2 mt-2">{titulo}</h2>
				<p className="mi-suave mt-3 text-[1.0625rem] leading-relaxed">{subtitulo}</p>
				<a className="mi-link mt-3" href={alvo}>
					{chamada}
					<Seta />
				</a>
			</div>
		</div>
	);
}
