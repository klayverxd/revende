"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Fechar } from "./arte";
import { useTravaRolagem } from "./trava-rolagem";

/**
 * A gaveta que sobe de baixo — a dos filtros e a do carrinho.
 *
 * TRÊS PARTES, e só a do meio rola. O topo (puxador, título, fechar) e o pé
 * (o botão que conclui) ficam fora da rolagem. Antes o pé era `sticky`
 * dentro de uma caixa com margem interna, e o `sticky` gruda na borda da
 * margem, não na da caixa: sobrava uma faixa embaixo do botão onde os chips
 * passavam rolando (o usuário viu, 2026-12-08).
 *
 * ELA SEGUE O DEDO. Puxar para baixo pelo topo, ou pelo conteúdo quando ele
 * já está no começo, arrasta a gaveta junto, e o véu clareia na mesma
 * medida. Soltando longe (30% da altura, no máximo 140px) ou com um peteleco,
 * ela fecha; perto, volta para o lugar. Puxar para cima é rolar o conteúdo,
 * como sempre foi.
 *
 * ELA SAI ANIMADA. Quem fecha só avisa (`aoFechar`); a gaveta continua na
 * tela o tempo da descida e só então desmonta. Fechar pelo X, pelo véu, pelo
 * Esc, pelo botão do pé ou pelo arrasto dá o mesmo movimento — e o arrasto
 * continua de onde o dedo soltou, sem salto.
 *
 * Mora no `.loja` por portal, e não onde é chamada: a dos filtros nascia
 * dentro de uma seção com `isolation`, e o véu ficava por baixo do
 * cabeçalho fixo, que continuava clicável com a gaveta aberta.
 *
 * O arrasto é de toque. No mouse, o X, o véu e o Esc fecham.
 */

/** O tempo da descida — o mesmo `transition` de `[data-saindo]` na folha. */
const SAIDA_MS = 240;

/** Velocidade de peteleco, em px/ms: fecha mesmo soltando perto. */
const PETELECO = 0.5;

interface Props {
	aberta: boolean;
	aoFechar: () => void;
	titulo: string;
	/** O nome do véu para o leitor de tela, ex.: "Fechar os filtros". */
	rotuloFechar: string;
	/** O que fica preso embaixo, fora da rolagem: o botão que conclui. */
	pe?: React.ReactNode;
	/** No invólucro — ex.: `lg:hidden` para a gaveta que só existe no celular. */
	className?: string;
	children: React.ReactNode;
}

export function Gaveta({ aberta, aoFechar, titulo, rotuloFechar, pe, className, children }: Props) {
	const [montada, setMontada] = useState(aberta);
	// Abrir é imediato; fechar espera a descida (ver o efeito de `saindo`).
	if (aberta && !montada) setMontada(true);
	const saindo = montada && !aberta;

	const painelRef = useRef<HTMLDivElement>(null);
	const corpoRef = useRef<HTMLDivElement>(null);
	const fundoRef = useRef<HTMLButtonElement>(null);
	const aoFecharRef = useRef(aoFechar);
	useEffect(() => {
		aoFecharRef.current = aoFechar;
	});

	useTravaRolagem(montada);

	// Desmonta depois da descida. Reabrir no meio dela cancela a saída.
	useEffect(() => {
		if (!saindo) return;
		const t = window.setTimeout(() => setMontada(false), SAIDA_MS);
		return () => window.clearTimeout(t);
	}, [saindo]);

	/*
	 * Ao sair, o arrasto devolve o comando à folha: tirar o `transform` em
	 * linha e pôr `[data-saindo]` no mesmo quadro faz a transição partir de
	 * onde o dedo soltou até o fim da tela.
	 */
	useLayoutEffect(() => {
		if (saindo) devolverAFolha(painelRef.current, fundoRef.current);
	}, [saindo]);

	// O foco entra na gaveta e volta para quem a abriu.
	useEffect(() => {
		if (!montada) return;
		const antes = document.activeElement as HTMLElement | null;
		painelRef.current?.focus({ preventScroll: true });
		return () => antes?.focus?.({ preventScroll: true });
	}, [montada]);

	useEffect(() => {
		if (!montada || saindo) return;
		const aoTeclar = (e: KeyboardEvent) => {
			if (e.key === "Escape") aoFecharRef.current();
		};
		window.addEventListener("keydown", aoTeclar);
		return () => window.removeEventListener("keydown", aoTeclar);
	}, [montada, saindo]);

	useEffect(() => {
		const painel = painelRef.current;
		const corpo = corpoRef.current;
		const fundo = fundoRef.current;
		if (!montada || !painel || !corpo || !fundo) return;
		return seguirODedo(painel, corpo, fundo, () => aoFecharRef.current());
	}, [montada]);

	if (!montada) return null;

	return createPortal(
		<div className={className} data-saindo={saindo || undefined}>
			<button
				ref={fundoRef}
				type="button"
				className="lj-fundo"
				onClick={aoFechar}
				aria-label={rotuloFechar}
				tabIndex={-1}
			/>
			<div
				ref={painelRef}
				className="lj-gaveta"
				role="dialog"
				aria-modal="true"
				aria-label={titulo}
				tabIndex={-1}
			>
				<div className="lj-gaveta-topo">
					<div className="lj-puxador" aria-hidden="true" />
					<div className="flex items-center justify-between gap-3">
						<h2 className="lj-h3">{titulo}</h2>
						<button
							type="button"
							className="lj-icone-botao"
							onClick={aoFechar}
							aria-label="Fechar"
						>
							<Fechar />
						</button>
					</div>
				</div>
				<div ref={corpoRef} className="lj-gaveta-corpo">
					{children}
				</div>
				{pe && <div className="lj-gaveta-pe">{pe}</div>}
			</div>
		</div>,
		document.querySelector(".loja") ?? document.body,
	);
}

