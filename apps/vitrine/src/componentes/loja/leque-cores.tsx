"use client";

import {
	useEffect,
	useId,
	useRef,
	useState,
	type CSSProperties,
	type KeyboardEvent,
	type PointerEvent,
} from "react";
import {
	etiquetasDaCor,
	indiceInicial,
	temBrilho,
	tintaCss,
	type CorFilamento,
} from "@/dados/cores";
import { Seta } from "./arte";

/** Quantos pixels de arrasto passam uma cartela. */
const PX_POR_CARTELA = 28;
/** Abaixo disto o dedo não arrastou: tocou. */
const LIMIAR_DE_TOQUE = 6;
/** O máximo de cartelas que o leque anda sozinho depois de soltar. */
const EMBALO_MAXIMO = 6;

type Arrasto = {
	id: number;
	x0: number;
	pos0: number;
	pos: number;
	/** Cartelas por milissegundo, para o leque seguir girando ao soltar. */
	vel: number;
	t: number;
	moveu: boolean;
	/** A cartela onde o dedo encostou — o alvo, se for um toque. */
	tocada: number | null;
};

/**
 * O LEQUE DE AMOSTRAS: as cores de filamento como as cartelas de tinta de
 * loja de material de construção, presas num rebite embaixo.
 *
 * Pensado para o dedo, sem nada que dependa de passar o mouse:
 *
 *   - ARRASTAR para o lado gira o leque, e ao soltar ele segue um pouco no
 *     embalo e para numa cartela;
 *   - TOCAR numa cartela traz ela para o meio;
 *   - as SETAS ao lado do nome fazem o mesmo, uma de cada vez — para quem
 *     está de mouse e para quem não arrasta;
 *   - no teclado, o leque é uma lista: setas, Home e End.
 *
 * A cartela do meio sobe e pinta a cartela grande, que é onde a cor se lê
 * de verdade: com as linhas de camada da impressão por cima e o nome.
 *
 * SEM NOME DE MATERIAL. A primeira versão tinha botões PLA / Silk / PETG, e o
 * usuário tirou (2026-12-07): o cliente não sabe o que é nenhum dos três. O
 * que importa para ele vira etiqueta em português — "com brilho",
 * "translúcida", "mais de uma cor".
 *
 * COMO GIRA SEM PESAR. Cada cartela tem o seu índice (`--i`) e o leque tem a
 * posição (`--pos`, fracionária durante o arrasto). O ângulo, a subida da
 * cartela do meio, o desbotar das pontas e a ordem de empilhamento saem da
 * diferença entre os dois, no CSS. Durante o arrasto o JavaScript escreve
 * SÓ `--pos`, direto no elemento — nenhuma renderização do React por quadro.
 * O React só renderiza quando a cartela do meio troca.
 *
 * COMPACTO, na ficha do produto (usuário, 2026-12-21): só o leque e o nome
 * da cor do meio embaixo dele — sem a frase de instrução, sem a cartela
 * grande e sem as setas. É uma área de olhar, ao lado dos detalhes, e o
 * leque já se explica: quem vê uma cartela de tinta sabe que ela abre. O
 * teclado continua inteiro, pela lista.
 */
