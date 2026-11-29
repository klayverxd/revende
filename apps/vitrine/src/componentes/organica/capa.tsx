"use client";

import type { TemaId } from "@/dados/catalogo";
import { MotivoTema } from "./arte";
import { useAoEntrar } from "./usar-ao-entrar";

/**
 * Capa divisória de seção.
 *
 * Tudo o que ela mostra vem de dado (título, subtítulo, chamada e tema): na
 * loja de verdade isto é uma linha da tabela de seções, e trocar de época do
 * ano é trocar linha, não código.
 *
 * O enfeite entra "sendo impresso", uma vez só. O texto nunca: ele aparece
 * de cara, porque é ele que vende.
 */
export function CapaSecao({
	tema,
	titulo,
	subtitulo,
	chamada,
	etiqueta,
}: {
	tema: TemaId;
	titulo: string;
	subtitulo: string;
	chamada: string;
	etiqueta: string;
}) {
	const { ref, visivel } = useAoEntrar<HTMLElement>();

	return (
		<section ref={ref} data-tema={tema} className="o-capa camadas">
			{/* enfeite: blobs e motivo da época, impressos camada por camada */}
			<div
				className={`pointer-events-none absolute inset-0${visivel ? " imprimindo" : ""}`}
				aria-hidden="true"
			>
				<span
					className="o-capa__blob"
					style={{ width: 190, height: 170, top: -54, right: -56 }}
				/>
				<span
					className="o-capa__blob"
					style={{ width: 120, height: 110, bottom: -42, left: -38, opacity: 0.1 }}
				/>
				<span className="o-destaque absolute right-4 top-4 opacity-80">
					<MotivoTema tema={tema} tamanho={52} />
				</span>
				<span className="o-destaque absolute bottom-5 right-7 opacity-45">
					<MotivoTema tema={tema} tamanho={26} />
				</span>
			</div>

			<div className="o-capa__conteudo max-w-[30ch]">
				<p className="text-[15px] font-semibold uppercase tracking-[0.12em] opacity-70">
					{etiqueta}
				</p>
				<h2 className="o-capa__titulo mt-1">{titulo}</h2>
				<p className="mt-2 text-[17px] leading-snug">{subtitulo}</p>
				<button type="button" className="o-botao o-botao--tema mt-5">
					{chamada}
					<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
						<path
							d="M5 12h13M12 6l6 6-6 6"
							fill="none"
							stroke="currentColor"
							strokeWidth="2.6"
							strokeLinecap="round"
							strokeLinejoin="round"
						/>
					</svg>
				</button>
			</div>
		</section>
	);
}
