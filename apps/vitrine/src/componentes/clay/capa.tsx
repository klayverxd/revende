"use client";

import type { CSSProperties } from "react";
import type { Secao, TemaId } from "@/dados/catalogo";
import { BolotasDeMassa } from "./arte";
import { useVisivelUmaVez } from "./usar-visivel";

/**
 * Capa divisória de seção: uma placa de massinha com a textura de camadas,
 * o título da coleção e a chamada.
 *
 * Contraste: a tinta é sempre `--barro-tinta` (#171a35), que dá de 14,6:1 a
 * 15,6:1 sobre as quatro cores de capa dos temas — inclusive por cima das
 * bolotas decorativas, onde o pior caso é 11,4:1. Pastel aqui é fundo, nunca
 * tinta.
 *
 * A placa "imprime" de baixo para cima uma única vez, quando entra na tela
 * (classe global `.imprimindo`). Com `prefers-reduced-motion` ela já nasce
 * inteira, e sem JavaScript também.
 */

interface Copia {
	titulo: string;
	subtitulo: string;
	chamada: string;
}

/**
 * A mesma seção vestida por cada época. A base — placa, tipografia, grade —
 * não muda; muda a pele e o texto, que são dados.
 */
const COPIA_SAZONAL: Record<TemaId, Copia> = {
	neutro: {
		titulo: "Feito sob encomenda",
		subtitulo: "Uma peça de cada vez, com o nome de quem vai ganhar",
		chamada: "Ver a coleção",
	},
	natal: {
		titulo: "Natal feito em casa",
		subtitulo: "Enfeite de árvore e lembrancinha da ceia, com o nome de cada um",
		chamada: "Ver o Natal",
	},
	professores: {
		titulo: "Dia dos Professores",
		subtitulo: "Lembrancinha que a turma inteira dá",
		chamada: "Ver a coleção",
	},
	religioso: {
		titulo: "Batizado, comunhão e crisma",
		subtitulo: "Lembrancinha discreta, com o nome e a data da celebração",
		chamada: "Ver a coleção",
	},
};

export function copiaSazonal(tema: TemaId, base: Secao): Copia {
	if (tema === "professores") {
		return { titulo: base.titulo, subtitulo: base.subtitulo, chamada: base.chamada };
	}
	return COPIA_SAZONAL[tema];
}

interface CapaProps {
	chave: string;
	rotulo: string;
	copia: Copia;
	/** Fixa a pele da capa, ignorando o tema da página (caso da seção neutra). */
	temaFixo?: TemaId;
}

export function CapaSecao({ chave, rotulo, copia, temaFixo }: CapaProps) {
	const { ref, visivel } = useVisivelUmaVez<HTMLDivElement>();

	return (
		<div ref={ref} data-tema={temaFixo} className="barro-leito">
			<section
				className={`barro-placa relative overflow-hidden px-5 py-6 sm:px-8 sm:py-9 ${
					visivel ? "imprimindo" : ""
				}`}
				style={{ backgroundColor: "var(--tema-capa)" } as CSSProperties}
				aria-labelledby={`capa-${chave}`}
			>
				<div className="camadas barro-camadas" />

				<BolotasDeMassa
					chave={chave}
					className="pointer-events-none absolute -bottom-3 -right-4 w-[150px] sm:w-[210px]"
				/>

				<div className="relative max-w-[17.5rem] sm:max-w-md">
					<p className="t-destaque text-[13px] font-bold uppercase tracking-[0.1em]">
						{rotulo}
					</p>
					<h2 id={`capa-${chave}`} className="t-1 mt-2 text-[28px] sm:text-[38px]">
						{copia.titulo}
					</h2>
					<p className="t-1 mt-2 text-[16px]">{copia.subtitulo}</p>
					<p className="mt-4">
						<a href="#grade" className="barro-botao barro-botao-pequeno barro-botao-tema">
							{copia.chamada}
						</a>
					</p>
				</div>
			</section>
		</div>
	);
}
