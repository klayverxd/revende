"use client";

/**
 * O botão da direção — e a razão de ele existir como componente.
 *
 * Ele é uma peça extrudada: o elemento de fora é a parede lateral (tom
 * escuro), e o `<span>` de dentro é a face de cima. Ao pressionar, a face
 * desce os 4 px da parede e o botão fica rente, como um bloco afundando.
 *
 * Por que assim, e não `box-shadow` animada: sombra animada repinta a cada
 * quadro e é justamente o que trava celular modesto. Aqui só o `transform` da
 * face se move, e a parede fica parada — mesmo efeito, custo de uma camada.
 *
 * O estado pressionado vale para toque e para mouse (`:active`), então nada
 * nesta página depende de hover.
 */
import type { ReactNode } from "react";

type Tom = "acao" | "tema" | "neutro";

interface PropsComuns {
	children: ReactNode;
	tom?: Tom;
	/** Ocupa a largura toda — o padrão dentro de card e da barra inferior. */
	largo?: boolean;
	/** Dá um estufo de 300 ms, usado logo depois de adicionar ao carrinho. */
	estufando?: boolean;
	className?: string;
}

interface PropsBotao extends PropsComuns {
	onClick?: () => void;
	desabilitado?: boolean;
	rotulo?: string;
}

type Aparencia = Omit<PropsComuns, "children" | "estufando">;

function classes({ tom = "acao", largo, className }: Aparencia): string {
	return ["p3-bt", `p3-bt-${tom}`, largo ? "p3-bt-largo" : "", className ?? ""]
		.filter(Boolean)
		.join(" ");
}

export function Botao({ children, onClick, desabilitado, rotulo, estufando, ...resto }: PropsBotao) {
	return (
		<button
			type="button"
			className={classes(resto)}
			onClick={onClick}
			disabled={desabilitado}
			aria-label={rotulo}
		>
			<span className={`p3-bt-face${estufando ? " p3-estufa" : ""}`}>{children}</span>
		</button>
	);
}

interface PropsLink extends PropsComuns {
	href: string;
	externo?: boolean;
}

export function BotaoLink({ children, href, externo, estufando, ...resto }: PropsLink) {
	return (
		<a
			className={classes(resto)}
			href={href}
			target={externo ? "_blank" : undefined}
			rel={externo ? "noreferrer" : undefined}
		>
			<span className={`p3-bt-face${estufando ? " p3-estufa" : ""}`}>{children}</span>
		</a>
	);
}
