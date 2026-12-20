"use client";

import Link from "next/link";
import { MARCA } from "@imprimimos/tokens";
import { temas, type TemaId } from "@/dados/catalogo";
import { Bico, IconeConversa, IconeSeta, PecaImprimindo } from "./arte";
import { useNaTela, usePressionado } from "./ganchos";

export function Cabecalho() {
	return (
		<header className="br-topo">
			<div className="br-casca br-topo__linha">
				<Link href="/amostras" className="br-marca">
					<span className="br-marca__bico" aria-hidden="true">
						<Bico />
					</span>
					{MARCA.nome}
				</Link>
				<Link href="/amostras" className="br-topo__voltar">
					Outras amostras
				</Link>
			</div>
		</header>
	);
}

/**
 * Seletor de tema sazonal.
 *
 * Num site de verdade isto é a troca de coleção do mês; aqui ele também serve
 * de prova de que a direção é coringa: muda o `data-tema` da página inteira e
 * nada mais se move de lugar.
 */
export function SeletorTema({
	tema,
	aoTrocar,
}: {
	tema: TemaId;
	aoTrocar: (t: TemaId) => void;
}) {
	return (
		<div className="br-casca">
			<div className="br-seletor">
				<p className="br-olho br-seletor__rotulo" id="rotulo-tema">
					Coleção do mês
				</p>
				<div className="trilho br-trilho-casca br-chips" role="radiogroup" aria-labelledby="rotulo-tema">
					{temas.map(t => (
						<button
							key={t.id}
							type="button"
							role="radio"
							aria-checked={t.id === tema}
							className="br-chip"
							onClick={() => aoTrocar(t.id)}
						>
							{t.nome}
						</button>
					))}
				</div>
				<p className="br-nota">
					{tema === "religioso"
						? "Tema religioso: a direção baixa o tom sozinha — sombra curta e clara, nada girado, cantos quebrados, sem caixa alta e sem a grade de fundo. A grade, a tipografia e os componentes continuam os mesmos."
						: "A troca mexe só na cor de destaque, no fundo da capa e nos enfeites. Tipografia, grade e componentes ficam onde estão."}
				</p>
			</div>
		</div>
	);
}

export function Hero({ linkConversa }: { linkConversa: string }) {
	const { ref, naTela } = useNaTela<HTMLDivElement>();
	const principal = usePressionado();
	const secundario = usePressionado();

	return (
		<div className="br-casca">
			<section ref={ref} className="br-hero">
				<span className="br-hero__bolha br-enfeite" aria-hidden="true" />

				<div className="br-hero__texto">
					<p className="br-olho br-hero__olho">Impressão 3D feita em casa</p>
					<h1 className="br-titulo br-titulo--hero">
						Cada peça sai da nossa impressora
					</h1>
					<p className="br-hero__apoio">
						Chaveiro, carimbo, cortador, letreiro e miniatura. Você escolhe a cor do
						filamento e a gente imprime.
					</p>

					<div className="br-hero__acoes">
						<a
							href="#mais-pedidos"
							className="br-botao br-botao--amarelo br-elev"
							data-pressionado={principal.pressionado ? "true" : undefined}
							{...principal.manipuladores}
						>
							Ver os mais pedidos
							<IconeSeta />
						</a>
						<a
							href={linkConversa}
							target="_blank"
							rel="noreferrer"
							className="br-botao br-elev"
							data-pressionado={secundario.pressionado ? "true" : undefined}
							{...secundario.manipuladores}
						>
							<IconeConversa />
							Falar no WhatsApp
						</a>
					</div>
				</div>

				<div className="br-hero__arte camadas">
					<PecaImprimindo imprimir={naTela} />
				</div>
			</section>
		</div>
	);
}
