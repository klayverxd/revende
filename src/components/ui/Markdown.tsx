"use client";

import { useMemo } from "react";
import ReactMarkdown, { type Options } from "react-markdown";
import remarkGfm from "remark-gfm";
import { dividirMencoes, type Pessoa } from "@/modules/aviso/mencao";

/**
 * Renderiza Markdown na descrição e nos comentários do card.
 *
 * Segurança: o `react-markdown` **não** interpreta HTML bruto por padrão — um
 * `<script>` no texto sai como texto literal. O plugin `rehype-raw`, que
 * habilitaria HTML, é deliberadamente mantido fora; se algum dia entrar,
 * precisa vir com sanitização.
 *
 * `remark-gfm` habilita tabela, riscado, autolink e lista de tarefas
 * (`- [x] feito`), que é o dialeto que as pessoas já escrevem.
 *
 * O estilo vem da classe `.markdown` em globals.css, porque o reset do
 * Tailwind zera headings e listas — sem isso o texto sai todo achatado.
 *
 * Com `pessoas`, o @nome de alguém da equipe sai destacado. Só nos nós de
 * texto: dentro de código e de link fica como foi escrito.
 */
export default function Markdown({
	children,
	className = "",
	pessoas,
}: {
	readonly children: string;
	readonly className?: string;
	readonly pessoas?: readonly Pessoa[];
}) {
	const plugins = useMemo<NonNullable<Options["remarkPlugins"]>>(
		() => (pessoas && pessoas.length > 0 ? [remarkGfm, mencoes(pessoas)] : [remarkGfm]),
		[pessoas]
	);

	return (
		<div className={`markdown ${className}`}>
			<ReactMarkdown
				remarkPlugins={plugins}
				components={{
					// Link externo abre em nova aba e sem vazar o referrer.
					a: ({ href, children: filhos }) => (
						<a href={href} target="_blank" rel="noopener noreferrer nofollow">
							{filhos}
						</a>
					),
					// Checkbox do GFM é só leitura: marcar de verdade é papel da
					// checklist do card, que persiste.
					input: props => <input {...props} disabled readOnly />,
				}}
			>
				{children}
			</ReactMarkdown>
		</div>
	);
}

/** O pedaço da árvore do Markdown (mdast) que este plugin toca. */
interface No {
	type: string;
	value?: string;
	children?: No[];
	data?: { hName?: string; hProperties?: Record<string, unknown> };
}

/** Onde o @ é escrito, não interpretado: código e link ficam como estão. */
const SEM_MENCAO = new Set(["inlineCode", "code", "link", "linkReference", "html"]);

/**
 * Plugin do remark: troca o @nome de quem é da equipe por um `<span
 * class="mencao">`. O nó inventado vira HTML pelo `data.hName`, que é o
 * caminho que o remark oferece para isso — sem HTML cru no texto.
 */
function mencoes(pessoas: readonly Pessoa[]) {
	const percorrer = (no: No) => {
		if (!no.children) return;
		const filhos: No[] = [];
		for (const filho of no.children) {
			if (filho.type === "text" && filho.value) {
				for (const t of dividirMencoes(filho.value, pessoas)) {
					filhos.push(
						t.tipo === "texto"
							? { type: "text", value: t.valor }
							: {
									type: "mencao",
									data: { hName: "span", hProperties: { className: ["mencao"] } },
									children: [{ type: "text", value: t.valor }],
								}
					);
				}
				continue;
			}
			if (!SEM_MENCAO.has(filho.type)) percorrer(filho);
			filhos.push(filho);
		}
		no.children = filhos;
	};
	return () => (arvore: unknown) => {
		percorrer(arvore as No);
	};
}
