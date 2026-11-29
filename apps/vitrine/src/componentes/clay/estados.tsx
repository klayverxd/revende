"use client";

import { produtoPorId, type Produto } from "@/dados/catalogo";
import { CartaoProduto } from "./cartao";

/**
 * Os quatro estados do cartão, lado a lado, para o dono comparar sem precisar
 * de mouse: normal, pressionado, promoção e esgotado.
 *
 * O estado pressionado aqui está **fixo**, porque no celular ele é o único
 * substituto do hover — e é justamente o momento em que a sombra macia some.
 * Repare que o cartão continua legível e continua com forma: o contorno e o
 * texto não dependem da sombra.
 */

const ESTADOS: Array<{ rotulo: string; nota: string; produtoId: string; fixo?: boolean }> = [
	{
		rotulo: "Normal",
		nota: "Massinha em relevo: sombra por fora, luz por dentro.",
		produtoId: "chaveiro-nome",
	},
	{
		rotulo: "Pressionado",
		nota: "A sombra interna inverte e a peça afunda 2px. Vale no toque.",
		produtoId: "chaveiro-nome",
		fixo: true,
	},
	{
		rotulo: "Promoção",
		nota: "Selo com palavra e cor (6,85:1), preço antigo riscado.",
		produtoId: "carimbo-logo",
	},
	{
		rotulo: "Esgotado",
		nota: "Peça sem cor, selo cinza e botão desligado, ainda em 5,4:1.",
		produtoId: "letreiro-mesa",
	},
];

export function QuadroDeEstados({ onAdicionar }: { onAdicionar: (p: Produto) => void }) {
	return (
		<ul className="trilho pb-2">
			{ESTADOS.map(estado => {
				const produto = produtoPorId(estado.produtoId);
				if (!produto) return null;
				return (
					<li
						key={estado.rotulo}
						className="flex w-[66vw] max-w-[230px] flex-col gap-2"
					>
						<p className="t-1 text-[15px] font-bold">{estado.rotulo}</p>
						<CartaoProduto
							produto={produto}
							onAdicionar={onAdicionar}
							pressionadoFixo={estado.fixo}
							className="h-full"
						/>
						<p className="t-2 text-[13px] leading-snug">{estado.nota}</p>
					</li>
				);
			})}
		</ul>
	);
}
