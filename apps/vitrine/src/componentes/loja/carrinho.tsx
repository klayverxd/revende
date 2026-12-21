"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
	linkCarrinho,
	preco,
	rotuloTotal,
	SOB_CONSULTA,
	totalCarrinho,
	type Cor,
	type DadosDoPedido,
	type ItemCarrinho,
	type Produto,
} from "@/dados/loja";
import { Certo, Mais, Menos, Sacola, Whats } from "./arte";
import { FotoPeca } from "./foto";
import { Gaveta } from "./gaveta";

/**
 * O carrinho da Vitrine.
 *
 * Mora só na memória da aba, de propósito: não existe conta, não existe
 * checkout e o pedido fecha no WhatsApp. Guardar isso no `localStorage` só
 * traria um carrinho de ontem com preço de ontem — e preço errado na mão do
 * cliente é pior do que carrinho vazio.
 */

/**
 * Quanto o aviso de "entrou" fica na tela. Eram 2,2s, e com os nomes de
 * verdade ("Cubo infinito — fidget articulado entrou no carrinho") não dava
 * tempo de ler (usuário, 2026-12-21). 4s cobre uma frase de dez palavras com
 * folga, e o aviso não pede toque nenhum, então ficar mais não atrapalha.
 */
const AVISO_MS = 4000;
/** A saída suave do aviso; o mesmo tempo da folha (`lj-toast-sai`). */
const AVISO_SAIDA_MS = 200;

/** `vez` muda a cada toque: remonta o aviso e diz qual relógio vale. */
interface Aviso {
	nome: string;
	vez: number;
	saindo: boolean;
}

interface Ctx {
	itens: ItemCarrinho[];
	total: number;
	quantidade: number;
	adicionar: (p: Produto, cor?: Cor | null) => void;
	mudarQtd: (id: string, delta: number) => void;
	remover: (id: string) => void;
	abrir: () => void;
	fechar: () => void;
	aberto: boolean;
	aviso: Aviso | null;
	/** Nome e observação ficam aqui, e não na gaveta, para sobreviverem a
	 *  fechá-la e voltar a navegar — é comum escrever a observação, lembrar de
	 *  outra peça e voltar. */
	dados: DadosDoPedido;
	mudarDados: (d: DadosDoPedido) => void;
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
	const [aviso, setAviso] = useState<Aviso | null>(null);
	const relogiosAviso = useRef<number[]>([]);
	const vezDoAviso = useRef(0);
	useEffect(() => () => relogiosAviso.current.forEach(r => window.clearTimeout(r)), []);
	const [dados, setDados] = useState<DadosDoPedido>({});

