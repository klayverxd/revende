"use client";

import {
	contagemPorOpcao,
	DISPONIBILIDADES,
	ROTULO_DISPONIBILIDADE,
	type Disponibilidade,
	type Filtro,
	type Nomes,
	type Produto,
} from "@/dados/loja";

/**
 * O painel de filtros — o mesmo nas duas telas: gaveta no celular, coluna no
 * desktop. Um só componente, para as duas nunca divergirem.
 *
 * Duas decisões que valem explicar:
 *
 * 1. CADA CHIP MOSTRA QUANTOS PRODUTOS TRARIA, considerando os outros filtros
 *    já marcados. Chip que levaria a zero fica desligado. É o contrário do
 *    comum, que deixa marcar e depois mostra "nada encontrado" — o cliente
 *    gasta um toque para descobrir que não havia nada.
 *
 * 2. Entre valores do mesmo campo vale OU; entre campos diferentes, E.
 *    "Chaveiros + Brinquedos" traz os dois; "Chaveiros + Natal" traz só
 *    chaveiro de Natal. A regra mora em `filtrar()`, não aqui.
 */

interface Props {
	base: Produto[];
	/** As categorias, ocasiões e temas — os chips, e os nomes da busca. */
	nomes: Nomes;
	filtro: Filtro;
	mudar: (f: Filtro) => void;
}

function alternar<T extends string>(lista: T[], valor: T): T[] {
	return lista.includes(valor) ? lista.filter(v => v !== valor) : [...lista, valor];
}

function Grupo({ titulo, children }: { titulo: string; children: React.ReactNode }) {
	return (
		<section className="border-t border-[var(--lj-linha)] py-4 first:border-t-0 first:pt-0">
			<h3 className="lj-olho mb-3">{titulo}</h3>
			<div className="flex flex-wrap gap-2">{children}</div>
		</section>
	);
}

export function PainelFiltros({ base, nomes, filtro, mudar }: Props) {
	const { categorias, ocasioes, temasProduto } = nomes;
	const contaCategoria = contagemPorOpcao(
		base,
		filtro,
		"categorias",
		categorias.map(c => c.id),
		nomes,
	);
	const contaOcasiao = contagemPorOpcao(
		base,
		filtro,
		"ocasioes",
		ocasioes.map(o => o.id),
		nomes,
	);
	const contaTema = contagemPorOpcao(
		base,
		filtro,
		"temas",
		temasProduto.map(t => t.id),
		nomes,
	);
	const contaEntrega = contagemPorOpcao(base, filtro, "disponibilidades", DISPONIBILIDADES, nomes);

	return (
		<div>
			<Grupo titulo="Quando chega">
				{DISPONIBILIDADES.map(d => {
					const marcado = filtro.disponibilidades.includes(d);
					const total = contaEntrega[d] ?? 0;
					return (
						<button
							key={d}
							type="button"
							className="lj-chip"
							aria-pressed={marcado}
							disabled={!marcado && total === 0}
							onClick={() =>
								mudar({
									...filtro,
									disponibilidades: alternar<Disponibilidade>(filtro.disponibilidades, d),
								})
							}
						>
							{ROTULO_DISPONIBILIDADE[d].curto}
							<span className="lj-chip-conta">{total}</span>
						</button>
					);
				})}
			</Grupo>

			<Grupo titulo="Categoria">
				{categorias.map(c => {
					const marcado = filtro.categorias.includes(c.id);
					const total = contaCategoria[c.id] ?? 0;
					return (
						<button
							key={c.id}
							type="button"
							className="lj-chip"
							aria-pressed={marcado}
							disabled={!marcado && total === 0}
							onClick={() => mudar({ ...filtro, categorias: alternar(filtro.categorias, c.id) })}
						>
							{c.nome}
							<span className="lj-chip-conta">{total}</span>
						</button>
					);
				})}
			</Grupo>

			<Grupo titulo="Ocasião">
				{ocasioes.map(o => {
					const marcado = filtro.ocasioes.includes(o.id);
					const total = contaOcasiao[o.id] ?? 0;
					return (
						<button
							key={o.id}
							type="button"
							className="lj-chip"
							aria-pressed={marcado}
							disabled={!marcado && total === 0}
							onClick={() => mudar({ ...filtro, ocasioes: alternar(filtro.ocasioes, o.id) })}
						>
							{o.nome}
							<span className="lj-chip-conta">{total}</span>
						</button>
					);
				})}
			</Grupo>

			<Grupo titulo="Tema">
				{temasProduto.map(t => {
					const marcado = filtro.temas.includes(t.id);
					const total = contaTema[t.id] ?? 0;
					return (
						<button
							key={t.id}
							type="button"
							className="lj-chip"
							aria-pressed={marcado}
							disabled={!marcado && total === 0}
							onClick={() => mudar({ ...filtro, temas: alternar(filtro.temas, t.id) })}
						>
							{t.nome}
							<span className="lj-chip-conta">{total}</span>
						</button>
					);
				})}
			</Grupo>

			<Grupo titulo="Mais">
				<button
					type="button"
					className="lj-chip"
					aria-pressed={filtro.personalizavel}
					onClick={() => mudar({ ...filtro, personalizavel: !filtro.personalizavel })}
				>
					Com o seu nome
				</button>
				<button
					type="button"
					className="lj-chip"
					aria-pressed={filtro.promocao}
					onClick={() => mudar({ ...filtro, promocao: !filtro.promocao })}
				>
					Em promoção
				</button>
			</Grupo>
		</div>
	);
}
