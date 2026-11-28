"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { ERROR, FIELD, HINT, LABEL, describedBy } from "./field-classes";

export interface ComboboxOption {
	value: string;
	label: string;
	/** Texto auxiliar à direita, também usado na busca — o código do produto. */
	sublabel?: string;
}

interface ComboboxProps {
	/** Rótulo visível. Sem ele, passe `aria-label` para o leitor de tela. */
	label?: string;
	"aria-label"?: string;
	required?: boolean;
	hint?: string;
	error?: string;
	placeholder?: string;
	searchPlaceholder?: string;
	emptyText?: string;
	options: ComboboxOption[];
	value: string;
	onChange: (value: string) => void;
	/** Abre a lista para cima — para uso no rodapé de uma tela ou tabela. */
	dropUp?: boolean;
	className?: string;
}

function normalizar(s: string) {
	return s.normalize("NFD").replaceAll(/[̀-ͯ]/g, "").toLowerCase();
}

/**
 * Seleção com busca, para listas longas (produtos). Segue o padrão ARIA de
 * combobox: o campo de busca controla a lista e anuncia a opção destacada.
 */
export default function Combobox({
	label,
	"aria-label": ariaLabel,
	required,
	hint,
	error,
	placeholder = "Selecione",
	searchPlaceholder = "Buscar",
	emptyText = "Nada encontrado com essa busca.",
	options,
	value,
	onChange,
	dropUp = false,
	className = "",
}: Readonly<ComboboxProps>) {
	const baseId = useId();
	const listId = `${baseId}-lista`;
	const hintId = hint && !error ? `${baseId}-dica` : undefined;
	const errorId = error ? `${baseId}-erro` : undefined;

	const [aberto, setAberto] = useState(false);
	const [busca, setBusca] = useState("");
	const [destaque, setDestaque] = useState(0);
	const raizRef = useRef<HTMLDivElement>(null);
	const gatilhoRef = useRef<HTMLButtonElement>(null);
	const buscaRef = useRef<HTMLInputElement>(null);
	const listaRef = useRef<HTMLUListElement>(null);

	const selecionada = options.find(o => o.value === value);

	const filtradas = useMemo(() => {
		const q = normalizar(busca.trim());
		if (!q) return options;
		return options.filter(o => normalizar(`${o.label} ${o.sublabel ?? ""}`).includes(q));
	}, [options, busca]);

	useEffect(() => {
		if (aberto) buscaRef.current?.focus();
	}, [aberto]);

	// Fecha ao clicar fora
	useEffect(() => {
		if (!aberto) return;
		function fora(e: MouseEvent) {
			if (!raizRef.current?.contains(e.target as Node)) setAberto(false);
		}
		document.addEventListener("mousedown", fora);
		return () => document.removeEventListener("mousedown", fora);
	}, [aberto]);

	// Mantém a opção destacada visível ao navegar pelas setas
	useEffect(() => {
		const item = listaRef.current?.children[destaque] as HTMLElement | undefined;
		item?.scrollIntoView({ block: "nearest" });
	}, [destaque]);

	function abrir() {
		setBusca("");
		const atual = options.findIndex(o => o.value === value);
		setDestaque(Math.max(0, atual));
		setAberto(true);
	}

	function fechar() {
		setAberto(false);
		gatilhoRef.current?.focus();
	}

	function escolher(v: string) {
		onChange(v);
		fechar();
	}

	function teclaNoGatilho(e: KeyboardEvent) {
		if (e.key === "ArrowDown" || e.key === "ArrowUp") {
			e.preventDefault();
			abrir();
		}
	}

	function teclaNaBusca(e: KeyboardEvent) {
		if (e.key === "Escape") {
			e.preventDefault();
			fechar();
		} else if (e.key === "ArrowDown") {
			e.preventDefault();
			setDestaque(d => Math.min(d + 1, filtradas.length - 1));
		} else if (e.key === "ArrowUp") {
			e.preventDefault();
			setDestaque(d => Math.max(d - 1, 0));
		} else if (e.key === "Enter") {
			e.preventDefault();
			const opt = filtradas[destaque];
			if (opt) escolher(opt.value);
		} else if (e.key === "Tab") {
			setAberto(false);
		}
	}

	const idOpcao = (i: number) => `${baseId}-opcao-${i}`;

	return (
		<div ref={raizRef} className={`flex flex-col gap-1.5 ${className}`}>
			{label && (
				<span id={`${baseId}-rotulo`} className={LABEL}>
					{label}
					{required && (
						<span className="ml-1 text-danger" aria-hidden>
							*
						</span>
					)}
				</span>
			)}
			<div className="relative">
				<button
					ref={gatilhoRef}
					type="button"
					aria-haspopup="listbox"
					aria-expanded={aberto}
					aria-label={label ? undefined : ariaLabel}
					aria-labelledby={label ? `${baseId}-rotulo ${baseId}-valor` : undefined}
					aria-describedby={describedBy(hintId, errorId)}
					onClick={() => (aberto ? setAberto(false) : abrir())}
					onKeyDown={teclaNoGatilho}
					className={`${FIELD} flex cursor-pointer items-center justify-between gap-2 pl-3 pr-3 text-left ${aberto ? "border-hairline bg-paper ring-[3px] ring-primary-ring" : ""}`}
				>
					<span id={`${baseId}-valor`} className="flex min-w-0 items-baseline gap-2">
						{selecionada ? (
							<>
								<span className="truncate">{selecionada.label}</span>
								{selecionada.sublabel && (
									<span className="shrink-0 text-xs text-ink/60">{selecionada.sublabel}</span>
								)}
							</>
						) : (
							<span className="truncate text-ink/60">{placeholder}</span>
						)}
					</span>
					<ChevronDown
						aria-hidden
						className={`size-4 shrink-0 text-ink/60 transition-transform duration-150 ${aberto ? "rotate-180" : ""}`}
					/>
				</button>

				{aberto && (
					<div
						className={`absolute inset-x-0 z-50 overflow-hidden rounded-control border border-hairline bg-paper shadow-[0_0_0_1px_rgb(23_23_23/0.05),0_12px_32px_-8px_rgb(0_0_0/0.18)] ${
							dropUp ? "bottom-full mb-1.5" : "top-full mt-1.5"
						}`}
					>
						<div className="relative border-b border-hairline p-1.5">
							<Search
								aria-hidden
								className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-mid-gray"
							/>
							<input
								ref={buscaRef}
								type="text"
								role="combobox"
								aria-label={`Buscar em ${label}`}
								aria-expanded
								aria-controls={listId}
								aria-autocomplete="list"
								aria-activedescendant={filtradas.length > 0 ? idOpcao(destaque) : undefined}
								value={busca}
								onChange={e => {
									setBusca(e.target.value);
									setDestaque(0);
								}}
								onKeyDown={teclaNaBusca}
								placeholder={searchPlaceholder}
								className="h-9 w-full bg-transparent pl-8 pr-2 text-base text-ink outline-none placeholder:text-mid-gray sm:text-sm"
							/>
						</div>
						<ul
							ref={listaRef}
							id={listId}
							role="listbox"
							aria-label={label}
							className="max-h-60 overflow-y-auto p-1.5"
						>
							{filtradas.length === 0 ? (
								<li className="px-3 py-2 text-sm text-mid-gray">{emptyText}</li>
							) : (
								filtradas.map((opt, i) => {
									const marcada = opt.value === value;
									return (
										<li
											key={opt.value}
											id={idOpcao(i)}
											role="option"
											aria-selected={marcada}
											onMouseDown={e => {
												e.preventDefault();
												escolher(opt.value);
											}}
											onMouseEnter={() => setDestaque(i)}
											className={[
												"flex cursor-pointer items-center gap-2 rounded-nested px-3 py-2 text-sm select-none",
												i === destaque ? "bg-canvas" : "",
												marcada ? "font-medium text-primary" : "text-ink",
											].join(" ")}
										>
											<span className="min-w-0 flex-1 truncate">{opt.label}</span>
											{opt.sublabel && (
												<span className="shrink-0 text-xs text-ink/60 tabular-nums">{opt.sublabel}</span>
											)}
											<Check
												aria-hidden
												className={`size-4 shrink-0 ${marcada ? "text-primary" : "invisible"}`}
											/>
										</li>
									);
								})
							)}
						</ul>
					</div>
				)}
			</div>
			{errorId && (
				<p id={errorId} className={ERROR}>
					{error}
				</p>
			)}
			{hintId && (
				<p id={hintId} className={HINT}>
					{hint}
				</p>
			)}
		</div>
	);
}
