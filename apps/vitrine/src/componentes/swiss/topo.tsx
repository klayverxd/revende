"use client";

import { MARCA } from "@imprimimos/tokens";
import type { Tema, TemaId } from "@/dados/catalogo";
import { CenaImpressao, PecaDoHero } from "./arte";
import { useNaTela, usePressionado } from "./ganchos";

export function Cabecalho() {
	return (
		<header className="sw-faixa">
			<div className="sw-topo">
				<span className="sw-marca">{MARCA.nome}</span>
				<span className="sw-rotulo">Envio · Brasil inteiro</span>
			</div>
		</header>
	);
}

/**
 * Hero.
 *
 * Hierarquia só por tamanho e peso: nome do negócio, título grande, parágrafo
 * de 16px e uma tabela de fatos. Nenhum ornamento — e, no painel, a máquina
 * com uma peça que sobe camada por camada uma vez só, quando entra na tela.
 */
export function Hero() {
	const { ref, naTela } = useNaTela<HTMLDivElement>();

	const fatos = [
		{ rotulo: "Prazo", valor: "2 a 15 dias" },
		{ rotulo: "Feito por", valor: "2 pessoas" },
		{ rotulo: "Pedido", valor: "WhatsApp" },
		{ rotulo: "Na vitrine", valor: "6 peças" },
	];

	return (
		<section className="sw-faixa sw-regua">
			<div className="sw-grade sw-bloco">
				<div className="sw-cel sw-hero__texto">
					<p className="sw-rotulo">Impressão 3D feita em casa</p>
					<h1 className="sw-h1 sw-hero__titulo">Uma peça de cada vez.</h1>
					<p className="sw-corpo sw-hero__corpo">
						Chaveiros, carimbos, cortadores, letreiros e miniaturas. A gente desenha,
						imprime, lixa e pinta cada peça — e combina o prazo antes de começar.
					</p>
				</div>

				<div className="sw-cel sw-hero__coluna-arte">
					{/* `camadas` é a textura da mesa; `imprimindo` sobe a peça uma vez. */}
					<div className="sw-hero__arte camadas">
						<CenaImpressao cor="var(--tema-destaque, #1e56d6)" />
						<div ref={ref} className={`sw-hero__peca${naTela ? " imprimindo" : ""}`}>
							<PecaDoHero cor="var(--tema-destaque, #1e56d6)" />
						</div>
					</div>
				</div>

				<div className="sw-cel sw-tudo">
					<dl className="sw-fatos">
						{fatos.map(f => (
							<div key={f.rotulo} className="sw-fato">
								<dt className="sw-rotulo">{f.rotulo}</dt>
								<dd className="sw-fato__valor sw-num">{f.valor}</dd>
							</div>
						))}
					</dl>
				</div>
			</div>
		</section>
	);
}

/**
 * Seletor de tema sazonal.
 *
 * Aqui ele não é enfeite: é a legenda de um índice. Cada entrada mostra o
 * carretel de filamento daquela estação e o nome escrito; a ativa ganha anel
 * preto e peso de texto, não só cor. O carretel pega a própria cor do tema
 * pelo `data-tema` do botão — o valor continua morando no `globals.css`.
 */
export function LegendaTema({
	temas,
	atual,
	aoTrocar,
}: {
	temas: Tema[];
	atual: TemaId;
	aoTrocar: (tema: TemaId) => void;
}) {
	return (
		<section className="sw-faixa sw-regua">
			<div className="sw-bloco">
				<div className="sw-legenda__cabeca">
					<span className="sw-rotulo sw-rotulo--tinta">Filamento da estação</span>
					<span className="sw-rotulo">
						Troca o campo da capa e a marcação da coleção. A grade e a tipografia
						não mudam.
					</span>
				</div>

				<div className="sw-legenda" role="group" aria-label="Tema sazonal">
					{temas.map((t, i) => (
						<ItemTema
							key={t.id}
							tema={t}
							indice={i + 1}
							ativo={t.id === atual}
							aoTrocar={aoTrocar}
						/>
					))}
				</div>
			</div>
		</section>
	);
}

function ItemTema({
	tema,
	indice,
	ativo,
	aoTrocar,
}: {
	tema: Tema;
	indice: number;
	ativo: boolean;
	aoTrocar: (tema: TemaId) => void;
}) {
	const { pressionado, manipuladores } = usePressionado();

	return (
		<button
			type="button"
			data-tema={tema.id}
			data-pressionado={pressionado}
			aria-pressed={ativo}
			className="sw-legenda__item"
			onClick={() => aoTrocar(tema.id)}
			{...manipuladores}
		>
			<span className="sw-carretel" />
			<span className="sw-legenda__texto">
				<span className="sw-rotulo sw-indice">{String(indice).padStart(2, "0")}</span>
				<span className="sw-legenda__nome">{tema.nome}</span>
			</span>
		</button>
	);
}
