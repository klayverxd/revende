"use client";

import { LinhaFilamento } from "./arte";
import { usePressionado } from "./ganchos";

/**
 * O ponto de calor da direção.
 *
 * O estilo internacional é frio por construção, e quem vende lembrancinha de
 * Dia dos Professores não pode parecer consultoria. Em vez de amolecer a
 * tipografia (o que destruiria o rigor), o calor entra em um bloco só, com
 * três movimentos:
 *
 *   1. a voz. Uma frase em primeira pessoa, no corpo maior da página, dizendo
 *      que são duas pessoas e que quem responde é uma delas;
 *   2. a linha. Um filamento contínuo que é o ÚNICO elemento autorizado a
 *      cruzar os fios da grade — a quebra deliberada que a composição suíça
 *      tolera, e só uma por página;
 *   3. o destino. A linha termina exatamente no botão de falar com a gente,
 *      o que mantém o azul no seu papel: ele é o canal da ação, aqui desenhado.
 *
 * Abaixo, os números voltam à régua: o negócio fala de si com dados tabulares.
 */
export function ALinha() {
	const { pressionado, manipuladores } = usePressionado();

	return (
		<section className="sw-faixa sw-regua">
			<div className="sw-grade sw-bloco">
				<div className="sw-cel sw-linha__texto">
					<p className="sw-rotulo">Como trabalhamos</p>
					<p className="sw-destaque">
						Somos dois. A gente desenha, imprime, lixa e pinta cada peça aqui em
						casa — e quem responde no WhatsApp é um de nós.
					</p>
				</div>

				<div className="sw-cel sw-tudo">
					<LinhaFilamento className="sw-linha__banda" />
				</div>

				<div className="sw-cel sw-tudo sw-linha__pe">
					<dl className="sw-linha__dados">
						<div className="sw-linha__dado">
							<dt className="sw-rotulo">Impressoras</dt>
							<dd className="sw-num sw-linha__valor">2</dd>
						</div>
						<div className="sw-linha__dado">
							<dt className="sw-rotulo">Peças por semana</dt>
							<dd className="sw-num sw-linha__valor">40</dd>
						</div>
						<div className="sw-linha__dado">
							<dt className="sw-rotulo">Resposta em até</dt>
							<dd className="sw-num sw-linha__valor">2 h</dd>
						</div>
					</dl>

					<a
						className="sw-link sw-linha__acao"
						href="https://wa.me/?text=Oi!%20Queria%20tirar%20uma%20d%C3%BAvida%20sobre%20uma%20pe%C3%A7a."
						target="_blank"
						rel="noreferrer"
						data-pressionado={pressionado}
						{...manipuladores}
					>
						Falar com a gente
					</a>
				</div>
			</div>
		</section>
	);
}
