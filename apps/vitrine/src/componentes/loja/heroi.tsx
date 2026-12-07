"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useReducer, useRef, useState, type CSSProperties } from "react";
import { preco, ROTULO_DISPONIBILIDADE, type Produto } from "@/dados/loja";
import { IconePausa } from "./galeria";

/**
 * O HERÓI LÍQUIDO.
 *
 * ────────────────────────────────────────────────────────────────────────────
 * Pedido do usuário (2026-12-07), com uma foto de ferrofluido de referência:
 * a foto principal num retângulo vertical de cantos arredondados, as outras
 * em gotas flutuando em volta, e a troca "como água se encontrando".
 *
 * A peça em destaque é um retângulo 4:5 com um aro azul-marinho; as outras
 * são gotas do mesmo azul (discos e quadrados arredondados) com a foto
 * dentro. Na troca:
 *
 *   1. a gota escolhida vai até a foto grande e ENCOSTA — é o momento em
 *      que o líquido faz a ponte entre as duas, e ela fica ali um instante;
 *   2. é puxada para dentro, e a foto nova se ESPALHA a partir do ponto em
 *      que ela tocou a borda, com o retângulo balançando com o impacto;
 *   3. a foto antiga sai pelo mesmo ponto numa gota nova, que nasce ainda
 *      grudada (a ponte de novo), se desprende e volta para o lugar com um
 *      quique.
 *
 * COMO O LÍQUIDO É FEITO. São duas camadas com as mesmas formas, uma sobre
 * a outra. Embaixo, só o azul: gotas e retângulo chapados. Em cima, as fotos,
 * recuadas pela espessura do aro (`--aro`). O efeito de gosma é o filtro SVG
 * clássico — desfoque, e depois um corte duro na transparência: onde duas
 * formas borradas se somam passa do corte, e nasce a ponte entre elas. O
 * filtro vai SÓ na camada de baixo, que é chapada, para a ponte sair limpa;
 * em cima de foto ele borraria a foto.
 *
 * O filtro só liga durante a troca e a entrada. Desfoque de 10px numa área
 * do tamanho do herói, recalculado a cada quadro com as gotas flutuando,
 * pesaria no celular o tempo todo para um efeito que só aparece quando
 * alguma coisa se encontra. Por isso as gotas guardam distância umas das
 * outras e da foto grande: perto demais, a ponte apareceria do nada no
 * instante em que o filtro liga.
 *
 * As duas camadas precisam andar juntas. Cada gota existe nas duas, com as
 * mesmas variáveis e as mesmas animações, montadas no mesmo instante — a
 * flutuação de uma é a da outra. A troca é medida aqui (de onde a gota sai,
 * onde ela toca a foto) e entregue à folha em variáveis; quem anima é o CSS.
 *
 * SEM PISCAR NA VIRADA. As fotos são listas com chave pelo índice da peça.
 * Quando a troca termina e o estado vira, o React mantém o MESMO elemento —
 * a foto que acabou de se espalhar continua sendo o nó que está na tela, só
 * perde o recorte. Trocar o `src` de uma imagem fixa piscaria.
 *
 * ACESSIBILIDADE, que carrossel automático costuma esquecer:
 *  - pausa à vista (WCAG 2.2.2), com o tempo correndo num anel em volta, e
 *    pausa sozinho com o ponteiro em cima, com o foco dentro, com a aba
 *    escondida e fora da tela;
 *  - `prefers-reduced-motion`: não anda sozinho, não flutua e troca na hora;
 *  - a troca só é anunciada ao leitor de tela quando foi a pessoa que pediu.
 * ────────────────────────────────────────────────────────────────────────────
 */

/** Quanto tempo cada peça fica em destaque, com o anel dando a volta. */
const TEMPO_MS = 6000;

/**
 * A troca inteira. É a `--lj-liq-troca` da folha; este número só serve de
 * rede de segurança, se o fim da animação não chegar.
 */
const TROCA_MS = 1600;

