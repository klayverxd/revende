"use client";

import type { TemaId } from "@/dados/catalogo";
import { ArteCapa, IconeSeta } from "./arte";
import { useNaTela } from "./ganchos";

/**
 * Capa divisória de seção.
 *
 * É só uma casca: título, subtítulo, chamada e tema vêm dos dados. Trocar a
 * época do ano é trocar o conteúdo e o `data-tema` — a forma não muda.
 * Quando `tema` não vem, a capa herda o tema da página (é a vaga sazonal).
 */
export function CapaSecao({
	tema,
	olho,
	titulo,
	subtitulo,
	chamada,
	alvo,
}: {
	tema?: TemaId;
	olho: string;
	titulo: string;
	subtitulo: string;
	chamada: string;
	alvo: string;
}) {
	const { ref, naTela } = useNaTela<HTMLDivElement>();

	return (
		<div ref={ref} className="br-capa camadas" data-tema={tema}>
			<div className="br-capa__faixa" />

			<div className="br-capa__pontos br-enfeite" aria-hidden="true">
				<span />
				<span />
				<span />
			</div>

			<div className="br-capa__arte" aria-hidden="true">
				<ArteCapa imprimir={naTela} />
			</div>

			<div className="br-capa__corpo">
				<p className="br-olho">{olho}</p>
				<h2 className="br-titulo br-titulo--capa">{titulo}</h2>
				<p className="br-apoio br-capa__sub">{subtitulo}</p>
				<a href={alvo} className="br-capa__chamada br-elev">
					{chamada}
					<IconeSeta />
				</a>
			</div>
		</div>
	);
}
