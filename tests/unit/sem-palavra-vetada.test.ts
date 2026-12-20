/**
 * A palavra que o usuário tirou do projeto (2026-12-20).
 *
 * São duas pessoas imprimindo em casa, e a palavra dava ao lugar um nome de
 * estabelecimento que não é como eles falam. Saiu de tudo: textos do site e
 * do sistema, amostras, comentários e documentação. Este teste quebra se ela
 * voltar por qualquer porta.
 *
 * Ela é montada em pedaços para este arquivo não ser, ele mesmo, a exceção.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const VETADA = new RegExp(["of", "ic", "ina"].join(""), "i");

const RAIZ = process.cwd();
const PASTAS = ["src", "apps/vitrine/src", "packages", "supabase", "docs", ".claude/skills", "tests", "public", "scripts"];
const ARQUIVOS_SOLTOS = ["README.md", "CLAUDE.md", "PRODUCT.md"];
const PULAR = new Set(["node_modules", ".next", "dist", "temp-produtos"]);
const TEXTO = /\.(tsx?|mjs|cjs|js|json|css|sql|md|txt|html|svg)$/i;

function arquivos(dir: string): string[] {
	let entradas: string[];
	try {
		entradas = readdirSync(dir);
	} catch {
		return [];
	}
	return entradas.flatMap(nome => {
		if (PULAR.has(nome)) return [];
		const caminho = path.join(dir, nome);
		const info = statSync(caminho);
		if (info.isDirectory()) return arquivos(caminho);
		return TEXTO.test(nome) ? [caminho] : [];
	});
}

test("nenhum arquivo do projeto usa a palavra vetada", () => {
	const todos = [
		...PASTAS.flatMap(p => arquivos(path.join(RAIZ, p))),
		...ARQUIVOS_SOLTOS.map(a => path.join(RAIZ, a)).filter(a => {
			try {
				return statSync(a).isFile();
			} catch {
				return false;
			}
		}),
	];
	assert.ok(todos.length > 100, `leu só ${todos.length} arquivos — a busca está olhando no lugar errado`);

	const achados = todos.flatMap(arquivo =>
		readFileSync(arquivo, "utf8")
			.split("\n")
			.map((linha, i) => (VETADA.test(linha) ? `${path.relative(RAIZ, arquivo)}:${i + 1}` : null))
			.filter((x): x is string => x !== null),
	);
	assert.deepEqual(achados, []);
});