/**
 * As gotas. Tudo em fração da LARGURA da foto grande (`--w` na folha), com a
 * origem no canto de cima à esquerda dela: `x`/`y` são o centro da gota e
 * `d` o diâmetro. A foto grande ocupa de 0 a 1 na largura e de 0 a 1,25 na
 * altura.
 *
 * `m` é o celular: uma fileira ondulada embaixo da foto. `c` é do tablet
 * para cima: um cacho à esquerda. Nos dois, a menor gota dá pelo menos 47px
 * de alvo, e nenhuma fica a menos de ~18px da vizinha ou da foto — o
 * alcance do filtro, para a ponte não surgir sem ninguém se mexer.
 *
 * `f` é o quanto ela flutua, em px — pouco: é um botão, e alvo que foge do
 * dedo é alvo errado.
 */
type Trio = readonly [x: number, y: number, d: number];

const LUGARES: readonly {
	forma: "disco" | "quadrado";
	m: Trio;
	c: Trio;
	f: readonly [number, number, number, number];
}[] = [
	{ forma: "disco", m: [-0.02, 1.43, 0.19], c: [-0.22, 0.15, 0.28], f: [3, -3, -2, 3] },
	{ forma: "quadrado", m: [0.24, 1.5, 0.21], c: [-0.17, 0.46, 0.19], f: [-2, 3, 3, -2] },
	{ forma: "disco", m: [0.5, 1.44, 0.18], c: [-0.335, 0.71, 0.23], f: [3, 2, -3, -2] },
	{ forma: "disco", m: [0.76, 1.5, 0.21], c: [-0.16, 0.96, 0.17], f: [-3, -2, 2, 3] },
	{ forma: "quadrado", m: [1.02, 1.43, 0.19], c: [-0.31, 1.17, 0.2], f: [2, -3, -3, 2] },
];

const SIZES_MAE = "(max-width: 639px) 280px, 330px";
const SIZES_GOTA = "(max-width: 639px) 56px, 96px";

interface Estado {
	/** A peça em destaque. */
	atual: number;
	/** Qual peça está em cada gota. */
	lugares: number[];
	/** A próxima gota que o relógio vai buscar. */
	vez: number;
	/** Muda a cada troca: reinicia o anel e a etiqueta. */
	chave: number;
	/** Se foi a pessoa que trocou — só então o leitor de tela ouve. */
	pedido: boolean;
}

interface Pedido {
	lugar: number;
	vez: number;
	pedido: boolean;
}

/** Uma troca em andamento, com a geometria que a folha anima. */
interface Troca extends Pedido {
	/** Do centro da gota até onde ela ENCOSTA na foto (e a ponte se forma). */
	bx: number;
	by: number;
	/** Do centro da gota até o ponto, dentro da foto, onde ela é engolida. */
	dx: number;
	dy: number;
	/** Onde ela toca a borda — o centro de onde a foto nova se espalha. */
	rx: number;
	ry: number;
	/** O raio que cobre a foto inteira a partir dali. */
	rr: number;
}

function trocar(e: Estado, p: Pedido): Estado {
	const lugares = [...e.lugares];
	const vem = lugares[p.lugar];
	if (vem === undefined) return e;
	lugares[p.lugar] = e.atual;
	return { atual: vem, lugares, vez: p.vez, chave: e.chave + 1, pedido: p.pedido };
}

function inicial(total: number): Estado {
	const lugares = Array.from({ length: Math.max(0, Math.min(total - 1, LUGARES.length)) }, (_, i) => i + 1);
	return { atual: 0, lugares, vez: 0, chave: 0, pedido: false };
}

/** Variáveis de lugar e de flutuação de uma gota — iguais nas duas camadas. */
function estiloLugar(i: number): CSSProperties {
	const l = LUGARES[i];
	if (!l) return {};
	const [a, b, c, d] = l.f;
	return {
		"--mx": l.m[0],
		"--my": l.m[1],
		"--md": l.m[2],
		"--cx": l.c[0],
		"--cy": l.c[1],
		"--cd": l.c[2],
		"--n": i,
		"--lj-f-x0": `${a}px`,
		"--lj-f-y0": `${b}px`,
		"--lj-f-x1": `${b}px`,
		"--lj-f-y1": `${c}px`,
		"--lj-f-x2": `${c}px`,
		"--lj-f-y2": `${d}px`,
		"--lj-f-x3": `${d}px`,
		"--lj-f-y3": `${a}px`,
		"--lj-f-dur": `${8 + i * 1.3}s`,
		"--lj-f-atraso": `-${(i * 2.3).toFixed(1)}s`,
	} as CSSProperties;
}

