import Image from "next/image";
import { MARCA } from "@imprimimos/tokens";
import { LOGOTIPO } from "./logotipo-dados";

/**
 * A assinatura da marca: o selo, o logotipo "IMPRIMIMOS" e o "3D".
 *
 * O SELO é o arquivo do logotipo redondo (`public/marca/logo-claro.svg`), na
 * versão clara porque as duas superfícies onde a marca aparece — cabeçalho e
 * rodapé — são escuras.
 *
 * O LOGOTIPO é o desenho de verdade desde 2026-12-07 (o horizontal que o
 * usuário mandou, `public/marca/logo-horizontal.svg`). Antes era o nome em
 * Kanit com o pingo desenhado em CSS sobre cada I, uma imitação medida na
 * arte. O desenho entra no HTML, não por `<img>`, para pintar com
 * `currentColor`: o arquivo é azul `#0700DD`, e o cabeçalho pede branco vela
 * (verde-creme no Natal, translúcido no rodapé).
 *
 * O "3D" continua texto: é do nome de exibição ("Imprimimos 3D", decidido em
 * 2026-12-02), não do desenho.
 *
 * Para leitor de tela e para a busca da página, o nome inteiro entra uma vez
 * em texto escondido, e o desenho é decoração.
 */
export function Marca() {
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
				<svg
					className="lj-logotipo"
					viewBox={`0 0 ${LOGOTIPO.largura} ${LOGOTIPO.altura}`}
					focusable="false"
				>
					<path d={LOGOTIPO.letras} fill="currentColor" />
					{LOGOTIPO.pingos.map(p => (
						<circle key={p.cx} cx={p.cx} cy={p.cy} r={LOGOTIPO.raioDoPingo} fill="currentColor" />
					))}
				</svg>
				<span className="lj-wordmark-3d">3D</span>
			</span>
		</>
	);
}