/** Tira o que o arrasto escreveu em linha: a folha volta a mandar. */
function devolverAFolha(painel: HTMLElement | null, fundo: HTMLElement | null) {
	for (const el of [painel, fundo]) {
		if (!el) continue;
		el.style.transition = "";
		el.style.transform = "";
		el.style.opacity = "";
	}
}

/**
 * O arrasto. Devolve a limpeza dos ouvintes.
 *
 * Ouvintes de TOQUE, e não de ponteiro: o `touchmove` precisa ser
 * cancelável (`passive: false`) para segurar a rolagem quando a gaveta é
 * que deve descer, e o evento de ponteiro é cancelado pelo navegador assim
 * que ele decide rolar. A decisão sai do primeiro movimento: para baixo com
 * o conteúdo no começo é arrasto; para cima é rolagem, até o dedo soltar.
 */
function seguirODedo(
	painel: HTMLElement,
	corpo: HTMLElement,
	fundo: HTMLElement,
	fechar: () => void,
): () => void {
	let estado: "livre" | "arrastando" | "rolando" = "livre";
	let inicioY = 0;
	let dy = 0;
	let ultimoY = 0;
	let ultimoT = 0;
	let velocidade = 0;

	function aoTocar(e: TouchEvent) {
		const alvo = e.target as Element;
		estado = "livre";
		dy = 0;
		velocidade = 0;
		const rolado = corpo.contains(alvo) && corpo.scrollTop > 0;
		// Campo de texto fica com o gesto dele (selecionar, rolar o texto).
		if (e.touches.length !== 1 || rolado || alvo.closest("input, textarea, select")) {
			estado = "rolando";
			return;
		}
		inicioY = ultimoY = e.touches[0].clientY;
		ultimoT = e.timeStamp;
	}

	function aoMover(e: TouchEvent) {
		if (estado === "rolando") return;
		const y = e.touches[0].clientY;
		if (estado === "livre") {
			if (y < inicioY) {
				estado = "rolando";
				return;
			}
			if (y === inicioY) return;
			estado = "arrastando";
			painel.style.transition = "none";
			fundo.style.transition = "none";
		}
		if (e.cancelable) e.preventDefault();
		dy = Math.max(0, y - inicioY);
		const dt = e.timeStamp - ultimoT;
		if (dt > 0) velocidade = (y - ultimoY) / dt;
		ultimoY = y;
		ultimoT = e.timeStamp;
		painel.style.transform = `translate3d(0, ${dy}px, 0)`;
		fundo.style.opacity = String(Math.max(0, 1 - dy / painel.offsetHeight));
	}

	function aoSoltar() {
		if (estado !== "arrastando") {
			estado = "livre";
			return;
		}
		estado = "livre";
		const longe = dy > Math.min(140, painel.offsetHeight * 0.3);
		const peteleco = velocidade > PETELECO && dy > 24;
		if (longe || peteleco) fechar();
		else devolverAFolha(painel, fundo);
	}

	painel.addEventListener("touchstart", aoTocar, { passive: true });
	painel.addEventListener("touchmove", aoMover, { passive: false });
	painel.addEventListener("touchend", aoSoltar);
	painel.addEventListener("touchcancel", aoSoltar);
	return () => {
		painel.removeEventListener("touchstart", aoTocar);
		painel.removeEventListener("touchmove", aoMover);
		painel.removeEventListener("touchend", aoSoltar);
		painel.removeEventListener("touchcancel", aoSoltar);
	};
}
