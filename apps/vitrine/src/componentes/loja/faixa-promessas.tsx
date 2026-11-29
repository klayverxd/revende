import { Bico } from "./arte";

/**
 * A faixa que corre embaixo do herói.
 *
 * Antes isto era uma lista de quatro promessas empilhadas, que no celular
 * virava um bloco de texto cinza logo abaixo da peça — o pior lugar possível
 * para quatro frases paradas. Correndo, ocupa uma linha e o olho pega uma de
 * cada vez.
 *
 * É CSS puro: uma translação infinita de `transform`, sem um byte de
 * JavaScript. A lista aparece DUAS vezes e a animação anda exatamente metade
 * da trilha — é o que faz a emenda ser invisível, e é por isso que o
 * conteúdo não pode mudar entre as duas cópias.
 *
 * `prefers-reduced-motion` para a faixa e quebra as promessas em linhas, e o
 * ponteiro em cima também para: ninguém consegue ler algo que foge.
 */

const PROMESSAS = [
	"Feito à mão por nós dois",
	"Você escolhe a cor",
	"Preço fechado no site",
	"Enviamos para todo o Brasil",
	"Peça do seu jeito, com o seu nome",
];

function Trilha({ copia }: { readonly copia: number }) {
	return (
		<ul className="lj-promessas-trilha" aria-hidden={copia > 0 ? "true" : undefined}>
			{PROMESSAS.map(p => (
				<li key={p} className="lj-promessa">
					<Bico tamanho={15} />
					{p}
				</li>
			))}
		</ul>
	);
}

export function FaixaPromessas() {
	return (
		<div className="lj-promessas" role="complementary" aria-label="O que a loja garante">
			<div className="lj-promessas-corrida">
				<Trilha copia={0} />
				<Trilha copia={1} />
			</div>
		</div>
	);
}
