"use client";

import { useEffect, useRef, useState } from "react";
import type { Produto } from "@/dados/loja";
import { Certo, SacolaMais } from "./arte";
import { useCarrinho } from "./carrinho";
import { voarParaSacola } from "./voo";

/** Quanto tempo o botão fica dizendo "na sacola" antes de voltar. */
const FEITO_MS = 1200;
/** O tempo da faixa saindo pela direita — o mesmo da folha. */
const SAIDA_MS = 240;

type Fase = "parado" | "feito" | "saindo";

/**
 * O botão de pôr na sacola do cartão (usuário, 2026-12-21).
 *
 * Saiu de cima da foto e foi para o pé do cartão. Com preço, é a sacolinha
 * redonda ao lado do preço; sem preço, ocupa a linha inteira e diz
 * "Adicionar" — a linha do preço não existe, e o botão é o que sobra para
 * dizer que a peça se compra.
 *
 * Ao toque, uma faixa da cor de compra corre da esquerda para a direita, o
 * ícone vira um ✓ e a bolinha voa até a sacola do topo. Pouco depois a
 * faixa sai pela direita, no mesmo sentido em que entrou, e o botão volta.
 * Tocar de novo no meio disso recomeça a faixa: cada toque é um item a mais.
 */
export function BotaoSacola({ produto, largo }: { produto: Produto; largo: boolean }) {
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
			className={largo ? "lj-sacola lj-sacola-larga" : "lj-sacola"}
			data-fase={fase}
			onClick={tocar}
			aria-label={`Adicionar ${produto.nome} à sacola`}
		>
			{fase !== "parado" && <span className="lj-sacola-faixa" key={toque} aria-hidden="true" />}
			<span className="lj-sacola-conteudo" key={feito ? `ok${toque}` : "parado"}>
				{feito ? <Certo tamanho={20} /> : <SacolaMais tamanho={20} />}
				{largo && <span>{feito ? "Na sacola" : "Adicionar"}</span>}
			</span>
		</button>
	);
}