function querMenosMovimento() {
	return (
		typeof window !== "undefined" &&
		window.matchMedia("(prefers-reduced-motion: reduce)").matches
	);
}

/**
 * A geometria da troca, medida na tela — com a flutuação do momento.
 *
 * Três pontos. Onde a gota ENCOSTA: andando na direção da borda mais
 * próxima, até passar dela um quinto do próprio raio — é a sobreposição que
 * garante a ponte cheia. Onde ela é ENGOLIDA: 20% para dentro da foto, já
 * toda embaixo da imagem. E de onde a foto nova se ESPALHA: a borda mais
 * próxima, porque é por ali que o líquido entra.
 */
function medir(mae: HTMLElement, gota: HTMLElement): Omit<Troca, keyof Pedido> {
	const m = mae.getBoundingClientRect();
	const s = gota.getBoundingClientRect();
	const sx = s.left + s.width / 2;
	const sy = s.top + s.height / 2;
	const entre = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);

	const ex = entre(sx, m.left, m.right) - sx;
	const ey = entre(sy, m.top, m.bottom) - sy;
	const longe = Math.hypot(ex, ey);
	const anda = longe > 0 ? Math.max(0, longe - (s.width / 2) * 0.8) / longe : 0;

	const fundo = Math.min(m.width, m.height) * 0.2;
	const cx = entre(sx, m.left + fundo, m.right - fundo);
	const cy = entre(sy, m.top + fundo, m.bottom - fundo);

	const rx = entre(sx, m.left + 6, m.right - 6) - m.left;
	const ry = entre(sy, m.top + 6, m.bottom - 6) - m.top;
	const rr = Math.hypot(Math.max(rx, m.width - rx), Math.max(ry, m.height - ry)) + 2;
	return { bx: ex * anda, by: ey * anda, dx: cx - sx, dy: cy - sy, rx, ry, rr };
}

