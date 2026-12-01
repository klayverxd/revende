import { MARCA } from "@imprimimos/tokens";

/**
 * A assinatura da marca: o fio, "IMPRIMIMOS" em Kanit e o "3D".
 *
 * O pingo sobre o I MAIÚSCULO é o detalhe do logotipo, e nenhuma fonte
 * entrega isso sozinha — não existe variante OpenType para "I com pingo".
 * Desenhar a palavra em SVG resolveria e custaria o texto: nada de
 * selecionar, de achar pela busca do navegador, de refluir enquanto a fonte
 * não chega. Então o desenho fica no CSS (`.lj-pingo::after`) e o que está
 * aqui continua sendo texto.
 *
 * Para leitor de tela, letras em `span` viram ruído: alguns soletram. Por
 * isso o nome inteiro entra uma vez, escondido, e o desenho é marcado como
 * decoração.
 */

/**
 * Quebra o nome isolando só os "I" — o resto fica inteiro para o navegador
 * não perder o kerning. Letra a letra em `span` separado, ele perde: "MOS"
 * em três caixas não é a mesma palavra que "MOS".
 */
function pedacos(texto: string): string[] {
	return texto.split(/(I)/).filter(Boolean);
}

export function Marca() {
	const nome = MARCA.nomeCurto.toUpperCase();

	return (
		<>
			<span className="lj-fio-marca" aria-hidden="true" />
			<span className="sr-only">{MARCA.nome}</span>
			<span className="lj-wordmark" aria-hidden="true">
				{pedacos(nome).map((parte, i) =>
					parte === "I" ? (
						<span key={i} className="lj-pingo">
							I
						</span>
					) : (
						<span key={i}>{parte}</span>
					),
				)}
				<span className="lj-wordmark-3d">3D</span>
			</span>
		</>
	);
}