export function LequeDeCores({
	cores,
	compacto = false,
}: {
	cores: CorFilamento[];
	compacto?: boolean;
}) {
	const [sel, setSel] = useState(() => indiceInicial(cores));
	// A posição do primeiro desenho, no HTML do servidor. Depois dele quem
	// escreve `--pos` é só o efeito e o arrasto — se ela mudasse a cada render,
	// o React a regravaria por cima do arrasto.
	const [posInicial] = useState(() => indiceInicial(cores));

	const leque = useRef<HTMLDivElement>(null);
	const arrasto = useRef<Arrasto | null>(null);
	const base = useId();

	const ultimo = cores.length - 1;
	const atual = cores[Math.min(sel, ultimo)];

	// Fora do arrasto, o leque vai para a escolhida — e a transição da folha
	// faz o giro. Durante o arrasto quem manda é o dedo.
	useEffect(() => {
		if (!arrasto.current?.moveu) leque.current?.style.setProperty("--pos", String(sel));
	}, [sel]);

	if (!atual) return null;

	function escreverPos(pos: number) {
		leque.current?.style.setProperty("--pos", String(pos));
	}

	function irPara(i: number) {
		const alvo = Math.max(0, Math.min(ultimo, i));
		setSel(alvo);
		escreverPos(alvo);
	}

	/* ------------------------------------------------------------ arrasto --- */

	function aoEncostar(e: PointerEvent<HTMLDivElement>) {
		if (e.button !== 0) return;
		const cartela = (e.target as Element).closest<HTMLElement>("[data-i]");
		arrasto.current = {
			id: e.pointerId,
			x0: e.clientX,
			pos0: sel,
			pos: sel,
			vel: 0,
			t: e.timeStamp,
			moveu: false,
			tocada: cartela ? Number(cartela.dataset.i) : null,
		};
	}

	function aoMover(e: PointerEvent<HTMLDivElement>) {
		const a = arrasto.current;
		if (!a || e.pointerId !== a.id) return;
		const dx = e.clientX - a.x0;

		if (!a.moveu) {
			if (Math.abs(dx) < LIMIAR_DE_TOQUE) return;
			a.moveu = true;
			leque.current?.setPointerCapture(e.pointerId);
			leque.current?.setAttribute("data-arrastando", "");
		}

		// Passou da ponta: anda um terço, como um elástico.
		let pos = a.pos0 - dx / PX_POR_CARTELA;
		if (pos < 0) pos /= 3;
		if (pos > ultimo) pos = ultimo + (pos - ultimo) / 3;

		const dt = Math.max(1, e.timeStamp - a.t);
		a.vel = 0.7 * ((pos - a.pos) / dt) + 0.3 * a.vel;
		a.pos = pos;
		a.t = e.timeStamp;
		escreverPos(pos);

		const meio = Math.max(0, Math.min(ultimo, Math.round(pos)));
		if (meio !== sel) setSel(meio);
	}

	function aoSoltar(e: PointerEvent<HTMLDivElement>, cancelou = false) {
		const a = arrasto.current;
		if (!a || e.pointerId !== a.id) return;
		arrasto.current = null;
		leque.current?.removeAttribute("data-arrastando");

		if (!a.moveu) {
			if (!cancelou && a.tocada !== null) irPara(a.tocada);
			return;
		}
		// O embalo: 160 ms de inércia na velocidade de saída do dedo, até seis
		// cartelas — um peteleco não pode atravessar o leque inteiro.
		const embalo = Math.max(-EMBALO_MAXIMO, Math.min(EMBALO_MAXIMO, a.vel * 160));
		irPara(Math.round(a.pos + embalo));
	}

	function aoTeclar(e: KeyboardEvent<HTMLDivElement>) {
		const passo: Record<string, number> = {
			ArrowRight: sel + 1,
			ArrowDown: sel + 1,
			ArrowLeft: sel - 1,
			ArrowUp: sel - 1,
			Home: 0,
			End: ultimo,
		};
		if (!(e.key in passo)) return;
		e.preventDefault();
		irPara(passo[e.key]);
	}

	/* ------------------------------------------------------------- tela --- */

	const idDe = (i: number) => `${base}-cor-${i}`;
	const etiquetas = etiquetasDaCor(atual);

	return (
		<div>
			{!compacto && <p className="lj-mini">Arrasta o leque ou toca numa cartela.</p>}

			<div className="lj-cores" data-compacto={compacto ? "" : undefined}>
				<div
					ref={leque}
					className="lj-leque"
					style={{ "--pos": posInicial } as CSSProperties}
					role="listbox"
					tabIndex={0}
					aria-label="Cores"
					aria-activedescendant={idDe(sel)}
					onPointerDown={aoEncostar}
					onPointerMove={aoMover}
					onPointerUp={e => aoSoltar(e)}
					onPointerCancel={e => aoSoltar(e, true)}
					onKeyDown={aoTeclar}
				>
					{cores.map((c, i) => (
						<div
							key={c.nome}
							id={idDe(i)}
							role="option"
							aria-selected={i === sel}
							aria-label={[c.nome, ...etiquetasDaCor(c)].join(", ")}
							data-i={i}
							className="lj-cartela"
							style={{ "--i": i } as CSSProperties}
						>
							<span
								className="lj-tinta"
								style={{ "--tinta": tintaCss(c) } as CSSProperties}
								data-translucida={c.translucida ? "" : undefined}
								data-brilho={temBrilho(c) ? "" : undefined}
							/>
						</div>
					))}
					<span className="lj-leque-rebite" aria-hidden="true" />
				</div>

				{compacto ? (
					// Só o nome: as etiquetas ("com brilho") empurravam a linha para
					// duas e abriam um vão até a seção de baixo. O leitor de tela
					// continua ouvindo as duas, pelo rótulo de cada cartela.
					<p className="lj-leque-nome">{atual.nome}</p>
				) : (
					<div className="lj-cartela-grande">
						{/*
						 * A chave troca com a cor, e o elemento nasce de novo: é o que
						 * reinicia a entrada, a tinta subindo camada por camada.
						 */}
						<span
							key={atual.nome}
							className="lj-tinta lj-tinta-grande"
							style={{ "--tinta": tintaCss(atual) } as CSSProperties}
							data-translucida={atual.translucida ? "" : undefined}
							data-brilho={temBrilho(atual) ? "" : undefined}
							aria-hidden="true"
						/>
						<div className="lj-cartela-corpo">
							<div className="flex items-start justify-between gap-3">
								<div className="min-w-0">
									<p className="lj-cartela-nome">{atual.nome}</p>
									{/* Altura fixa de uma linha, com ou sem etiqueta: a cartela
									    não pode pular enquanto o leque gira. */}
									<p className="lj-cores-etiquetas">
										{etiquetas.map(t => (
											<span key={t} className="lj-cores-etiqueta">
												{t}
											</span>
										))}
									</p>
								</div>
								<div className="flex flex-none gap-2">
									<button
										type="button"
										className="lj-cores-seta"
										data-lado="antes"
										onClick={() => irPara(sel - 1)}
										disabled={sel === 0}
										aria-label="Cor anterior"
									>
										<Seta />
									</button>
									<button
										type="button"
										className="lj-cores-seta"
										onClick={() => irPara(sel + 1)}
										disabled={sel === ultimo}
										aria-label="Próxima cor"
									>
										<Seta />
									</button>
								</div>
							</div>
						</div>
					</div>
				)}
			</div>
		</div>
	);
}
