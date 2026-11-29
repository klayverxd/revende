"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import {
	linkCarrinho,
	preco,
	totalCarrinho,
	type ItemCarrinho,
	type Produto,
} from "@/dados/loja";
import { Carretel, Certo, Fechar, Mais, Menos, Peca, Whats } from "./arte";

/**
 * O carrinho da Vitrine.
 *
 * Mora só na memória da aba, de propósito: não existe conta, não existe
 * checkout e o pedido fecha no WhatsApp. Guardar isso no `localStorage` só
 * traria um carrinho de ontem com preço de ontem — e preço errado na mão do
 * cliente é pior do que carrinho vazio.
 */

interface Ctx {
	itens: ItemCarrinho[];
	total: number;
	quantidade: number;
	adicionar: (p: Produto, cor?: string | null) => void;
	mudarQtd: (id: string, delta: number) => void;
	remover: (id: string) => void;
	abrir: () => void;
	fechar: () => void;
	aberto: boolean;
	aviso: string | null;
}

const CarrinhoCtx = createContext<Ctx | null>(null);

export function useCarrinho(): Ctx {
	const ctx = useContext(CarrinhoCtx);
	if (!ctx) throw new Error("useCarrinho precisa estar dentro de <CarrinhoProvider>");
	return ctx;
}

export function CarrinhoProvider({ children }: { children: React.ReactNode }) {
	const [itens, setItens] = useState<ItemCarrinho[]>([]);
	const [aberto, setAberto] = useState(false);
	const [aviso, setAviso] = useState<string | null>(null);

	const adicionar = useCallback((produto: Produto, cor: string | null = null) => {
		setItens(atuais => {
			const existente = atuais.find(i => i.produto.id === produto.id && i.cor === cor);
			if (existente) {
				return atuais.map(i => (i === existente ? { ...i, qtd: i.qtd + 1 } : i));
			}
			return [...atuais, { produto, qtd: 1, cor }];
		});
		setAviso(produto.nome);
		// O aviso some sozinho; um toast que fica é um toast que atrapalha.
		window.setTimeout(() => setAviso(a => (a === produto.nome ? null : a)), 2200);
	}, []);

	const mudarQtd = useCallback((id: string, delta: number) => {
		setItens(atuais =>
			atuais
				.map(i => (i.produto.id === id ? { ...i, qtd: i.qtd + delta } : i))
				.filter(i => i.qtd > 0),
		);
	}, []);

	const remover = useCallback((id: string) => {
		setItens(atuais => atuais.filter(i => i.produto.id !== id));
	}, []);

	const valor = useMemo<Ctx>(
		() => ({
			itens,
			total: totalCarrinho(itens),
			quantidade: itens.reduce((s, i) => s + i.qtd, 0),
			adicionar,
			mudarQtd,
			remover,
			abrir: () => setAberto(true),
			fechar: () => setAberto(false),
			aberto,
			aviso,
		}),
		[itens, aberto, aviso, adicionar, mudarQtd, remover],
	);

	return <CarrinhoCtx.Provider value={valor}>{children}</CarrinhoCtx.Provider>;
}

/* ------------------------------------------------------------------ peças --- */

/** O contador que pula quando algo entra — o retorno de que o toque funcionou. */
export function ContadorCarrinho() {
	const { quantidade } = useCarrinho();
	if (quantidade === 0) return null;
	return (
		<span className="lj-contador lj-pula" key={quantidade}>
			{quantidade}
		</span>
	);
}

/**
 * A barra do polegar. Só existe no celular e só quando há algo no carrinho:
 * barra fixa vazia é 60px de tela roubados de quem está olhando produto.
 */
