"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useReducer, useRef, useState, type CSSProperties } from "react";
import { preco, ROTULO_DISPONIBILIDADE, type Produto } from "@/dados/loja";
import { ArteHeroi, Seta } from "./arte";
import { IconePausa } from "./galeria";

/**
 * O HERÓI QUE IMPRIME.
 *
 * ────────────────────────────────────────────────────────────────────────────
 * Não é um carrossel de quadrados, a pedido do usuário (2026-12-07). É a tese
 * do site — FIO → FORMA → VOLUME, a ordem da impressora — tocando de verdade:
 *
 *   FIO     Um fio contorna o arco e vai se desenhando. É o relógio: quando
 *           ele fecha a volta, a próxima peça entra. Pausar congela o fio.
 *   FORMA   A foto nova não desliza nem esmaece: ela é IMPRESSA dentro do
 *           arco, de baixo para cima, em camadas visíveis, com a linha azul
 *           do bico subindo na borda do que já foi feito. Na primeira vez ela
 *           imprime por cima do desenho de traço que estava ali — a linha
 *           vira objeto, literalmente.
 *   VOLUME  Pronta, a peça assenta (encolhe 4% devagar) e o arco inclina na
 *           direção do ponteiro, como um objeto que se pega na mão.
 *
 * As outras peças FLUTUAM em volta, recortadas nas formas da marca (disco,
 * arco, cápsula, gota). São os botões: tocar numa imprime ela no arco, e a
 * que estava no arco vai para o lugar dela. Ninguém muda de lugar a não ser
 * as duas que trocaram — reembaralhar todas a cada troca faria o olho perder
 * o que já tinha visto.
 *
 * ACESSIBILIDADE, que carrossel automático costuma esquecer:
 *  - pausa à vista (WCAG 2.2.2), e também pausa sozinho com o ponteiro em
 *    cima, com o foco dentro, com a aba escondida e fora da tela;
 *  - `prefers-reduced-motion`: não anda sozinho e a foto troca sem imprimir;
 *  - a troca só é anunciada ao leitor de tela quando foi a pessoa que pediu.
 *    Anunciar a cada seis segundos seria falar por cima de tudo.
 * ────────────────────────────────────────────────────────────────────────────
 */

/** Quanto tempo cada peça fica no arco, com o fio dando a volta. */
const TEMPO_MS = 6000;

/**
 * Os lugares das peças em volta. `x`/`y` são o CENTRO da peça, em % da caixa
 * do arco — de propósito fora dela: a peça encosta na borda e passa, como
 * coisa solta numa mesa. No celular a margem lateral é de 37px, então os
 * centros entram (`xm`/`ym`) e a peça encolhe (0,72, na folha).
 *
 * `f` é o quanto ela flutua, em px — pouco: é um botão, e alvo que foge do
 * dedo é alvo errado. Com o ponteiro em cima ela para.
 */
const LUGARES = [
	{ forma: "disco", l: 88, a: 88, x: -8, y: 21, xm: 4, ym: 17, f: [5, -6, -4, 6] },
	{ forma: "arco", l: 70, a: 88, x: -12, y: 61, xm: 2, ym: 58, f: [-4, 5, 6, -3] },
	{ forma: "disco", l: 62, a: 62, x: 97, y: 7, xm: 94, ym: 5, f: [4, 4, -5, -4] },
	{ forma: "capsula", l: 104, a: 64, x: 110, y: 41, xm: 96, ym: 38, f: [-6, -3, 5, 4] },
	{ forma: "gota", l: 78, a: 78, x: 104, y: 77, xm: 97, ym: 74, f: [3, -5, -4, 5] },
] as const;

interface Estado {
	/** A peça no arco. */
	atual: number;
	/** A que estava antes — fica embaixo enquanto a nova imprime por cima. */
	base: number | null;
	/** Qual peça está em cada lugar em volta. */
	lugares: number[];
	/** O próximo lugar que o relógio vai buscar. */
	vez: number;
	/** Muda a cada troca: é o que reinicia a impressão e o fio. */
	chave: number;
	/** Se foi a pessoa que trocou — só então o leitor de tela ouve. */
	pedido: boolean;
}

