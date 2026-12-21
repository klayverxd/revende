"use client";

import { useEffect, useRef, useState } from "react";
import type { Produto } from "@/dados/loja";
import { Certo, Mais } from "./arte";
import { useCarrinho } from "./carrinho";
import { voarParaSacola } from "./voo";

/** Quanto tempo o botão fica dizendo "entrou" antes de voltar. */
const FEITO_MS = 1200;
/** O tempo da faixa saindo pela direita — o mesmo da folha. */
const SAIDA_MS = 240;

type Fase = "parado" | "feito" | "saindo";

/**
 * O `+` do cartão: a gota marinha no canto de baixo da foto.
 *
 * Ao toque, a cor de compra corre por dentro dela da esquerda para a direita,
 * o `+` vira ✓ e uma bolinha voa até a sacola do topo (usuário, 2026-12-21).
 * Pouco depois a faixa sai pela direita, no mesmo sentido em que entrou, e o
 * botão volta. Tocar de novo no meio disso recomeça a faixa: cada toque é um
 * item a mais.
 *
 * Por um dia a sacola morou no pé do cartão, ao lado do preço; o usuário
 * preferiu o `+` sobre a foto, como era.
 */
export function BotaoMais({ produto }: { produto: Produto }) {
	const { adicionar } = useCarrinho();
	const botao = useRef<HTMLButtonElement>(null);
	const relogios = useRef<number[]>([]);
	const [fase, setFase] = useState<Fase>("parado");
	// Muda a cada toque e remonta a faixa, que assim corre de novo.
	const [toque, setToque] = useState(0);

	const limpar = () => {
		for (const r of relogios.current) window.clearTimeout(r);
		relogios.current = [];
	};
	useEffect(() => limpar, []);

	function tocar() {
		adicionar(produto);
		if (botao.current) voarParaSacola(botao.current);
		limpar();
		setToque(t => t + 1);
		setFase("feito");
		relogios.current.push(
			window.setTimeout(() => setFase("saindo"), FEITO_MS),
			window.setTimeout(() => setFase("parado"), FEITO_MS + SAIDA_MS),
		);
	}

	const feito = fase === "feito";
	// Sem região de aviso aqui: o toast do carrinho já é um `<output>` e
	// diz "entrou no carrinho" ao leitor de tela.
	return (
		<button
			ref={botao}
			type="button"
			className="lj-mais"
			data-fase={fase}
			onClick={tocar}
			aria-label={`Adicionar ${produto.nome} ao carrinho`}
		>
			{fase !== "parado" && <span className="lj-mais-faixa" key={toque} aria-hidden="true" />}
			<span className="lj-mais-conteudo" key={feito ? `ok${toque}` : "parado"}>
				{feito ? <Certo tamanho={20} /> : <Mais tamanho={20} />}
			</span>
		</button>
	);
}
