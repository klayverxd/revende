import Image from "next/image";
import type { Produto } from "@/dados/loja";
import { Peca } from "./arte";

/**
 * A imagem do produto: a primeira foto, ou o desenho quando não há foto.
 *
 * O desenho continua existindo como reserva, e é isso que deixa as fotos
 * chegarem aos poucos: produto sem foto não aparece quebrado, aparece
 * desenhado. Quem chama não precisa saber qual dos dois saiu.
 *
 * O pai precisa de `position: relative` — `fill` posiciona a foto contra
 * ele. Os três palcos que usam isto (`.lj-palco`, `.lj-mini-palco` e o arco
 * do herói) já têm.
 *
 * `sizes` é obrigatório de propósito: é o que faz o celular baixar a versão
 * de celular. Sem ele o `next/image` supõe a largura da tela inteira, e um
 * cartão de 170px baixaria uma foto de 1200.
 */
export function FotoPeca({
	produto,
	sizes,
	indice = 0,
	prioridade = false,
	className = "",
}: {
	produto: Produto;
	sizes: string;
	indice?: number;
	prioridade?: boolean;
	className?: string;
}) {
	const foto = produto.fotos?.[indice];
	if (!foto) return <Peca forma={produto.forma} titulo={produto.nome} />;

	return (
		<Image
			src={foto}
			alt={produto.nome}
			fill
			sizes={sizes}
			priority={prioridade}
			className={`lj-foto ${className}`}
		/>
	);
}