export function BarraCarrinho() {
	const { quantidade, total, abrir, itens } = useCarrinho();
	if (quantidade === 0) return null;
	return (
		<div className="lj-barra md:hidden">
			<div className="lj-barra-interno">
				<button type="button" className="lj-barra-resumo" onClick={abrir}>
					<span className="relative inline-grid place-items-center">
						<Carretel tamanho={24} />
						<span className="lj-contador">{quantidade}</span>
					</span>
					<span className="min-w-0">
						<span className="block text-[13px] leading-tight lj-suave">
							{quantidade === 1 ? "1 item" : `${quantidade} itens`}
						</span>
						<span className="block font-semibold leading-tight">{preco(total)}</span>
					</span>
				</button>
				<a
					className="lj-btn"
					href={linkCarrinho(itens)}
					target="_blank"
					rel="noopener noreferrer"
				>
					<Whats tamanho={18} />
					Pedir
				</a>
			</div>
		</div>
	);
}

/** A gaveta: lista, quantidade e o botão que leva o pedido para o WhatsApp. */
export function GavetaCarrinho() {
	const { aberto, fechar, itens, total, mudarQtd, remover } = useCarrinho();
	if (!aberto) return null;

	return (
		<>
			<button type="button" className="lj-fundo" onClick={fechar} aria-label="Fechar o carrinho" />
			<div className="lj-gaveta" role="dialog" aria-modal="true" aria-label="Seu carrinho">
				<div className="lj-puxador" aria-hidden="true" />

				<div className="flex items-center justify-between gap-3">
					<h2 className="lj-h3">Seu carrinho</h2>
					<button type="button" className="lj-icone-botao" onClick={fechar} aria-label="Fechar">
						<Fechar />
					</button>
				</div>

				{itens.length === 0 ? (
					<p className="lj-suave py-8 text-center">Ainda não tem nada aqui.</p>
				) : (
					<>
						<ul className="mt-2">
							{itens.map(item => (
								<li key={`${item.produto.id}-${item.cor ?? ""}`} className="lj-linha-item">
									<span className="lj-mini-palco">
										<Peca forma={item.produto.forma} titulo={item.produto.nome} />
									</span>
									<span className="min-w-0 flex-1">
										<span className="block truncate font-semibold">{item.produto.nome}</span>
										<span className="lj-mini block">{preco(item.produto.preco)} cada</span>
									</span>
									<span className="flex items-center gap-1.5">
										<button
											type="button"
											className="lj-qtd"
											onClick={() => mudarQtd(item.produto.id, -1)}
											aria-label={`Tirar um ${item.produto.nome}`}
										>
											<Menos tamanho={16} />
										</button>
										<span className="w-5 text-center font-semibold tabular-nums">{item.qtd}</span>
										<button
											type="button"
											className="lj-qtd"
											onClick={() => mudarQtd(item.produto.id, 1)}
											aria-label={`Somar um ${item.produto.nome}`}
										>
											<Mais tamanho={16} />
										</button>
									</span>
								</li>
							))}
						</ul>

						<div className="flex items-baseline justify-between gap-3 py-4">
							<span className="lj-suave">Total</span>
							<span className="text-xl font-bold tabular-nums">{preco(total)}</span>
						</div>

						<a
							className="lj-btn lj-btn-largo"
							href={linkCarrinho(itens)}
							target="_blank"
							rel="noopener noreferrer"
						>
							<Whats tamanho={18} />
							Fechar pelo WhatsApp
						</a>
						<p className="lj-mini mt-3 text-center">
							A mensagem já vai pronta. A gente confirma cor, prazo e frete por lá.
						</p>
						<button
							type="button"
							className="lj-mini mt-1 block w-full py-3 underline"
							onClick={() => itens.forEach(i => remover(i.produto.id))}
						>
							Esvaziar o carrinho
						</button>
					</>
				)}
			</div>
		</>
	);
}

/** O aviso de "entrou": some sozinho, nunca pede toque para fechar. */
export function AvisoCarrinho() {
	const { aviso } = useCarrinho();
	if (!aviso) return null;
	return (
		<output className="lj-toast" key={aviso}>
			<Certo tamanho={16} />
			{aviso} entrou no carrinho
		</output>
	);
}
