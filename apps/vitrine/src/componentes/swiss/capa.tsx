"use client";

import { ArteColecao } from "./arte";
import { useNaTela } from "./ganchos";

/**
 * Capa divisória de seção.
 *
 * Duas variantes, mesma estrutura — mesma grade, mesmo tamanho de título,
 * mesmo lugar da chamada. Só o canal da cor muda:
 *
 *   "campo"  seção da data: campo de cor do tema, régua de 4px da campanha e
 *            o nome da campanha escrito por extenso no cabeçalho de índice.
 *   "limpa"  seção permanente: papel, régua preta, zero cor.
 *
 * É o que prova que a base não muda com a época: trocar o tema troca o campo
 * e o rótulo, nunca a tipografia nem a grade.
 */
export function CapaSecao({
	indice,
	campanha,
	titulo,
	subtitulo,
	chamada,
	destino,
	variante,
}: {
	indice: number;
	campanha?: string;
	titulo: string;
	subtitulo: string;
	chamada: string;
	destino: string;
	variante: "campo" | "limpa";
}) {
	const { ref, naTela } = useNaTela<HTMLDivElement>();

	return (
		<section className={`sw-capa${variante === "campo" ? " sw-capa--campo camadas" : ""}`}>
			<div className={`sw-faixa${variante === "limpa" ? " sw-regua" : ""}`}>
				<div className="sw-grade sw-capa__corpo">
					<div className="sw-cel sw-capa__texto">
						<div className="sw-capa__indice">
							<span className="sw-rotulo sw-rotulo--tinta sw-indice">
								Seção {String(indice).padStart(2, "0")}
							</span>
							{campanha ? (
								<span className="sw-rotulo sw-rotulo--tinta">Campanha · {campanha}</span>
							) : (
								<span className="sw-rotulo">O ano inteiro</span>
							)}
						</div>

						<h2 className="sw-h2 sw-capa__titulo">{titulo}</h2>
						<p className="sw-corpo sw-capa__subtitulo">{subtitulo}</p>

						<a className="sw-link sw-capa__chamada" href={destino}>
							{chamada}
						</a>
					</div>

					<div className="sw-cel sw-capa__coluna-arte">
						<div
							ref={ref}
							className={`sw-capa__arte${naTela ? " imprimindo" : ""}`}
						>
							<ArteColecao
								cor={
									variante === "campo"
										? "var(--tema-destaque, #1e56d6)"
										: "var(--sw-tinta)"
								}
							/>
						</div>
					</div>
				</div>
			</div>
		</section>
	);
}
