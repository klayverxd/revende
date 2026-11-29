"use client";

import { temas, type TemaId } from "@/dados/catalogo";

/**
 * O seletor da pele sazonal.
 *
 * Detalhe que prova a regra da direção: a bolinha de cada opção mostra a cor
 * da época (lida do próprio `data-tema`, sem repetir hexadecimal em código),
 * mas o estado de SELEÇÃO é sempre azul. A data muda a decoração; a cor de
 * ação é da marca e não muda.
 */

/** No cabeçalho não cabe "Dia dos Professores" ao lado da marca em 360px. O
 *  nome inteiro continua nos chips do herói. */
const CURTO: Record<TemaId, string> = {
	neutro: "Neutro",
	natal: "Natal",
	professores: "Professores",
	religioso: "Religioso",
};

function Bolinha({ tema, className = "" }: { tema: TemaId; className?: string }) {
	return (
		<span
			data-tema={tema}
			aria-hidden="true"
			className={`inline-block size-3.5 shrink-0 rounded-full ${className}`}
			style={{ backgroundColor: "var(--tema-destaque)" }}
		/>
	);
}

/** Linha de chips rolável — a versão do herói, onde o dono vai mexer. */
export function SeletorTemaChips({
	valor,
	aoMudar,
}: {
	valor: TemaId;
	aoMudar: (tema: TemaId) => void;
}) {
	return (
		<fieldset className="min-w-0">
			<legend className="rp-etiqueta mb-2 px-4" style={{ color: "var(--rp-laranja-tinta)" }}>
				A mesma loja, vestida para
			</legend>
			<div className="trilho rp-trilho pb-1">
				{temas.map(t => {
					const marcado = t.id === valor;
					return (
						<label
							key={t.id}
							className="rp-botao rp-reage cursor-pointer"
							style={
								marcado
									? { background: "var(--rp-acao)", color: "#fff" }
									: {
											background: "var(--rp-papel)",
											color: "var(--rp-tinta)",
											border: "2px solid var(--rp-contorno-forte)",
										}
							}
						>
							<input
								type="radio"
								name="rp-tema"
								value={t.id}
								checked={marcado}
								onChange={() => aoMudar(t.id)}
								className="sr-only"
							/>
							<Bolinha
								tema={t.id}
								className={marcado ? "ring-2 ring-white/80" : ""}
							/>
							{t.nome}
						</label>
					);
				})}
			</div>
		</fieldset>
	);
}

/**
 * A versão do cabeçalho. É um `select` de verdade: no celular abre a roda
 * nativa, tem 48px de alvo e funciona no teclado sem JavaScript de apoio.
 */
export function SeletorTemaCompacto({
	valor,
	aoMudar,
}: {
	valor: TemaId;
	aoMudar: (tema: TemaId) => void;
}) {
	return (
		<div className="relative shrink-0">
			<Bolinha
				tema={valor}
				className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
			/>
			<select
				value={valor}
				onChange={e => aoMudar(e.target.value as TemaId)}
				aria-label="Tema sazonal da loja"
				className="rp-pilula h-12 cursor-pointer appearance-none py-0 pl-8 pr-7 text-[0.8125rem] font-semibold"
				style={{
					background: "var(--rp-papel)",
					color: "var(--rp-tinta)",
					border: "2px solid var(--rp-contorno-forte)",
					fontFamily: "var(--fonte-display), sans-serif",
				}}
			>
				{temas.map(t => (
					<option key={t.id} value={t.id}>
						{CURTO[t.id]}
					</option>
				))}
			</select>
			<span
				aria-hidden="true"
				className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[0.625rem]"
			>
				▼
			</span>
		</div>
	);
}
