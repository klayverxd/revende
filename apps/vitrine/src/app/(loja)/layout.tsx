import { Fraunces, Hanken_Grotesk } from "next/font/google";
import { Cabecalho } from "@/componentes/loja/cabecalho";
import {
	AvisoCarrinho,
	BarraCarrinho,
	CarrinhoProvider,
	GavetaCarrinho,
} from "@/componentes/loja/carrinho";
import { Rodape } from "@/componentes/loja/rodape";
import "../loja.css";

/**
 * A casca da loja. Fica num grupo de rota `(loja)` para não cair sobre
 * `/amostras`, que são oito identidades diferentes e não podem herdar esta.
 *
 * TIPOGRAFIA, a escolha da junção:
 *
 *   Fraunces nos títulos — serifa variável com eixos de "soft" e "wonk". É a
 *   contribuição da Orgânica: tem mão, tem calor e, nos tamanhos grandes,
 *   parece extrudada, o que conversa com o volume da Playful 3D. Veste bem
 *   uma data religiosa, que uma display geométrica não vestiria.
 *
 *   Hanken Grotesk no corpo — grotesca humanista, muito legível a 16px num
 *   celular. É a disciplina da Minimalista: some, para a peça aparecer.
 *
 * Os pesos são poucos de propósito: cada peso é um arquivo a mais para baixar
 * no 4G, e a hierarquia aqui se faz por tamanho e espaço, não por peso.
 */

/**
 * Fraunces vem como fonte variável porque precisamos dos eixos SOFT e WONK —
 * e `next/font` não aceita `axes` junto de `weight` fixo. É um arquivo só,
 * com o subconjunto latino; os eixos são regulados em `loja.css`.
 */
const display = Fraunces({
	subsets: ["latin"],
	axes: ["SOFT", "WONK", "opsz"],
	variable: "--fonte-display",
	display: "swap",
});

const corpo = Hanken_Grotesk({
	subsets: ["latin"],
	weight: ["400", "500", "600", "700"],
	variable: "--fonte-corpo",
	display: "swap",
});

export default function LayoutLoja({ children }: { children: React.ReactNode }) {
	return (
		<div className={`loja ${display.variable} ${corpo.variable}`} data-tema="neutro">
			<CarrinhoProvider>
				<Cabecalho />
				<main>{children}</main>
				<Rodape />
				<BarraCarrinho />
				<GavetaCarrinho />
				<AvisoCarrinho />
			</CarrinhoProvider>
		</div>
	);
}
