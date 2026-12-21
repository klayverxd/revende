"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MARCA } from "@imprimimos/tokens";
import { Fechar, Lupa, Menu, Sacola } from "./arte";
import { Marca } from "./marca";
import { useCarrinho } from "./carrinho";
import { SeloEmBreve } from "./em-breve";
import { REVENDA_ABERTA } from "@/dados/revenda";

const LINKS = [
	{ href: "/produtos", texto: "Produtos" },
	{ href: "/como-funciona", texto: "Como funciona" },
	{ href: "/revendedores", texto: "Revendedores", emBreve: !REVENDA_ABERTA },
	{ href: "/contato", texto: "Contato" },
];

/**
 * O topo do site, em DUAS linhas no desktop.
 *
 * Numa linha só ele carregava sete coisas ao mesmo tempo — marca, quatro
 * links, busca, carrinho e menu — e nenhuma tinha espaço para respirar: a
 * busca ficava espremida entre a navegação e o carrinho, e os links colavam
 * na marca. Agora a primeira linha é só identidade e ação (marca, busca,
 * carrinho) e a navegação desce para uma faixa própria embaixo.
 *
 * No celular continua uma linha só, porque lá não há navegação visível —
 * ela mora na gaveta — e a busca abre por toque na lupa, recebendo o foco.
 *
 * A busca é um `<form>` de verdade: quem aperta "ir" no teclado do celular
 * espera que vá, e um `onKeyDown` caseiro nunca cobre todos os teclados.
 */
export function Cabecalho() {
	const caminho = usePathname();
	const router = useRouter();
	const { quantidade, abrir } = useCarrinho();

	const [buscaAberta, setBuscaAberta] = useState(false);
	const [menuAberto, setMenuAberto] = useState(false);
	const campo = useRef<HTMLInputElement>(null);

	useEffect(() => {
		if (buscaAberta) campo.current?.focus();
	}, [buscaAberta]);

	// Mudou de página: fecha o que estava aberto, senão o menu fica por cima
	// do conteúdo novo.
	useEffect(() => {
		setMenuAberto(false);
		setBuscaAberta(false);
	}, [caminho]);

	function enviar(evento: React.FormEvent<HTMLFormElement>) {
		evento.preventDefault();
		const dados = new FormData(evento.currentTarget);
		const termo = String(dados.get("q") ?? "").trim();
		router.push(termo ? `/produtos?q=${encodeURIComponent(termo)}` : "/produtos");
		setBuscaAberta(false);
	}

	const campoBusca = (
		<form role="search" className="lj-busca" onSubmit={enviar}>
			<Lupa />
			<input
				ref={campo}
				type="search"
				name="q"
				placeholder="Buscar peça, ocasião ou categoria"
				aria-label="Buscar produtos"
				enterKeyHint="search"
			/>
		</form>
	);

	return (
		<header className="lj-topo">
			<div className="lj-faixa">
				<div className="lj-topo-linha">
					<Link href="/" className="lj-marca" aria-label={`${MARCA.nome}, página inicial`}>
						<Marca />
					</Link>

					{/*
					 * No desktop a busca vive aqui, no meio da primeira linha, e
					 * ganha a largura que antes era da navegação.
					 */}
					<div className="lj-topo-busca">{campoBusca}</div>

					<button
						type="button"
						className="lj-icone-botao md:hidden"
						onClick={() => setBuscaAberta(a => !a)}
						aria-expanded={buscaAberta}
						aria-label="Buscar"
					>
						{buscaAberta ? <Fechar /> : <Lupa tamanho={22} />}
					</button>

					<button
						type="button"
						className="lj-icone-botao"
						onClick={abrir}
						// O destino da bolinha que sai do cartão (`voarParaSacola`).
						data-sacola=""
						aria-label={
							quantidade === 0 ? "Carrinho vazio" : `Carrinho com ${quantidade} itens`
						}
					>
						<Sacola />
						{quantidade > 0 && <span className="lj-contador">{quantidade}</span>}
					</button>

					<button
						type="button"
						className="lj-icone-botao min-[900px]:hidden"
						onClick={() => setMenuAberto(a => !a)}
						aria-expanded={menuAberto}
						aria-label="Menu"
					>
						{menuAberto ? <Fechar /> : <Menu />}
					</button>
				</div>

				{/*
				 * A segunda linha: só navegação, só no desktop. No celular ela
				 * nem existe — seria uma faixa vazia de 45px sobre a dobra.
				 */}
				<nav className="lj-topo-nav" aria-label="Principal">
					{LINKS.map(l => (
						<Link
							key={l.href}
							href={l.href}
							className="lj-menu-item"
							aria-current={caminho.startsWith(l.href) ? "page" : undefined}
						>
							{l.texto}
							{l.emBreve && <SeloEmBreve />}
						</Link>
					))}
				</nav>

				{buscaAberta && <div className="pb-3 md:hidden">{campoBusca}</div>}

				{menuAberto && (
					<nav className="pb-3 min-[900px]:hidden" aria-label="Principal">
						<ul className="flex flex-col">
							{LINKS.map(l => (
								<li key={l.href}>
									<Link
										href={l.href}
										className="flex min-h-[48px] items-center gap-2 border-t border-[var(--lj-topo-realce)] font-medium"
									>
										{l.texto}
										{l.emBreve && <SeloEmBreve />}
									</Link>
								</li>
							))}
						</ul>
					</nav>
				)}
			</div>
		</header>
	);
}
