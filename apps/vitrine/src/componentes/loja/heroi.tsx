"use client";

import Image from "next/image";
import Link from "next/link";
import {
	useCallback,
	useEffect,
	useReducer,
	useRef,
	useState,
	type CSSProperties,
	type PointerEvent as EventoPonteiro,
} from "react";
import { preco, ROTULO_DISPONIBILIDADE, type Produto } from "@/dados/loja";

/**
 * O HERÓI LÍQUIDO.
 *
 * ────────────────────────────────────────────────────────────────────────────
 * Pedido do usuário (2026-12-07), com uma foto de ferrofluido de referência:
 * a foto principal num retângulo vertical de cantos arredondados, as outras
 * em gotas redondas flutuando em volta, e a troca "como água se encontrando".
 *
 * A peça em destaque é um retângulo 4:5 com um aro azul-marinho; as outras
 * são gotas do mesmo azul com a foto dentro. Na troca:
 *
 *   1. a gota escolhida vai até a foto grande e ENCOSTA — é o momento em
 *      que o líquido faz a ponte entre as duas;
 *   2. é puxada para dentro, e a foto nova se ESPALHA a partir do ponto em
 *      que ela tocou a borda, com o retângulo balançando com o impacto;
 *   3. a foto antiga sai pelo mesmo ponto numa gota nova, que nasce ainda
 *      grudada (a ponte de novo), se desprende e volta com um quique.
 *
 * ────────────────────────────────────────────────────────────────────────────
 * O RELÓGIO É A PRÓPRIA GOTA (segunda rodada, mesmo dia)
 *
 * A primeira versão tinha um botão de pausa com o tempo correndo num anel, e
 * o usuário pediu outra estratégia. Agora o tempo se vê no líquido: a
 * próxima gota (`data-vez`) descansa um instante e vai sendo ATRAÍDA pela
 * foto grande, cada vez mais depressa, como ferrofluido perto de um ímã. A
 * ponte começa a se formar antes do toque, e quando ela encosta a troca
 * acontece. Quem olha sabe qual peça vem e quando, sem ícone nenhum.
 *
 * E a pedido do usuário o movimento não para: nem com o ponteiro em cima nem
 * com o foco dentro. Só para onde ninguém está vendo (fora da tela, aba
 * escondida) e com `prefers-reduced-motion`, que desliga tudo.
 *
 * ────────────────────────────────────────────────────────────────────────────
 * COMO O LÍQUIDO É FEITO
 *
 * Duas camadas com as mesmas formas, uma sobre a outra.
 *
 *   EMBAIXO, só o azul: gotas e retângulo chapados, com o filtro SVG clássico
 *   de gosma — desfoque, depois um corte duro na transparência. Onde duas
 *   formas borradas se somam passa do corte, e nasce a ponte entre elas.
 *
 *   EM CIMA, as fotos — e o aro NÍTIDO, desenhado aqui (`box-shadow` de
 *   espalhamento), não no líquido. É o conserto das "bordas mudando com bug"
 *   que o usuário viu na primeira versão: o filtro ligava só na troca, e o
 *   corte arredonda canto e afina gota pequena, então o aro mudava de forma
 *   no meio da animação. Agora o líquido embaixo é 1px menor que o aro de
 *   cima e fica sempre escondido sob ele; o filtro só aparece onde não há
 *   forma nenhuma por cima — na ponte. E ele fica sempre ligado, porque a
 *   ponte agora nasce durante a espera (a gota atraída) e com o ímã.
 *
 * As duas camadas andam juntas: cada gota existe nas duas, com as mesmas
 * variáveis e animações, montadas no mesmo instante. O ímã (`ima.tsx`)
 * escreve o mesmo deslocamento nas duas (`data-ima` e `data-ima-eco`).
 *
 * CADA MOVIMENTO NA SUA CAMADA, para nenhum apagar o outro:
 *
 *   .lj-liq-lugar   transform  a flutuação          (folha)
 *                   translate  o ímã do ponteiro    (ima.tsx)
 *   .lj-liq-puxa    translate  a atração — o relógio (folha)
 *   .lj-liq-viaja   transform  a entrada e a troca  (folha)
 *   .lj-liq-mae     rotate     a inclinação 3D      (aqui, por variável)
 *                   transform  o balanço do impacto (folha)
 *
 * SEM PISCAR NA VIRADA. As fotos são listas com chave pelo índice da peça.
 * Quando a troca termina e o estado vira, o React mantém o MESMO elemento —
 * a foto que acabou de se espalhar continua sendo o nó que está na tela.
 *
 * ACESSIBILIDADE: com `prefers-reduced-motion` não anda sozinho, não
 * flutua, não inclina e troca na hora. A troca só é anunciada ao leitor de
 * tela quando foi a pessoa que pediu.
 * ────────────────────────────────────────────────────────────────────────────
 */

