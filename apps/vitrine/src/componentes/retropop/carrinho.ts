"use client";

import { useCallback, useMemo, useState } from "react";
import type { Produto } from "@/dados/catalogo";

export interface ItemCarrinho {
	produto: Produto;
	cor: string;
	qtd: number;
}

/**
 * Carrinho da amostra: estado de tela, sem persistência.
 *
 * O pedido de verdade sai pelo WhatsApp com a mensagem pronta, então o que
 * importa aqui é a lista achatada que alimenta `linkWhatsApp`.
 */
export function useCarrinho() {
	const [itens, setItens] = useState<ItemCarrinho[]>([]);

	const adicionar = useCallback((produto: Produto, cor: string, qtd = 1) => {
		setItens(atuais => {
			const i = atuais.findIndex(it => it.produto.id === produto.id && it.cor === cor);
			if (i === -1) return [...atuais, { produto, cor, qtd }];
			const copia = [...atuais];
			copia[i] = { ...copia[i], qtd: copia[i].qtd + qtd };
			return copia;
		});
	}, []);

	const mudarQtd = useCallback((id: string, cor: string, delta: number) => {
		setItens(atuais =>
			atuais
				.map(it =>
					it.produto.id === id && it.cor === cor ? { ...it, qtd: it.qtd + delta } : it,
				)
				.filter(it => it.qtd > 0),
		);
	}, []);

	const remover = useCallback((id: string, cor: string) => {
		setItens(atuais => atuais.filter(it => !(it.produto.id === id && it.cor === cor)));
	}, []);

	const quantidade = useMemo(() => itens.reduce((s, it) => s + it.qtd, 0), [itens]);
	const total = useMemo(
		() => itens.reduce((s, it) => s + it.produto.preco * it.qtd, 0),
		[itens],
	);

	/** Uma entrada por unidade: é o formato que `linkWhatsApp` espera. */
	const paraMensagem = useMemo(
		() => itens.flatMap(it => Array.from({ length: it.qtd }, () => it.produto)),
		[itens],
	);

	return { itens, adicionar, mudarQtd, remover, quantidade, total, paraMensagem };
}
