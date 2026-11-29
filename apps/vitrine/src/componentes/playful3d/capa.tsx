"use client";

/**
 * Capa divisória de seção.
 *
 * A arte é uma bancada isométrica: uma plataforma neutra com as peças da
 * própria coleção em cima, impressas no filamento da estação. Trocar o tema
 * não troca a arte — troca o rolo. É isso que prova que a direção é coringa
 * sem ter uma capa diferente desenhada para cada data.
 *
 * As peças sobem camada por camada quando a capa entra na tela, uma vez só,
 * em cascata de 90 ms. Antes disso ficam recortadas por `p3-aguardando`, que
 * o `prefers-reduced-motion` desliga no CSS da amostra.
 */
import type { CSSProperties } from "react";
import type { Produto, TemaId } from "@/dados/catalogo";
import { Botao } from "./botao";
import { useAoEntrar } from "./ganchos";
import { bloco } from "./iso";
import { Peca } from "./pecas";

/** Plataforma da capa: calculada uma vez, no módulo. */
const PLATAFORMA = bloco({ l: 150, p: 92, a: 11 });

interface PropsCapa {
	/** Fixa o tema só desta seção; sem isso ela herda o tema da página. */
	tema?: TemaId;
	selo: string;
	titulo: string;
	subtitulo: string;
	chamada: string;
	/** Até três peças da coleção, em cima da plataforma. */
	pecas: Produto[];
	/** Cor do filamento da estação — as peças da capa saem nela. */
	tinta: string;
	id?: string;
}

export function Capa({ tema, selo, titulo, subtitulo, chamada, pecas, tinta, id }: PropsCapa) {
	const [ref, entrou] = useAoEntrar<HTMLDivElement>();

	return (
		<section className="p3-capa camadas" data-tema={tema} id={id}>
			<div className="p3-capa-texto">
				<span className="p3-capa-selo">{selo}</span>
				<h2 className="p3-capa-titulo">{titulo}</h2>
				<p className="p3-capa-sub">{subtitulo}</p>
				<Botao tom="tema">{chamada}</Botao>
			</div>

			<div className="p3-capa-cena" ref={ref}>
				<svg className="p3-capa-plataforma" viewBox="-112 -74 224 136" aria-hidden="true" focusable="false">
					<g className="p3-tom" style={{ "--p3-cor": "#dde4f2" } as CSSProperties}>
						<polygon points={PLATAFORMA.esq} className="p3-f p3-f-esq" />
						<polygon points={PLATAFORMA.esq} className="p3-cam p3-cam-esq" />
						<polygon points={PLATAFORMA.dir} className="p3-f p3-f-dir" />
						<polygon points={PLATAFORMA.dir} className="p3-cam p3-cam-dir" />
						<polygon points={PLATAFORMA.topo} className="p3-f p3-f-topo" />
					</g>
				</svg>

				<div className="p3-capa-fila">
					{pecas.slice(0, 3).map((produto, i) => (
						<div
							key={produto.id}
							className={`p3-capa-item ${entrou ? "imprimindo" : "p3-aguardando"}`}
							style={{ animationDelay: `${i * 90}ms` }}
						>
							<Peca produto={produto.id} cor={tinta} />
						</div>
					))}
				</div>
			</div>
		</section>
	);
}
