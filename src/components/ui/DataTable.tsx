"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";

export interface ColunaTabela<T> {
	/** Identificador da coluna; também é a `key` do React. */
	id: string;
	cabecalho: ReactNode;
	/** O que mostrar na célula. */
	celula: (linha: T) => ReactNode;
	/** Números e dinheiro à direita, com `tabular-nums`. */
	alinhamento?: "esquerda" | "direita";
	/**
	 * Valor usado para ordenar. Sem ele, a coluna não ordena — é o caso de
	 * colunas de ação ou de conteúdo misto.
	 */
	ordenarPor?: (linha: T) => string | number | null | undefined;
	/** Esconde a coluna abaixo de 640px, para a tabela caber no celular. */
	soDesktop?: boolean;
	larguraClasse?: string;
}

interface DataTableProps<T> {
	readonly colunas: readonly ColunaTabela<T>[];
	readonly linhas: readonly T[];
	readonly chave: (linha: T) => string;
	/** Texto ou componente mostrado quando não há linhas. */
	readonly vazio?: ReactNode;
	/** Rodapé de totais. Recebe as linhas já ordenadas. */
	readonly rodape?: (linhas: readonly T[]) => ReactNode;
	readonly aoClicarLinha?: (linha: T) => void;
	readonly linhaSelecionada?: (linha: T) => boolean;
	/** Descrição da tabela para o leitor de tela. */
	readonly titulo: string;
	readonly className?: string;
}

type Direcao = "asc" | "desc";

function comparar(a: unknown, b: unknown): number {
	if (a == null && b == null) return 0;
	// Vazio sempre por último, nas duas direções
	if (a == null) return 1;
	if (b == null) return -1;
	if (typeof a === "number" && typeof b === "number") return a - b;
	return String(a).localeCompare(String(b), "pt-BR", { numeric: true });
}

/**
 * Tabela do sistema: cabeçalho discreto, linhas separadas por fio, hover e
 * seleção, ordenação por coluna e rodapé de totais.
 *
 * Existe porque havia 28 `<table>` montadas à mão, cada uma com a sua versão
 * de zebra, ordenação e total — e nenhuma com cabeçalho associado às células
 * para o leitor de tela.
 */
export default function DataTable<T>({
	colunas,
	linhas,
	chave,
	vazio = "Nada para mostrar ainda.",
	rodape,
	aoClicarLinha,
	linhaSelecionada,
	titulo,
	className = "",
}: DataTableProps<T>) {
	const [ordem, setOrdem] = useState<{ id: string; direcao: Direcao } | null>(null);

	const ordenadas = useMemo(() => {
		if (!ordem) return linhas;
		const coluna = colunas.find(c => c.id === ordem.id);
		if (!coluna?.ordenarPor) return linhas;
		const fator = ordem.direcao === "asc" ? 1 : -1;
		return [...linhas].sort(
			(a, b) => fator * comparar(coluna.ordenarPor!(a), coluna.ordenarPor!(b))
		);
	}, [linhas, colunas, ordem]);

	function alternar(id: string) {
		setOrdem(atual => {
			if (atual?.id !== id) return { id, direcao: "asc" };
			if (atual.direcao === "asc") return { id, direcao: "desc" };
			return null;
		});
	}

	if (linhas.length === 0) {
		return (
			<div className={`rounded-nested bg-canvas px-4 py-8 text-center text-sm text-ink/75 ${className}`}>
				{vazio}
			</div>
		);
	}

	return (
		<div className={`-mx-4 overflow-x-auto overscroll-x-contain sm:-mx-5 ${className}`}>
			<table className="w-full text-sm">
				<caption className="sr-only">{titulo}</caption>
				<thead>
					<tr className="border-b border-hairline text-xs text-mid-gray">
						{colunas.map((coluna, i) => {
							const ativa = ordem?.id === coluna.id;
							const primeira = i === 0;
							const ultima = i === colunas.length - 1;
							const padding = [
								primeira ? "pl-4 sm:pl-5" : "pl-2",
								ultima ? "pr-4 sm:pr-5" : "pr-2",
							].join(" ");
							const alinha = coluna.alinhamento === "direita" ? "text-right" : "text-left";

							return (
								<th
									key={coluna.id}
									scope="col"
									aria-sort={ativa ? (ordem.direcao === "asc" ? "ascending" : "descending") : undefined}
									className={`py-2 font-medium ${padding} ${alinha} ${coluna.larguraClasse ?? ""} ${
										coluna.soDesktop ? "hidden sm:table-cell" : ""
									}`}
								>
									{coluna.ordenarPor ? (
										<button
											type="button"
											onClick={() => alternar(coluna.id)}
											className={`inline-flex cursor-pointer items-center gap-1 rounded-sm outline-none transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
												ativa ? "text-ink" : ""
											} ${coluna.alinhamento === "direita" ? "flex-row-reverse" : ""}`}
										>
											{coluna.cabecalho}
											{(() => {
												if (!ativa) return <ChevronsUpDown aria-hidden className="size-3 opacity-50" />;
												return ordem.direcao === "asc" ? (
													<ArrowUp aria-hidden className="size-3" />
												) : (
													<ArrowDown aria-hidden className="size-3" />
												);
											})()}
										</button>
									) : (
										coluna.cabecalho
									)}
								</th>
							);
						})}
					</tr>
				</thead>

				<tbody>
					{ordenadas.map(linha => {
						const selecionada = linhaSelecionada?.(linha);
						let fundo = "";
						if (selecionada) fundo = "bg-primary-soft";
						else if (aoClicarLinha) fundo = "hover:bg-surface-alt";

						return (
							<tr
								key={chave(linha)}
								onClick={aoClicarLinha ? () => aoClicarLinha(linha) : undefined}
								className={`border-b border-hairline last:border-0 ${fundo} ${
									aoClicarLinha ? "cursor-pointer" : ""
								}`}
							>
								{colunas.map((coluna, i) => {
									const primeira = i === 0;
									const ultima = i === colunas.length - 1;
									const padding = [
										primeira ? "pl-4 sm:pl-5" : "pl-2",
										ultima ? "pr-4 sm:pr-5" : "pr-2",
									].join(" ");
									const direita = coluna.alinhamento === "direita";

									return (
										<td
											key={coluna.id}
											className={`py-2.5 align-top ${padding} ${
												direita ? "text-right tabular-nums" : "text-left"
											} ${coluna.soDesktop ? "hidden sm:table-cell" : ""}`}
										>
											{coluna.celula(linha)}
										</td>
									);
								})}
							</tr>
						);
					})}
				</tbody>

				{rodape && (
					<tfoot>
						<tr className="border-t border-hairline font-medium text-ink">{rodape(ordenadas)}</tr>
					</tfoot>
				)}
			</table>
		</div>
	);
}
