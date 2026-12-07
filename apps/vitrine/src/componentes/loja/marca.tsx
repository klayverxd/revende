import { MARCA } from "@imprimimos/tokens";
import { LOGOTIPO } from "./logotipo-dados";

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
 * Para leitor de tela e para a busca da página, o nome inteiro entra uma vez
 * em texto escondido, e o desenho é decoração.
 */
export function Marca() {
	return (
		<>
			<span className="sr-only">{MARCA.nome}</span>
			<svg
				className="lj-logotipo"
				viewBox={`0 0 ${LOGOTIPO.largura} ${LOGOTIPO.altura}`}
				aria-hidden="true"
				focusable="false"
			>
				<path d={LOGOTIPO.letras} fill="currentColor" />
				{LOGOTIPO.pingos.map(p => (
					<circle key={p.cx} cx={p.cx} cy={p.cy} r={LOGOTIPO.raioDoPingo} fill="currentColor" />
				))}
			</svg>
		</>
	);
}
