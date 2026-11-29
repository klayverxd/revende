"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MARCA } from "@imprimimos/tokens";
import { Carretel, Fechar, Lupa, Menu } from "./arte";
import { useCarrinho } from "./carrinho";

const LINKS = [
	{ href: "/produtos", texto: "Produtos" },
	{ href: "/como-funciona", texto: "Como funciona" },
	{ href: "/revendedores", texto: "Revendedores" },
	{ href: "/contato", texto: "Contato" },
];

/**
 * O topo do site.
 *
 * No celular a busca não cabe na mesma linha da marca e do carrinho sem
 * espremer os três; então ela abre numa linha própria, por toque na lupa, e
 * recebe o foco. No desktop fica sempre aberta, no meio.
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
					<Link href="/" className="lj-marca" aria-label={`${MARCA.nome} — início`}>
						<span className="lj-fio-marca" aria-hidden="true" />
						{MARCA.nome}
					</Link>

					<nav className="lj-menu" aria-label="Principal">
						{LINKS.map(l => (
							<Link
								key={l.href}
								href={l.href}
								className="lj-menu-item"
								aria-current={caminho.startsWith(l.href) ? "page" : undefined}
							>
								{l.texto}
							</Link>
						))}
					</nav>

					{/* No desktop a busca vive aqui, sempre visível. */}
					<div className="hidden w-full max-w-[320px] md:block">{campoBusca}</div>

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
						aria-label={
							quantidade === 0 ? "Carrinho vazio" : `Carrinho com ${quantidade} itens`
						}
					>
						<Carretel />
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

				{buscaAberta && <div className="pb-3 md:hidden">{campoBusca}</div>}

				{menuAberto && (
					<nav className="pb-3 min-[900px]:hidden" aria-label="Principal">
						<ul className="flex flex-col">
							{LINKS.map(l => (
								<li key={l.href}>
									<Link
										href={l.href}
										className="flex min-h-[48px] items-center border-t border-[var(--lj-linha)] font-medium"
									>
										{l.texto}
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