/**
 * A troca inteira. É a `--lj-liq-troca` da folha; este número só serve de
 * rede de segurança, se o fim da animação não chegar. O tempo de espera
 * entre uma troca e outra mora só na folha (`--lj-liq-tempo`): quem conta é
 * a animação da gota atraída.
 */
const TROCA_MS = 1600;

/** O quanto a foto grande inclina, em graus, com o mouse no canto. */
const INCLINA = 9;

/**
 * As gotas — todas redondas, a pedido do usuário. Tudo em fração da LARGURA
 * da foto grande (`--w` na folha), com a origem no canto de cima à esquerda
 * dela: `x`/`y` são o centro da gota e `d` o diâmetro. A foto grande ocupa
 * de 0 a 1 na largura e de 0 a 1,25 na altura.
 *
 * `m` é o celular: duas colunas, três gotas à esquerda e duas à direita, na
 * altura da própria foto — para o herói inteiro caber na primeira dobra
 * (a fileira embaixo da foto, da primeira versão, cortava as gotas). `c` é
 * do tablet para cima: um cacho à esquerda, entre o texto e a foto.
 *
 * No celular toda gota tem 0,22 da foto, que no menor tamanho (200px) ainda
 * dá 44px de alvo. Nos dois, nenhuma fica a menos de ~13px da vizinha ou da
 * foto — o alcance do filtro, para a ponte não surgir parada.
 *
 * A ordem é a do relógio: no celular ela alterna os lados.
 *
 * `f` é o quanto ela flutua, em px — pouco: é um botão, e alvo que foge do
 * dedo é alvo errado.
 */
type Trio = readonly [x: number, y: number, d: number];

const LUGARES: readonly { m: Trio; c: Trio; f: readonly [number, number, number, number] }[] = [
	{ m: [-0.175, 0.17, 0.22], c: [-0.22, 0.15, 0.28], f: [3, -3, -2, 3] },
	{ m: [1.175, 0.4, 0.22], c: [-0.17, 0.46, 0.19], f: [-2, 3, 3, -2] },
	{ m: [-0.175, 0.63, 0.22], c: [-0.335, 0.71, 0.23], f: [3, 2, -3, -2] },
	{ m: [1.175, 0.9, 0.22], c: [-0.16, 0.96, 0.17], f: [-3, -2, 2, 3] },
	{ m: [-0.175, 1.08, 0.22], c: [-0.31, 1.17, 0.2], f: [2, -3, -3, 2] },
];

/**
 * Até onde a gota atraída chega, em fração de `--w`, antes de a troca
 * começar: a ~3px da foto. A ponte já está formada aí — o filtro alcança uns
 * 8 a 13px —, e o resto do caminho é a própria troca.
 */
const FOLGA_DA_ATRACAO = 0.012;

const SIZES_MAE = "(max-width: 639px) 250px, 330px";
const SIZES_GOTA = "(max-width: 639px) 56px, 96px";

interface Estado {
	/** A peça em destaque. */
	atual: number;
	/** Qual peça está em cada gota. */
	lugares: number[];
	/** A gota que está sendo atraída — a próxima a entrar. */
	vez: number;
	/** Muda a cada troca: reinicia a etiqueta. */
	chave: number;
	/** Se foi a pessoa que trocou — só então o leitor de tela ouve. */
	pedido: boolean;
}

interface Pedido {
	lugar: number;
	vez: number;
	pedido: boolean;
}

/**
 * Uma troca em andamento, com a geometria que a folha anima. Tudo medido a
 * partir do LUGAR da gota (sem a atração), em px.
 */
