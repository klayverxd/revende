/**
 * Arte da amostra brutalista: tudo desenhado aqui, em SVG.
 *
 * Os motivos são os da própria impressão — linhas de camada, o filamento como
 * uma linha contínua, o bico e a peça subindo camada por camada. Nenhuma foto,
 * nenhum emoji, nenhuma marca de terceiros.
 *
 * O contorno usa `var(--br-contorno)` em vez de preto fixo: é assim que o tema
 * religioso amacia a arte junto com o resto da direção.
 */

/** Preto ou branco sobre a cor do filamento, o que tiver mais contraste. */
export function tintaSobre(cor: string): string {
	const limpo = cor.replace("#", "");
	const hex = limpo.length === 3 ? limpo.split("").map(c => c + c).join("") : limpo;
	const canal = (i: number) => parseInt(hex.slice(i, i + 2), 16) / 255;
	const linear = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
	const luz = 0.2126 * linear(canal(0)) + 0.7152 * linear(canal(2)) + 0.0722 * linear(canal(4));
	return luz > 0.42 ? "#0a0a0a" : "#ffffff";
}

export const NOME_DA_COR: Record<string, string> = {
	"#1E56D6": "Azul",
	"#e7000b": "Vermelho",
	"#16a34a": "Verde",
	"#FFC23D": "Amarelo",
	"#0a0a0a": "Preto",
	"#ffffff": "Branco",
};

type PropsIcone = { className?: string };

export function Bico({ className }: PropsIcone) {
	return (
		<svg viewBox="0 0 24 24" aria-hidden="true" className={className} width="20" height="20">
			<path d="M4 3h16v7l-6 7v4h-4v-4L4 10Z" fill="currentColor" />
		</svg>
	);
}

export function IconeCarrinho({ className }: PropsIcone) {
	return (
		<svg viewBox="0 0 24 24" aria-hidden="true" className={className} width="22" height="22">
			<path
				d="M2.5 4h3l2.3 10.6h9.4L20 7.3H7.2"
				fill="none"
				stroke="currentColor"
				strokeWidth="2.4"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<circle cx="10" cy="19.2" r="1.9" fill="currentColor" />
			<circle cx="17.5" cy="19.2" r="1.9" fill="currentColor" />
		</svg>
	);
}

export function IconeConversa({ className }: PropsIcone) {
	return (
		<svg viewBox="0 0 24 24" aria-hidden="true" className={className} width="20" height="20">
			<path
				d="M12 3.2c-5 0-9 3.4-9 7.6 0 2.2 1.1 4.2 2.9 5.6L5 21.2l4.4-2.1c.8.2 1.7.3 2.6.3 5 0 9-3.4 9-7.6s-4-7.6-9-7.6Z"
				fill="currentColor"
			/>
		</svg>
	);
}

export function IconeCheque({ className }: PropsIcone) {
	return (
		<svg viewBox="0 0 24 24" aria-hidden="true" className={className} width="18" height="18">
			<path
				d="M4 12.6 9.3 18 20 6.4"
				fill="none"
				stroke="currentColor"
				strokeWidth="3.2"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</svg>
	);
}

export function IconeSeta({ className }: PropsIcone) {
	return (
		<svg viewBox="0 0 24 24" aria-hidden="true" className={className} width="18" height="18">
			<path
				d="M4 12h14m-6-6 6 6-6 6"
				fill="none"
				stroke="currentColor"
				strokeWidth="3"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</svg>
	);
}

/* ------------------------------------------------------------ hero e capas */

/** Larguras das camadas, de baixo para cima: o perfil da peça na mesa. */
const CAMADAS = [74, 70, 62, 50, 40, 34, 34, 42, 56];

/**
 * A peça sendo impressa: mesa, bico, filamento saindo do carretel e a torre
 * subindo camada por camada. A animação roda uma vez (classe `.imprimindo`).
 */
export function PecaImprimindo({ imprimir }: { imprimir: boolean }) {
	return (
		<svg viewBox="0 0 200 140" role="img" aria-label="Uma peça sendo impressa camada por camada" width="100%">
			{/* carretel de filamento */}
			<circle cx="164" cy="86" r="26" fill="var(--tema-destaque)" stroke="var(--br-contorno)" strokeWidth="4" />
			<circle cx="164" cy="86" r="9" fill="#ffffff" stroke="var(--br-contorno)" strokeWidth="4" />
			{/* o filamento como linha contínua, do carretel até o bico */}
			<path
				d="M164 60C164 26 118 6 92 6"
				fill="none"
				stroke="var(--tema-destaque)"
				strokeWidth="5"
				strokeLinecap="round"
			/>
			{/* bico */}
			<g>
				<path d="M62 2h36v14l-13 13h-10L62 16Z" fill="var(--br-contorno)" />
				<rect x="70" y="6" width="20" height="6" fill="#ffffff" />
			</g>
			{/* a torre, camada por camada */}
			<g className={imprimir ? "imprimindo" : undefined}>
				{CAMADAS.map((largura, i) => {
					const y = 108 - i * 9;
					return (
						<rect
							key={y}
							x={80 - largura / 2}
							y={y}
							width={largura}
							height="8"
							fill={i % 2 === 0 ? "#ffffff" : "var(--br-amarelo, #ffc23d)"}
							stroke="var(--br-contorno)"
							strokeWidth="3"
						/>
					);
				})}
			</g>
			{/* mesa de impressão */}
			<rect x="8" y="118" width="184" height="12" rx="2" fill="var(--br-contorno)" />
			<rect x="26" y="130" width="12" height="8" fill="var(--br-contorno)" />
			<rect x="162" y="130" width="12" height="8" fill="var(--br-contorno)" />
		</svg>
	);
}

