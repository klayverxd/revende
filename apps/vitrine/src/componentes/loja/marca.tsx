import Image from "next/image";
import { MARCA } from "@imprimimos/tokens";

/**
 * A assinatura da marca: o selo do logotipo, "IMPRIMIMOS" em Kanit e o "3D".
 *
 * O SELO é o arquivo do logotipo (`public/marca/logo-claro.svg`), entrou em
 * 2026-12-07 no lugar do fio de 20px que abria a assinatura. É a versão
 * clara porque as duas superfícies onde a marca aparece — cabeçalho e
 * rodapé — são navy. O nome continua escrito ao lado, em texto: dentro do
 * selo, a 40px, "IMPRIMIMOS" tem letras de 6px, que identificam mas não se
 * leem. O selo é o reconhecimento; o texto é a leitura.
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
	/*
	 * O "3D" sai do nome porque ele é desenhado à parte, com estilo próprio.
	 * Em 2026-12-02 `nomeCurto` passou de "Imprimimos" para "Imprimimos 3D" —
	 * e desde então a assinatura escrevia "IMPRIMIMOS 3D 3D", porque o nome
	 * já trazia o que o `span` acrescenta. Tirar aqui, e não fixar a palavra,
	 * é o que mantém a troca de nome por `marca_config` funcionando.
	 */
	const nome = MARCA.nomeCurto.toUpperCase().replace(/\s*3D$/, "");

	return (
		<>
			<Image
				src="/marca/logo-claro.svg"
				alt=""
				width={40}
				height={40}
				className="lj-selo-marca"
				priority
				unoptimized
			/>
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