interface Troca extends Pedido {
	/** Onde a gota está quando a troca começa — quanto a atração já a trouxe. */
	sx: number;
	sy: number;
	/** Onde ela ENCOSTA na foto (e a ponte fica cheia). */
	bx: number;
	by: number;
	/** O ponto, dentro da foto, onde ela é engolida. */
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

/**
 * Para onde a gota é atraída: na direção do ponto mais próximo da foto, até
 * sobrar `FOLGA_DA_ATRACAO` entre as bordas. Em fração de `--w`, para a
 * folha multiplicar pelo tamanho do momento.
 */
function atracao([x, y, d]: Trio): [number, number] {
	const ex = Math.min(Math.max(x, 0), 1) - x;
	const ey = Math.min(Math.max(y, 0), 1.25) - y;
	const longe = Math.hypot(ex, ey);
	if (longe === 0) return [0, 0];
	const anda = Math.max(0, longe - d / 2 - FOLGA_DA_ATRACAO) / longe;
	return [ex * anda, ey * anda];
}

const fr = (v: number) => Number(v.toFixed(4));

/** Variáveis de lugar, atração e flutuação de uma gota — iguais nas duas camadas. */
function estiloLugar(i: number): CSSProperties {
	const l = LUGARES[i];
	if (!l) return {};
	const [a, b, c, d] = l.f;
	const [amx, amy] = atracao(l.m);
	const [acx, acy] = atracao(l.c);
	return {
		"--mx": l.m[0],
		"--my": l.m[1],
		"--md": l.m[2],
		"--cx": l.c[0],
		"--cy": l.c[1],
		"--cd": l.c[2],
		"--amx": fr(amx),
		"--amy": fr(amy),
		"--acx": fr(acx),
		"--acy": fr(acy),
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
 * A geometria da troca, medida na tela — com a flutuação, o ímã e a atração
 * do momento.
 *
 * Tudo relativo ao LUGAR da gota (`lugar`), que é onde a animação da troca
 * mora; a atração já percorrida entra como ponto de partida (`sx`/`sy`),
 * porque a camada que atrai larga a gota no mesmo quadro em que a troca a
 * pega — sem esse ponto, ela pularia de volta para casa.
 *
 * Três pontos. Onde a gota ENCOSTA: andando na direção da borda mais
 * próxima, até passar dela um quinto do próprio raio — é a sobreposição que
 * garante a ponte cheia. Onde ela é ENGOLIDA: 20% para dentro da foto, já
 * toda embaixo da imagem. E de onde a foto nova se ESPALHA: a borda mais
 * próxima, porque é por ali que o líquido entra.
 */
function medir(mae: HTMLElement, lugar: HTMLElement): Omit<Troca, keyof Pedido> {
	const m = mae.getBoundingClientRect();
	const s = lugar.getBoundingClientRect();
	const p = lugar.firstElementChild?.getBoundingClientRect() ?? s;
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
	return {
		sx: p.left + p.width / 2 - sx,
		sy: p.top + p.height / 2 - sy,
		bx: ex * anda,
		by: ey * anda,
		dx: cx - sx,
		dy: cy - sy,
		rx,
		ry,
		rr,
	};
}

const px = (v: number) => `${v.toFixed(1)}px`;

export function HeroiLiquido({ itens }: { itens: Produto[] }) {
	const [e, despachar] = useReducer(trocar, itens.length, inicial);
	const [troca, setTroca] = useState<Troca | null>(null);
	const [intro, setIntro] = useState(true);
	const [foraDeVista, setForaDeVista] = useState(false);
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

	// A entrada: as gotas saem de dentro da foto. Enquanto isso, nada é atraído.
	useEffect(() => {
		const t = window.setTimeout(() => setIntro(false), querMenosMovimento() ? 0 : 2300);
		return () => window.clearTimeout(t);
	}, []);

	// Fora da tela ou com a aba escondida, o relógio para — onde ninguém vê.
	useEffect(() => {
		const el = raiz.current;
		if (!el) return;
		let visivel = true;
		const atualizar = () => setForaDeVista(!visivel || document.hidden);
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
	const vez = n > 0 ? e.vez % n : -1;

	/** A gota atraída chegou (ou alguém arrastou para o lado): ela entra. */
	const avancar = (pedido: boolean) => {
		if (n > 0) iniciar({ lugar: vez, vez: (vez + 1) % n, pedido });
	};
	/** Tocar numa gota. Se for a que já vinha, o relógio passa para a seguinte. */
	const escolher = (i: number) => {
		iniciar({ lugar: i, vez: i === vez ? (vez + 1) % n : vez, pedido: true });
	};
	const voltar = () => {
		// Desfaz a última troca do relógio: a mesma troca, ao contrário.
		if (n === 0) return;
		const lugar = (vez - 1 + n) % n;
		iniciar({ lugar, vez: lugar, pedido: true });
	};

	/**
	 * A inclinação 3D, só com mouse. O lado do cursor sobe na direção dele —
	 * o mesmo verbo do ímã das gotas. Escrita direto na variável, sem estado:
	 * re-renderizar o herói a cada movimento do mouse seria desperdício, e a
	 * transição da folha é que suaviza.
	 */
	const inclinar = (ev: EventoPonteiro<HTMLElement>) => {
		if (ev.pointerType !== "mouse" || quieto) return;
		const r = ev.currentTarget.getBoundingClientRect();
		const x = (ev.clientX - r.left) / r.width - 0.5;
		const y = (ev.clientY - r.top) / r.height - 0.5;
		const angulo = Math.min(1, Math.hypot(x, y) * 2) * INCLINA;
		raiz.current?.style.setProperty(
			"--giro",
			angulo < 0.05 ? "0 0 1 0deg" : `${y.toFixed(3)} ${(-x).toFixed(3)} 0 ${angulo.toFixed(2)}deg`,
		);
	};
	const endireitar = () => raiz.current?.style.removeProperty("--giro");

	if (itens.length === 0) return null;
	const atual = itens[e.atual];
	if (!atual) return null;

	const parado = quieto || foraDeVista;
	const vem = troca ? e.lugares[troca.lugar] : undefined;
	const camadas = vem === undefined ? [e.atual] : [e.atual, vem];

	// A peça que vem a seguir já fica baixando, invisível, para a foto não se
	// espalhar sobre um quadro vazio.
	const proximoIndice = vez >= 0 ? e.lugares[vez] : undefined;
	const proxima = proximoIndice === undefined ? null : itens[proximoIndice];

	const estiloTroca = troca
		? ({
				"--sx": px(troca.sx),
				"--sy": px(troca.sy),
				"--bx": px(troca.bx),
				"--by": px(troca.by),
				"--dx": px(troca.dx),
				"--dy": px(troca.dy),
				"--rx": px(troca.rx),
				"--ry": px(troca.ry),
				"--rr": px(troca.rr),
			} as CSSProperties)
		: undefined;

	/** Os atributos que as duas camadas de cada gota precisam ter iguais. */
	const marcas = (i: number) => ({
		"data-vez": i === vez ? "1" : undefined,
		"data-indo": troca?.lugar === i && vem !== undefined ? "1" : undefined,
	});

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
			onAnimationEnd={ev => {
				if (!(ev.target as HTMLElement).closest(".lj-liq-fotos")) return;
				if (ev.animationName === "lj-liq-puxa") avancar(false);
				else if (ev.animationName === "lj-liq-troca") concluir();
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
						<feGaussianBlur in="SourceGraphic" stdDeviation="6" />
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
							style={estiloLugar(i)}
							data-ima-eco={`liq-${i}`}
							{...marcas(i)}
						>
							<span className="lj-liq-puxa">
								<span className="lj-liq-viaja">
									<span className="lj-liq-gota" />
								</span>
							</span>
						</span>
					))}
				</div>

				{/* em cima: as fotos, com o aro nítido */}
				<div className="lj-liq-fotos">
					<Link
						ref={mae}
						href={`/produto/${atual.id}`}
						className="lj-liq-mae"
						aria-label={atual.preco === null ? atual.nome : `${atual.nome}, ${preco(atual.preco)}`}
						draggable={false}
						onPointerMove={inclinar}
						onPointerLeave={endireitar}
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
							{/* Sem preço, a nota fica só com o nome: "Sob consulta" em destaque no topo da loja chamava mais atenção que a peça. */}
							{atual.preco !== null && <span className="lj-liq-nota-preco">{preco(atual.preco)}</span>}
						</span>
					</Link>

					{e.lugares.map((indice, i) => {
						const p = itens[indice];
						if (!p) return null;
						const indo = troca?.lugar === i && vem !== undefined;
						// Na troca, a gota carrega as duas: a que vai embora e a que volta.
						const fotos = indo ? [indice, e.atual] : [indice];
						return (
							<span
								key={i}
								ref={el => {
									gotas.current[i] = el;
								}}
								className="lj-liq-lugar"
								style={estiloLugar(i)}
								data-ima={`liq-${i}`}
								{...marcas(i)}
							>
								<span className="lj-liq-puxa">
									<span className="lj-liq-viaja">
										<button
											type="button"
											className="lj-liq-bola"
											onClick={() => escolher(i)}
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
							</span>
						);
					})}
				</div>
			</div>

			<p className="sr-only" aria-live="polite">
				{e.pedido ? descreverParaLeitor(atual) : ""}
			</p>
		</div>
	);
}

/** O que o leitor de tela anuncia na troca: o nome, e o preço e o prazo só quando dizem algo. */
function descreverParaLeitor(p: Produto): string {
	const partes = [p.nome];
	if (p.preco !== null) partes.push(preco(p.preco));
	if (p.disponibilidade !== "SOB_ENCOMENDA") partes.push(ROTULO_DISPONIBILIDADE[p.disponibilidade].curto);
	return `${partes.join(", ")}.`;
}
