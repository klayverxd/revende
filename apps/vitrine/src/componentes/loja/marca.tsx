import { MARCA } from "@imprimimos/tokens";
import { LOGOTIPO, PALAVRAS } from "./logotipo-dados";

/**
 * A assinatura da marca no cabeçalho e no rodapé: SÓ o logotipo horizontal.
 *
 * Até 2026-12-07 eram três peças — o selo redondo, a palavra e um "3D" em
 * texto —, e o usuário pediu o logotipo sozinho. O selo saiu, o "3D" saiu,
 * e a palavra cresceu para ocupar o lugar dos dois.
 *
 * O desenho entra no HTML, não por `<img>`, para pintar com `currentColor`:
 * o arquivo (`public/marca/logo-horizontal.svg`) é azul `#0700DD`, e o
 * cabeçalho pede branco vela (creme no Natal, translúcido no rodapé).
 * `logotipo.test.ts` confere que o código e o arquivo têm o mesmo desenho.
 *
 * As duas palavras saem em grupos separados (IMPRI e MIMOS) para o cabeçalho
 * pintar cada uma de uma cor. Quem decide a segunda cor é o CSS, por
 * `--lj-logotipo-mimos`; fora do cabeçalho, onde ela não é definida, MIMOS
 * herda a cor de IMPRI e o logotipo volta a ser de uma cor só.
 *
 * Para leitor de tela e para a busca da página, o nome inteiro entra uma vez
 * em texto escondido, e o desenho é decoração. `nome` troca esse texto onde
 * o logotipo está no lugar de outra palavra (no caminho da peça, ele é o
 * verbo "Imprimimos").
 */
export function Marca({ nome = MARCA.nome }: { nome?: string }) {
	return (
		<>
			<span className="sr-only">{nome}</span>
			<svg
				className="lj-logotipo"
				viewBox={`0 0 ${LOGOTIPO.largura} ${LOGOTIPO.altura}`}
				aria-hidden="true"
				focusable="false"
			>
				<Palavra {...PALAVRAS.impri} />
				<Palavra {...PALAVRAS.mimos} className="lj-logotipo-mimos" />
			</svg>
		</>
	);
}

function Palavra({
	letras,
	pingos,
	className,
}: {
	letras: string;
	pingos: readonly { cx: number; cy: number }[];
	className?: string;
}) {
	return (
		<g className={className} fill="currentColor">
			<path d={letras} />
			{pingos.map(p => (
				<circle key={p.cx} cx={p.cx} cy={p.cy} r={LOGOTIPO.raioDoPingo} />
			))}
		</g>
	);
}
