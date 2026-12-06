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

/*
 * As cinco promessas, reescritas em 2026-12-06.
 *
 * As antigas ("feito à mão por nós dois", "você escolhe a cor", "preço
 * fechado no site") foram recusadas pelo usuário, e o defeito delas é o
 * mesmo: diziam adjetivo onde cabia fato. "Feito à mão" é o que qualquer
 * loja escreve; "impresso depois do seu pedido" é uma informação que muda a
 * expectativa de quem lê, e que nenhum concorrente de prateleira pode
 * copiar.
 *
 * Todas saem de texto que já existe no site (as dúvidas e os quatro passos),
 * e não de promessa nova: régua que corre é o lugar mais fácil de inventar
 * garantia que a operação não cumpre.
 */
const PROMESSAS = [
	"Impresso depois do seu pedido",
	"Você escolhe o nome, a cor e o tamanho",
	"Aqui nada esgota: volta a ser impresso",
	"Enviamos para todo o Brasil, com rastreio",
	"O preço da peça está no site",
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
