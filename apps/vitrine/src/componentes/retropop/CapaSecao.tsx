"use client";

import type { TemaId } from "@/dados/catalogo";
import { FaixaArcos, MotivoDoTema } from "./Motivos";
import { useVisivelUmaVez } from "./useVisivelUmaVez";

/**
 * A capa divisória de uma seção.
 *
 * Tudo o que ela mostra é dado (etiqueta, título, subtítulo, chamada, tema);
 * o componente só veste. O motivo da época "imprime" camada por camada uma
 * única vez, quando a capa entra na tela.
 *
 * A chamada é um link de ação, então é azul. A etiqueta é só sinalização da
 * data, então pode usar a cor do tema.
 */
export function CapaSecao({
	etiqueta,
	titulo,
	subtitulo,
	chamada,
	tema,
	destino,
}: {
	etiqueta: string;
	titulo: string;
	subtitulo: string;
	chamada: string;
	tema: TemaId;
	destino: string;
}) {
	const { ref, visivel } = useVisivelUmaVez<HTMLDivElement>();

	return (
		<div
			ref={ref}
			className="rp-capa-fundo rp-grao relative overflow-hidden rounded-[28px]"
		>
			{/* Decoração quente, atrás do texto e sem tocar nele */}
			<div
				className="rp-bolinhas pointer-events-none absolute inset-0"
				style={{ color: "var(--rp-laranja)" }}
				aria-hidden="true"
			/>
			<div
				className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full"
				style={{ backgroundColor: "var(--rp-terracota)", opacity: "calc(0.35 * var(--rp-decor))" }}
				aria-hidden="true"
			/>

			<div className="relative flex items-start gap-3 px-5 pb-10 pt-6">
				<div className="min-w-0 flex-1">
					<span
						className="rp-etiqueta rp-pilula rp-halo inline-block px-3 py-1.5 text-white"
						style={{ backgroundColor: "var(--tema-destaque)" }}
					>
						{etiqueta}
					</span>

					<h2 className="rp-display rp-titulo-secao mt-3 text-balance">{titulo}</h2>
					<p className="mt-2 text-[0.9375rem]" style={{ color: "var(--rp-tinta-suave)" }}>
						{subtitulo}
					</p>

					<a
						href={destino}
						className="rp-botao rp-botao-acao rp-halo mt-4"
					>
						{chamada}
						<span aria-hidden="true">→</span>
					</a>
				</div>

				{/* `currentColor` é o que leva a cor da época para dentro do desenho. */}
				<MotivoDoTema
					tema={tema}
					className={`mt-1 w-16 shrink-0 sm:w-24 ${visivel ? "imprimindo" : "opacity-0"}`}
					style={{ color: "var(--tema-destaque)" }}
				/>
			</div>

			{/* Borda recortada: o creme da página mordendo a capa */}
			<FaixaArcos cor="var(--rp-creme)" className="absolute bottom-0 left-0" altura={14} />
		</div>
	);
}