	const adicionar = useCallback((produto: Produto, cor: Cor | null = null) => {
		setItens(atuais => {
			// Mesma peça em duas cores são dois itens: juntá-las perderia a cor.
			const existente = atuais.find(
				i => i.produto.id === produto.id && i.cor?.hex === cor?.hex,
			);
			if (existente) {
				return atuais.map(i => (i === existente ? { ...i, qtd: i.qtd + 1 } : i));
			}
			return [...atuais, { produto, qtd: 1, cor }];
		});
		// O aviso some sozinho; um toast que fica é um toast que atrapalha.
		// Cada toque recomeça o tempo inteiro: com o relógio do toque anterior
		// valendo, o segundo aviso da mesma peça sumia antes da hora.
		for (const r of relogiosAviso.current) window.clearTimeout(r);
		const vez = ++vezDoAviso.current;
		setAviso({ nome: produto.nome, vez, saindo: false });
		relogiosAviso.current = [
			window.setTimeout(() => setAviso(a => (a?.vez === vez ? { ...a, saindo: true } : a)), AVISO_MS),
			window.setTimeout(() => setAviso(a => (a?.vez === vez ? null : a)), AVISO_MS + AVISO_SAIDA_MS),
		];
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

	const mudarDados = useCallback((d: DadosDoPedido) => {
		setDados(atuais => ({ ...atuais, ...d }));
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
			dados,
			mudarDados,
		}),
		[itens, aberto, aviso, dados, adicionar, mudarQtd, remover, mudarDados],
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
	const { quantidade, abrir, itens, dados } = useCarrinho();
	if (quantidade === 0) return null;
	return (
		/*
		 * A barra é fixa e cobriria o fim da página. Quem abre espaço para ela
		 * é o rodapé, que cresce por baixo enquanto ela existe — ver
		 * `.loja:has(.lj-barra) .lj-rodape` na folha. Um espaçador aqui
		 * mostrava o papel da página entre o rodapé e a barra.
		 */
		<div className="lj-barra md:hidden">
			<div className="lj-barra-interno">
				<button type="button" className="lj-barra-resumo" onClick={abrir}>
					<span className="relative inline-grid place-items-center">
						<Sacola tamanho={24} />
						<span className="lj-contador">{quantidade}</span>
					</span>
					<span className="min-w-0">
						<span className="block text-[13px] leading-tight lj-suave">
							{quantidade === 1 ? "1 item" : `${quantidade} itens`}
						</span>
						<span className="block font-semibold leading-tight">{rotuloTotal(itens)}</span>
					</span>
				</button>
				<a
					className="lj-btn lj-btn-navy"
					href={linkCarrinho(itens, dados)}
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
	const { aberto, fechar, itens, mudarQtd, remover, dados, mudarDados } =
		useCarrinho();

	return (
		<Gaveta
			aberta={aberto}
			aoFechar={fechar}
			titulo="Seu carrinho"
			rotuloFechar="Fechar o carrinho"
		>
			{itens.length === 0 ? (
				<p className="lj-suave py-8 text-center">Ainda não tem nada aqui.</p>
			) : (
				<>
					<ul className="mt-2">
						{itens.map(item => (
							<li
								key={`${item.produto.id}-${item.cor?.hex ?? ""}`}
								className="lj-linha-item"
							>
								<span className="lj-mini-palco">
									<FotoPeca produto={item.produto} sizes="56px" />
								</span>
								<span className="min-w-0 flex-1">
									<span className="block truncate font-semibold">{item.produto.nome}</span>
									<span className="lj-mini block">
										{item.produto.preco === null ? SOB_CONSULTA : `${preco(item.produto.preco)} cada`}
										{item.cor && ` · ${item.cor.nome}`}
									</span>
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
						<span className="text-right text-xl font-bold tabular-nums">{rotuloTotal(itens)}</span>
					</div>

					{/*
					 * Os dois campos existem para o cliente não ter de repetir no
					 * WhatsApp o que já decidiu aqui. Os dois são opcionais e dizem
					 * isso no rótulo: campo obrigatório antes de falar com a gente é
					 * exatamente o atrito que o WhatsApp evita.
					 */}
					<div className="flex flex-col gap-3 pb-4">
						<label className="flex flex-col gap-1.5">
							<span className="text-sm font-medium">Seu nome (opcional)</span>
							<input
								type="text"
								name="nome"
								autoComplete="given-name"
								value={dados.nome ?? ""}
								onChange={e => mudarDados({ nome: e.target.value })}
								placeholder="Para a gente já te chamar pelo nome"
								className="lj-campo"
							/>
						</label>

						<label className="flex flex-col gap-1.5">
							<span className="text-sm font-medium">Observações (opcional)</span>
							<textarea
								name="observacao"
								rows={3}
								value={dados.observacao ?? ""}
								onChange={e => mudarDados({ observacao: e.target.value })}
								placeholder="Cor, tamanho, nome na peça, data que precisa…"
								className="lj-campo lj-campo-area"
							/>
						</label>
					</div>

					<a
						className="lj-btn lj-btn-navy lj-btn-largo"
						href={linkCarrinho(itens, dados)}
						target="_blank"
						rel="noopener noreferrer"
					>
						<Whats tamanho={18} />
						Conversar sobre o pedido
					</a>
					<p className="lj-mini mt-3 text-center">
						A mensagem abre pronta no WhatsApp e só é enviada depois que você
						confirmar. Lá a gente combina cor, prazo e frete, e a produção começa
						depois do pagamento.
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
		</Gaveta>
	);
}

/** O aviso de "entrou": some sozinho, nunca pede toque para fechar. */
export function AvisoCarrinho() {
	const { aviso } = useCarrinho();
	if (!aviso) return null;
	return (
		<output className="lj-toast" key={aviso.vez} data-saindo={aviso.saindo ? "" : undefined}>
			<Certo tamanho={16} />
			<span>{aviso.nome} entrou no carrinho</span>
		</output>
	);
}