export function HeroiLiquido({ itens }: { itens: Produto[] }) {
	const [e, despachar] = useReducer(trocar, itens.length, inicial);
	const [troca, setTroca] = useState<Troca | null>(null);
	const [intro, setIntro] = useState(true);
	const [pausaDaPessoa, setPausaDaPessoa] = useState(false);
	const [pausaDoContexto, setPausaDoContexto] = useState(false);
	const [pausaDoPonteiro, setPausaDoPonteiro] = useState(false);
	const [quieto, setQuieto] = useState(false);

	const raiz = useRef<HTMLDivElement>(null);
	const mae = useRef<HTMLAnchorElement>(null);
	const gotas = useRef<(HTMLSpanElement | null)[]>([]);
	const andamento = useRef<Troca | null>(null);
	const seguro = useRef<number | undefined>(undefined);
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

	// A entrada (as gotas saindo da foto) liga o filtro; depois ele desliga.
	useEffect(() => {
		const t = window.setTimeout(() => setIntro(false), querMenosMovimento() ? 0 : 2300);
		return () => window.clearTimeout(t);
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

	useEffect(() => () => window.clearTimeout(seguro.current), []);

	const concluir = useCallback(() => {
		const t = andamento.current;
		if (!t) return;
		andamento.current = null;
		window.clearTimeout(seguro.current);
		despachar({ lugar: t.lugar, vez: t.vez, pedido: t.pedido });
		setTroca(null);
	}, []);

	const iniciar = useCallback(
		(p: Pedido) => {
			if (andamento.current) return;
			const m = mae.current;
			const g = gotas.current[p.lugar];
			if (querMenosMovimento() || !m || !g) {
				despachar(p);
				return;
			}
			const t: Troca = { ...p, ...medir(m, g) };
			andamento.current = t;
			setTroca(t);
			window.clearTimeout(seguro.current);
			seguro.current = window.setTimeout(concluir, TROCA_MS + 400);
		},
		[concluir],
	);

	const n = e.lugares.length;
	const avancar = (pedido: boolean) => {
		if (n > 0) iniciar({ lugar: e.vez % n, vez: (e.vez + 1) % n, pedido });
	};
	const voltar = () => {
		// Desfaz a última volta do relógio: a mesma troca, ao contrário.
		if (n === 0) return;
		const lugar = (e.vez - 1 + n) % n;
		iniciar({ lugar, vez: lugar, pedido: true });
	};

	if (itens.length === 0) return null;
	const atual = itens[e.atual];
	if (!atual) return null;

	const parado = quieto || pausaDaPessoa || pausaDoContexto || pausaDoPonteiro;
	const vem = troca ? e.lugares[troca.lugar] : undefined;
	const camadas = vem === undefined ? [e.atual] : [e.atual, vem];

	// A peça que o relógio vai buscar já fica baixando, invisível, para a
	// foto não se espalhar sobre um quadro vazio.
	const proximoIndice = n > 0 ? e.lugares[e.vez % n] : undefined;
	const proxima = proximoIndice === undefined ? null : itens[proximoIndice];

	const estiloTroca = troca
		? ({
				"--bx": `${troca.bx.toFixed(1)}px`,
				"--by": `${troca.by.toFixed(1)}px`,
				"--dx": `${troca.dx.toFixed(1)}px`,
				"--dy": `${troca.dy.toFixed(1)}px`,
				"--rx": `${troca.rx.toFixed(1)}px`,
				"--ry": `${troca.ry.toFixed(1)}px`,
				"--rr": `${troca.rr.toFixed(1)}px`,
			} as CSSProperties)
		: undefined;

	return (
		<div
			ref={raiz}
			className="lj-liq"
			style={estiloTroca}
			data-troca={troca ? "1" : undefined}
			data-intro={intro ? "1" : undefined}
			data-parado={parado ? "1" : undefined}
			role="region"
			aria-roledescription="carrossel"
			aria-label="Peças feitas aqui"
			onPointerEnter={ev => ev.pointerType === "mouse" && setPausaDoPonteiro(true)}
			onPointerLeave={() => setPausaDoPonteiro(false)}
			onFocus={() => setPausaDoPonteiro(true)}
			onBlur={ev => {
				if (!ev.currentTarget.contains(ev.relatedTarget as Node | null)) setPausaDoPonteiro(false);
			}}
			onAnimationEnd={ev => {
				if (ev.animationName === "lj-liq-tempo") avancar(false);
				else if (
					ev.animationName === "lj-liq-troca" &&
					(ev.target as HTMLElement).closest(".lj-liq-fotos")
				)
					concluir();
			}}
		>
			{/*
			 * O filtro do líquido. Dois alcances: no celular as gotas são
			 * menores e o mesmo desfoque as apagaria. `x/y/width/height`
			 * folgados porque a região do filtro é medida contra a caixa da
			 * foto grande, e as gotas ficam fora dela.
			 */}
			<svg className="lj-liq-defs" width="0" height="0" aria-hidden="true" focusable="false">
				<defs>
					<filter
						id="lj-liq-goo"
						x="-60%"
						y="-60%"
						width="220%"
						height="220%"
						colorInterpolationFilters="sRGB"
					>
						<feGaussianBlur in="SourceGraphic" stdDeviation="10" />
						<feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9.5" />
					</filter>
					<filter
						id="lj-liq-goo-p"
						x="-60%"
						y="-60%"
						width="220%"
						height="220%"
						colorInterpolationFilters="sRGB"
					>
						<feGaussianBlur in="SourceGraphic" stdDeviation="7" />
						<feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9.5" />
					</filter>
				</defs>
			</svg>

			<div className="lj-liq-cena">
				{/* embaixo: o líquido — só o azul, é aqui que o filtro age */}
				<div className="lj-liq-gotas" aria-hidden="true">
					<span className="lj-liq-mae" />
					{e.lugares.map((_, i) => (
						<span
							key={i}
							className="lj-liq-lugar"
							data-forma={LUGARES[i]?.forma}
							style={estiloLugar(i)}
						>
							<span className="lj-liq-viaja" data-indo={troca?.lugar === i ? "1" : undefined}>
								<span className="lj-liq-gota" />
							</span>
						</span>
					))}
				</div>

				{/* em cima: as fotos, recuadas pelo aro */}
				<div className="lj-liq-fotos">
					<Link
						ref={mae}
						href={`/produto/${atual.id}`}
						className="lj-liq-mae"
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
								if (dx < 0) avancar(true);
								else voltar();
							}
						}}
						onClick={ev => {
							// Arrastar para o lado troca a peça; não abre a ficha.
							if (toque.current?.arrastou) ev.preventDefault();
							toque.current = null;
						}}
					>
						{camadas.map(indice => {
							const p = itens[indice];
							const foto = p?.fotos?.[0];
							if (!foto) return null;
							const chega = indice !== e.atual;
							return (
								<span
									key={indice}
									className="lj-liq-camada"
									data-papel={chega ? "chega" : "base"}
									aria-hidden="true"
								>
									{/* a miniatura já está no cache: cobre enquanto a grande chega */}
									{chega && (
										<Image src={foto} alt="" fill sizes={SIZES_GOTA} className="lj-foto" draggable={false} />
									)}
									<Image
										src={foto}
										alt=""
										fill
										priority={!chega && e.chave === 0}
										loading={chega ? "eager" : undefined}
										sizes={SIZES_MAE}
										className="lj-foto"
										draggable={false}
									/>
								</span>
							);
						})}

						{proxima?.fotos?.[0] && !troca && (
							<span key={`espera-${proximoIndice}`} className="lj-liq-camada" data-papel="espera" aria-hidden="true">
								<Image src={proxima.fotos[0]} alt="" fill loading="eager" sizes={SIZES_MAE} className="lj-foto" />
							</span>
						)}

						<span className="lj-liq-brilho" aria-hidden="true" />

						<span
							key={`nota-${e.chave}`}
							className="lj-nota lj-liq-nota"
							data-estado={atual.disponibilidade}
							aria-hidden="true"
						>
							<span className="lj-liq-nota-nome">{atual.nome}</span>
							<span className="lj-liq-nota-preco">{preco(atual.preco)}</span>
						</span>
					</Link>

					{!quieto && n > 0 && (
						<button
							type="button"
							className="lj-pausa lj-liq-pausa"
							onClick={() => setPausaDaPessoa(p => !p)}
							aria-label={pausaDaPessoa ? "Continuar passando as peças" : "Parar de passar as peças"}
						>
							<IconePausa pausado={pausaDaPessoa} />
							{/* o anel é o relógio: quando fecha a volta, a próxima gota vem */}
							<svg className="lj-liq-relogio" viewBox="0 0 44 44" aria-hidden="true" focusable="false">
								<circle className="lj-liq-relogio-trilho" cx="22" cy="22" r="20" />
								<circle
									key={e.chave}
									className="lj-liq-relogio-tempo"
									cx="22"
									cy="22"
									r="20"
									pathLength={1}
									style={{ animationDuration: `${TEMPO_MS}ms` }}
								/>
							</svg>
						</button>
					)}

					{e.lugares.map((indice, i) => {
						const p = itens[indice];
						if (!p) return null;
						const indo = troca?.lugar === i && vem !== undefined;
						// Na troca, a gota carrega as duas: a que vai embora e a que volta.
						const fotos = indo ? [indice, e.atual] : [indice];
						return (
							<span
								key={i}
								className="lj-liq-lugar"
								data-forma={LUGARES[i]?.forma}
								style={estiloLugar(i)}
							>
								<span
									ref={el => {
										gotas.current[i] = el;
									}}
									className="lj-liq-viaja"
									data-indo={indo ? "1" : undefined}
								>
									<button
										type="button"
										className="lj-liq-bola"
										onClick={() => iniciar({ lugar: i, vez: e.vez, pedido: true })}
										aria-label={`Mostrar ${p.nome}`}
									>
										<span className="lj-liq-bola-fotos">
											{fotos.map(fi => {
												const foto = itens[fi]?.fotos?.[0];
												if (!foto) return null;
												return (
													<span
														key={fi}
														className="lj-liq-bola-foto"
														data-papel={indo ? (fi === indice ? "vem" : "vai") : undefined}
													>
														<Image src={foto} alt="" fill sizes={SIZES_GOTA} className="lj-foto" draggable={false} />
													</span>
												);
											})}
											<span className="lj-liq-brilho" />
										</span>
									</button>
								</span>
							</span>
						);
					})}
				</div>
			</div>

			<p className="sr-only" aria-live="polite">
				{e.pedido ? `${atual.nome}, ${preco(atual.preco)}. ${ROTULO_DISPONIBILIDADE[atual.disponibilidade].curto}.` : ""}
			</p>
		</div>
	);
}
