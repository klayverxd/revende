"use client";

import { useEffect, useRef, useState } from "react";
import { Combobox, Select } from "@/components/ui";
import { fmtBRL, parseNum } from "@/lib/format";
import type { CategoriaVitrine, ProdutoVitrine } from "@/lib/queries/vitrine";
import {
	DISPONIBILIDADES,
	ROTULO_DISPONIBILIDADE,
	type Disponibilidade,
} from "@/modules/vitrine/estrutura";

/**
 * As células que se editam na própria linha.
 *
 * Elas existem porque preencher vinte produtos abrindo e fechando um painel é
 * o tipo de trabalho que faz ninguém preencher nenhum. Os campos de texto
 * guardam o valor localmente e **gravam ao sair do campo**: gravar a cada
 * tecla mandaria uma requisição por letra, e o valor voltaria do servidor no
 * meio da digitação.
 *
 * Ficam em arquivo próprio e fora de qualquer render: componente definido
 * dentro de outro é recriado a cada render, e o campo perderia o foco a cada
 * tecla — o mesmo defeito que o `Modal` tinha.
 */

export function CelulaCategoria({
	produto,
	categorias,
	ocupado,
	aoMudar,
}: {
	readonly produto: ProdutoVitrine;
	readonly categorias: CategoriaVitrine[];
	readonly ocupado: boolean;
	readonly aoMudar: (categoriaId: string | null) => void;
}) {
	return (
		<Combobox
			aria-label={`Categoria de ${produto.nome}`}
			value={produto.categoria_id ?? ""}
			onChange={v => {
				if (ocupado) return;
				if ((v || null) !== produto.categoria_id) aoMudar(v || null);
			}}
			placeholder="Sem categoria"
			options={[
				{ value: "", label: "Sem categoria" },
				...categorias
					.filter(c => c.ativo)
					.map(c => ({ value: c.categoria_id, label: c.nome })),
			]}
			className="w-44"
		/>
	);
}

export function CelulaEntrega({
	produto,
	ocupado,
	aoMudar,
}: {
	readonly produto: ProdutoVitrine;
	readonly ocupado: boolean;
	readonly aoMudar: (d: Disponibilidade) => void;
}) {
	return (
		<Select
			aria-label={`Quando chega o ${produto.nome}`}
			value={produto.disponibilidade}
			disabled={ocupado}
			onChange={e => {
				const v = e.target.value as Disponibilidade;
				if (v !== produto.disponibilidade) aoMudar(v);
			}}
			options={DISPONIBILIDADES.map(d => ({
				value: d,
				label: ROTULO_DISPONIBILIDADE[d],
			}))}
			className="w-36"
		/>
	);
}

/**
 * Preço cheio e promoção, lado a lado.
 *
 * Os dois gravam juntos porque a regra que os liga (promoção menor que o
 * preço) só existe com os dois na mão — validar um de cada vez deixaria
 * passar uma promoção maior que o preço enquanto o outro campo não fosse
 * tocado.
 */
export function CelulaPreco({
	produto,
	ocupado,
	aoSalvar,
}: {
	readonly produto: ProdutoVitrine;
	readonly ocupado: boolean;
	readonly aoSalvar: (preco: number | null, promo: number | null) => void;
}) {
	const [cheio, setCheio] = useState(texto(produto.preco));
	const [promo, setPromo] = useState(texto(produto.precoPromo));

	// Quando a listagem recarrega depois de gravar, o campo acompanha. Sem a
	// comparação, cada recarregamento apagaria o que estivesse sendo digitado
	// noutra linha.
	const salvos = useRef({ cheio: produto.preco, promo: produto.precoPromo });
	useEffect(() => {
		if (salvos.current.cheio !== produto.preco) {
			salvos.current.cheio = produto.preco;
			setCheio(texto(produto.preco));
		}
		if (salvos.current.promo !== produto.precoPromo) {
			salvos.current.promo = produto.precoPromo;
			setPromo(texto(produto.precoPromo));
		}
	}, [produto.preco, produto.precoPromo]);

	function gravar() {
		const a = valor(cheio);
		const b = valor(promo);
		if (a === produto.preco && b === produto.precoPromo) return;
		aoSalvar(a, b);
	}

	return (
		<span className="flex items-center justify-end gap-1.5">
			<input
				type="text"
				inputMode="decimal"
				aria-label={`Preço de ${produto.nome}`}
				value={cheio}
				disabled={ocupado}
				onChange={e => setCheio(e.target.value)}
				onBlur={gravar}
				onKeyDown={e => {
					if (e.key === "Enter") e.currentTarget.blur();
				}}
				placeholder="—"
				className="w-20 rounded-nested border border-transparent bg-canvas px-2 py-1 text-right text-sm text-ink tabular-nums outline-none transition-colors focus:border-hairline focus:bg-paper focus:ring-2 focus:ring-primary-ring"
			/>
			<input
				type="text"
				inputMode="decimal"
				aria-label={`Preço promocional de ${produto.nome}`}
				value={promo}
				disabled={ocupado}
				onChange={e => setPromo(e.target.value)}
				onBlur={gravar}
				onKeyDown={e => {
					if (e.key === "Enter") e.currentTarget.blur();
				}}
				placeholder="promo"
				title="Preço promocional. Deixe vazio para tirar a promoção."
				className={`w-20 rounded-nested border border-transparent px-2 py-1 text-right text-sm tabular-nums outline-none transition-colors focus:border-hairline focus:bg-paper focus:ring-2 focus:ring-primary-ring ${
					promo ? "bg-danger/10 font-semibold text-danger" : "bg-canvas text-ink"
				}`}
			/>
		</span>
	);
}

/** O que o cliente vê no site, já com a promoção aplicada. */
export function precoDoSite(p: ProdutoVitrine): string {
	const valorFinal = p.precoPromo ?? p.preco;
	return valorFinal === null ? "—" : fmtBRL(valorFinal);
}

/**
 * Duas casas sempre. `String(19.9 * 3)` devolve "59.699999999999996", e um
 * campo de preço mostrando isso faz qualquer um desconfiar do sistema inteiro.
 */
function texto(v: number | null): string {
	return v === null ? "" : v.toFixed(2).replace(".", ",");
}

/**
 * Campo vazio é "sem preço", não zero — e `parseNum("")` devolve 0. Gravar
 * zero poria "R$ 0,00" no site, que é pior do que o produto não aparecer.
 */
function valor(s: string): number | null {
	const limpo = s.trim();
	if (limpo === "") return null;
	const n = parseNum(limpo);
	return Number.isFinite(n) ? n : null;
}