/** Pilha de camadas com o bico em cima — enfeite da capa de seção. */
export function ArteCapa({ imprimir }: { imprimir: boolean }) {
	return (
		<svg viewBox="0 0 120 120" aria-hidden="true" width="100%">
			<path d="M40 4h40v14l-14 13h-12L40 18Z" fill="var(--br-contorno)" />
			<g className={imprimir ? "imprimindo" : undefined}>
				{[72, 68, 58, 46, 38, 36, 44].map((largura, i) => {
					const y = 100 - i * 10;
					return (
						<rect
							key={y}
							x={60 - largura / 2}
							y={y}
							width={largura}
							height="9"
							fill={i % 2 === 0 ? "#ffffff" : "var(--tema-destaque)"}
							stroke="var(--br-contorno)"
							strokeWidth="3.5"
						/>
					);
				})}
			</g>
			<rect x="6" y="110" width="108" height="9" rx="2" fill="var(--br-contorno)" />
		</svg>
	);
}

/* --------------------------------------------------------- arte por produto */

const ESTRELA =
	"M60 20 L69.4 48.1 L98 48.6 L75.2 66.9 L83.5 94.4 L60 77.5 L36.5 94.4 L44.8 66.9 L22 48.6 L50.6 48.1 Z";

/**
 * Cada produto tem a sua composição, repintada pela cor de filamento escolhida.
 * O `key` na raiz não é usado: a troca de cor anima pelo `transition` do CSS.
 */
export function ArteProduto({ id, cor }: { id: string; cor: string }) {
	const t = tintaSobre(cor);
	const traco = {
		stroke: "var(--br-contorno)",
		strokeWidth: 4,
		strokeLinejoin: "round" as const,
	};

	return (
		<svg viewBox="0 0 120 120" aria-hidden="true">
			{id === "chaveiro-nome" && (
				<g {...traco}>
					<circle cx="30" cy="26" r="12" fill="none" strokeWidth="5" />
					<rect x="16" y="40" width="90" height="56" rx="8" fill={cor} />
					<circle cx="31" cy="53" r="5" fill="var(--br-arte-fundo)" strokeWidth="3" />
					<g fill={t} stroke="none">
						<rect x="45" y="56" width="9" height="26" />
						<rect x="58" y="56" width="9" height="26" />
						<rect x="45" y="56" width="22" height="8" />
					</g>
					<circle cx="87" cy="69" r="11" fill="none" stroke={t} strokeWidth="8" />
				</g>
			)}

			{id === "carimbo-logo" && (
				<g {...traco}>
					<rect x="40" y="12" width="40" height="21" rx="10" fill={cor} />
					<rect x="52" y="31" width="16" height="13" fill={cor} />
					<rect x="21" y="42" width="78" height="29" fill={cor} />
					<circle cx="60" cy="56" r="9" fill={t} stroke="none" />
					<rect x="28" y="71" width="64" height="13" fill="var(--br-contorno)" />
					<rect x="14" y="94" width="92" height="12" rx="3" fill="none" />
				</g>
			)}

			{id === "cortador-estrela" && (
				<g>
					{/* o filamento como linha contínua que desenha a forma */}
					<path
						d={ESTRELA}
						fill="none"
						stroke="var(--br-contorno)"
						strokeWidth="17"
						strokeLinejoin="round"
						strokeLinecap="round"
					/>
					<path
						d={ESTRELA}
						fill="none"
						stroke={cor}
						strokeWidth="9"
						strokeLinejoin="round"
						strokeLinecap="round"
					/>
				</g>
			)}

			{id === "letreiro-mesa" && (
				<g {...traco}>
					<rect x="24" y="42" width="18" height="46" fill={cor} />
					<rect x="48" y="42" width="30" height="46" rx="15" fill={cor} />
					<rect x="57" y="51" width="12" height="28" rx="6" fill="var(--br-arte-fundo)" strokeWidth="3" />
					<rect x="84" y="28" width="16" height="60" fill={cor} />
					<rect x="14" y="88" width="92" height="13" rx="3" fill={cor} />
				</g>
			)}

			{id === "miniatura-casal" && (
				<g {...traco}>
					<path d="M30 96 36 58Q44 46 52 58L58 96Z" fill={cor} />
					<circle cx="44" cy="34" r="13" fill={cor} />
					<path d="M64 96 69 65Q76 55 83 65L88 96Z" fill={cor} />
					<circle cx="76" cy="44" r="11" fill={cor} />
					<path d="M54 68Q62 62 70 72" fill="none" strokeLinecap="round" />
					<rect x="16" y="96" width="88" height="13" rx="3" fill={cor} />
				</g>
			)}

			{id === "porta-caneta-geek" && (
				<g {...traco}>
					<g transform="rotate(-13 47 44)">
						<rect x="42" y="22" width="11" height="42" fill="#ffffff" />
						<path d="M42 22 47.5 11 53 22Z" fill="var(--br-contorno)" />
					</g>
					<rect x="58" y="14" width="11" height="50" fill="#ffffff" />
					<path d="M58 14 63.5 3 69 14Z" fill="var(--br-contorno)" />
					<g transform="rotate(14 79 46)">
						<rect x="74" y="24" width="11" height="40" fill="#ffffff" />
						<path d="M74 24 79.5 13 85 24Z" fill="var(--br-contorno)" />
					</g>
					<path d="M28 56 34 106H86L92 56Z" fill={cor} />
					<rect x="24" y="47" width="72" height="11" rx="2" fill={cor} />
				</g>
			)}
		</svg>
	);
}