type Acao = { tipo: "avancar" } | { tipo: "voltar" } | { tipo: "escolher"; lugar: number };

function trocar(e: Estado, lugar: number, vez: number, pedido: boolean): Estado {
	const lugares = [...e.lugares];
	const vem = lugares[lugar];
	if (vem === undefined) return e;
	lugares[lugar] = e.atual;
	return { atual: vem, base: e.atual, lugares, vez, chave: e.chave + 1, pedido };
}

function reduzir(e: Estado, a: Acao): Estado {
	const n = e.lugares.length;
	if (n === 0) return e;
	switch (a.tipo) {
		case "avancar":
			return trocar(e, e.vez % n, (e.vez + 1) % n, false);
		case "voltar": {
			// Desfaz a última volta do relógio: a mesma troca, ao contrário.
			const lugar = (e.vez - 1 + n) % n;
			return trocar(e, lugar, lugar, true);
		}
		case "escolher":
			return trocar(e, a.lugar, e.vez, true);
	}
}

function inicial(total: number): Estado {
	const lugares = Array.from({ length: Math.min(total - 1, LUGARES.length) }, (_, i) => i + 1);
	return { atual: 0, base: null, lugares, vez: 0, chave: 0, pedido: false };
}

/** Variáveis de lugar e de flutuação de uma peça em volta. */
function estiloLugar(i: number): CSSProperties {
	const l = LUGARES[i];
	if (!l) return {};
	const [a, b, c, d] = l.f;
	return {
		"--sx": l.x,
		"--sy": l.y,
		"--sxm": l.xm,
		"--sym": l.ym,
		"--sl": l.l,
		"--sa": l.a,
		"--lj-f-x0": `${a}px`,
		"--lj-f-y0": `${b}px`,
		"--lj-f-x1": `${b}px`,
		"--lj-f-y1": `${c}px`,
		"--lj-f-x2": `${c}px`,
		"--lj-f-y2": `${d}px`,
		"--lj-f-x3": `${d}px`,
		"--lj-f-y3": `${a}px`,
		"--lj-f-dur": `${9 + i * 1.3}s`,
		"--lj-f-atraso": `-${(i * 2.7).toFixed(1)}s`,
	} as CSSProperties;
}

/** O que dá para saber sem esperar o JavaScript: a preferência de movimento. */
function querMenosMovimento() {
	return (
		typeof window !== "undefined" &&
		window.matchMedia("(prefers-reduced-motion: reduce)").matches
	);
}

