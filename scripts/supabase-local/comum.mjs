// O que os scripts do Supabase local têm em comum. Ver docs/ambiente-local.md.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const AQUI = path.dirname(fileURLToPath(import.meta.url));
export const RAIZ = path.resolve(AQUI, "../..");

/** Versão fixa: o CLI muda o formato do `status` entre versões. */
export const CLI = "supabase@3.5.0";

/** O container do Postgres, pelo `project_id` de ./supabase/config.toml. */
export const CONTAINER_DB = "supabase_db_imprimimos-local";

/** A porta do sistema apontado para o banco local. */
export const PORTA_SISTEMA = 3002;

const NO_WINDOWS = process.platform === "win32";

/** No Windows `npx` é um .cmd e só roda por shell — aí o argumento com espaço precisa de aspas. */
function argumento(a) {
	return NO_WINDOWS && /\s/.test(a) ? `"${a}"` : a;
}

/**
 * Roda um comando e devolve `{ ok, saida, erro }`.
 * `mostrar: true` deixa a saída ir direto para o terminal (o `start` demora e conta o que está fazendo).
 */
export function rodar(comando, args, { mostrar = false, entrada } = {}) {
	// Com shell, o Node quer a linha pronta: argumentos soltos + shell é depreciado (DEP0190).
	const porShell = NO_WINDOWS && comando === "npx";
	const r = spawnSync(porShell ? [comando, ...args.map(argumento)].join(" ") : comando, porShell ? [] : args, {
		cwd: RAIZ,
		shell: porShell,
		input: entrada,
		encoding: "utf8",
		stdio: mostrar ? "inherit" : ["pipe", "pipe", "pipe"],
		maxBuffer: 64 * 1024 * 1024,
	});
	return { ok: r.status === 0, saida: r.stdout ?? "", erro: (r.stderr ?? "") + (r.error?.message ?? "") };
}

export function supabase(args, opcoes) {
	return rodar("npx", ["-y", CLI, ...args, "--workdir", AQUI], opcoes);
}

/** psql dentro do container do banco, como `postgres` — o mesmo papel do SQL Editor. */
export function psql(args, entrada) {
	return rodar(
		"docker",
		["exec", "-i", CONTAINER_DB, "psql", "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=1", ...args],
		{ entrada },
	);
}

export function sair(mensagem) {
	console.error(`\n${mensagem}\n`);
	process.exit(1);
}