export function HeroiImprime({ itens }: { itens: Produto[] }) {
	const [e, despachar] = useReducer(reduzir, itens.length, inicial);
	const [pausaDaPessoa, setPausaDaPessoa] = useState(false);
	const [pausaDoContexto, setPausaDoContexto] = useState(false);
	const [quieto, setQuieto] = useState(false);
	const raiz = useRef<HTMLDivElement>(null);
	const cena = useRef<HTMLDivElement>(null);
	const toque = useRef<{ x: number; y: number; arrastou: boolean } | null>(null);

	// Movimento reduzido: não anda sozinho. Lido depois de montar, para o HTML
	// do servidor e o primeiro render do cliente serem o mesmo.
	useEffect(() => {
		const m = window.matchMedia("(prefers-reduced-motion: reduce)");
		const ler = () => setQuieto(m.matches);
		ler();
		m.addEventListener("change", ler);
		return () => m.removeEventListener("change", ler);
	}, []);

	// Fora da tela ou com a aba escondida, o relógio para.
	useEffect(() => {
		const el = raiz.current;
		if (!el) return;
		let visivel = true;
		const atualizar = () => setPausaDoContexto(!visivel || document.hidden);
		const io = new IntersectionObserver(([r]) => {
			visivel = r?.isIntersecting ?? true;
			atualizar();
		});
		io.observe(el);
		document.addEventListener("visibilitychange", atualizar);
		return () => {
			io.disconnect();
			document.removeEventListener("visibilitychange", atualizar);
		};
	}, []);

	const [pausaDoPonteiro, setPausaDoPonteiro] = useState(false);
	const parado = quieto || pausaDaPessoa || pausaDoContexto || pausaDoPonteiro;

	/*
	 * A inclinação: escrita direto no estilo, sem estado. Um `setState` por
	 * movimento do mouse re-renderizaria as imagens sessenta vezes por
	 * segundo para mudar dois números.
	 */
	const inclinar = useCallback((ev: React.PointerEvent) => {
		if (ev.pointerType !== "mouse" || querMenosMovimento()) return;
		const el = cena.current;
		if (!el) return;
		const r = el.getBoundingClientRect();
		const px = (ev.clientX - r.left) / r.width - 0.5;
		const py = (ev.clientY - r.top) / r.height - 0.5;
		el.style.setProperty("--rx", `${(-py * 7).toFixed(2)}deg`);
		el.style.setProperty("--ry", `${(px * 9).toFixed(2)}deg`);
	}, []);

	const soltar = useCallback(() => {
		const el = cena.current;
		if (!el) return;
		el.style.setProperty("--rx", "0deg");
		el.style.setProperty("--ry", "0deg");
	}, []);

	if (itens.length === 0) return null;
	const atual = itens[e.atual];
	const base = e.base === null ? null : itens[e.base];
	if (!atual) return null;

	// A peça que vem em seguida já fica baixando, invisível, para a impressão
	// não começar sobre um quadro vazio.
	const proximoIndice = e.lugares[e.vez % Math.max(1, e.lugares.length)];
	const proxima = proximoIndice === undefined ? null : itens[proximoIndice];

	const sizesArco = "(max-width: 640px) 300px, (max-width: 1024px) 340px, 380px";

	return (
		<div
			ref={raiz}
			className="lj-vh"
			data-parado={parado ? "1" : undefined}
			data-primeira={e.chave === 0 ? "1" : undefined}
			role="region"
			aria-roledescription="carrossel"
			aria-label="Peças feitas aqui"
			onPointerEnter={ev => ev.pointerType === "mouse" && setPausaDoPonteiro(true)}
			onPointerLeave={() => setPausaDoPonteiro(false)}
			onFocus={() => setPausaDoPonteiro(true)}
			onBlur={ev => {
				if (!ev.currentTarget.contains(ev.relatedTarget as Node | null)) setPausaDoPonteiro(false);
			}}
		>
			<div
				ref={cena}
				className="lj-vh-cena"
				onPointerMove={inclinar}
				onPointerLeave={soltar}
			>
				<Link
					href={`/produto/${atual.id}`}
					className="lj-arco-palco camadas lj-vh-palco"
					aria-label={`${atual.nome}, ${preco(atual.preco)}`}
					draggable={false}
					onPointerDown={ev => {
						toque.current = { x: ev.clientX, y: ev.clientY, arrastou: false };
					}}
					onPointerUp={ev => {
						const t = toque.current;
						if (!t) return;
						const dx = ev.clientX - t.x;
						const dy = ev.clientY - t.y;
						if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
							t.arrastou = true;
							despachar({ tipo: dx < 0 ? "avancar" : "voltar" });
						}
					}}
					onClick={ev => {
						// Arrastar para o lado troca a peça; não abre a ficha.
						if (toque.current?.arrastou) ev.preventDefault();
						toque.current = null;
					}}
				>
					{/* embaixo: a peça anterior, ou o desenho de traço na primeira vez */}
					<span className="lj-vh-camada" data-papel="base" aria-hidden="true">
						{base?.fotos?.[0] ? (
							<Image
								src={base.fotos[0]}
								alt=""
								fill
								sizes={sizesArco}
								className="lj-foto"
								draggable={false}
							/>
						) : (
							<span className="lj-vh-traco">
								<ArteHeroi />
							</span>
						)}
					</span>

					{/* em cima: a peça nova, sendo impressa */}
					<span key={e.chave} className="lj-vh-camada" data-papel="topo">
						<span className="lj-vh-miolo">
							{atual.fotos?.[0] && (
								<Image
									src={atual.fotos[0]}
									alt=""
									fill
									priority={e.chave === 0}
									sizes={sizesArco}
									className="lj-foto lj-vh-foto"
									draggable={false}
								/>
							)}
						</span>
						<span className="lj-vh-bico" aria-hidden="true" />
					</span>

					{proxima?.fotos?.[0] && (
						<span className="lj-vh-camada" data-papel="espera" aria-hidden="true">
							<Image
								src={proxima.fotos[0]}
								alt=""
								fill
								loading="eager"
								sizes={sizesArco}
								className="lj-foto"
							/>
						</span>
					)}
				</Link>

				{/* o fio: o relógio da troca, contornando o arco */}
				<svg
					className="lj-vh-fio"
					viewBox="0 0 380 475"
					preserveAspectRatio="none"
					aria-hidden="true"
					focusable="false"
				>
					<path className="lj-vh-fio-trilho" d={FIO} />
					{!quieto && (
						<path
							key={e.chave}
							className="lj-vh-fio-tempo"
							d={FIO}
							pathLength={1}
							style={{ animationDuration: `${TEMPO_MS}ms` }}
							onAnimationEnd={() => despachar({ tipo: "avancar" })}
						/>
					)}
				</svg>
			</div>

			<Link
				key={`nota-${e.chave}`}
				href={`/produto/${atual.id}`}
				className="lj-nota lj-vh-nota"
				data-estado={atual.disponibilidade}
				tabIndex={-1}
				aria-hidden="true"
			>
				<span className="truncate">{atual.nome}</span>
				<span className="lj-vh-nota-preco">{preco(atual.preco)}</span>
				<Seta />
			</Link>

			{!quieto && (
				<button
					type="button"
					className="lj-pausa lj-vh-pausa"
					onClick={() => setPausaDaPessoa(p => !p)}
					aria-label={pausaDaPessoa ? "Continuar passando as peças" : "Parar de passar as peças"}
				>
					<IconePausa pausado={pausaDaPessoa} />
				</button>
			)}

			{e.lugares.map((indice, lugar) => {
				const p = itens[indice];
				const l = LUGARES[lugar];
				if (!p || !l) return null;
				return (
					<button
						key={lugar}
						type="button"
						className="lj-vh-seixo"
						data-forma={l.forma}
						style={estiloLugar(lugar)}
						onClick={() => despachar({ tipo: "escolher", lugar })}
						aria-label={`Mostrar ${p.nome}`}
					>
						<span key={p.id} className="lj-vh-seixo-corpo">
							{p.fotos?.[0] && (
								<Image
									src={p.fotos[0]}
									alt=""
									fill
									sizes="(max-width: 640px) 80px, 110px"
									className="lj-foto"
									draggable={false}
								/>
							)}
						</span>
					</button>
				);
			})}

			<p className="sr-only" aria-live="polite">
				{e.pedido ? `${atual.nome}, ${preco(atual.preco)}. ${ROTULO_DISPONIBILIDADE[atual.disponibilidade].curto}.` : ""}
			</p>
		</div>
	);
}

/*
 * O contorno do arco, 10 unidades para fora, numa caixa de 380 × 475 (o arco
 * é 4:5). Sai do canto de baixo à esquerda, sobe, dá a volta por cima e
 * termina no canto de baixo à direita — onde fica o botão de pausa. O trecho
 * de baixo fica de fora: ali está a etiqueta da peça.
 */
const FIO = "M 28 485 A 38 38 0 0 1 -10 447 V 190 A 200 200 0 0 1 390 190 V 447 A 38 38 0 0 1 352 485";
