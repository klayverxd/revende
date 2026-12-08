// Sobe o Supabase local no Docker e aplica as migrations que ainda faltam.
//
//   npm run local:subir
//
// Pode rodar quantas vezes quiser: o que já está aplicado fica registrado em
// `_local.migracao` (só existe no banco local) e não roda de novo. Escreveu
// uma migration nova? Rode outra vez e só ela entra.
//
// As migrations entram em ordem de NOME DE ARQUIVO, uma transação cada, como
// `scripts/gerar-tipos.mjs` faz. Quando uma falha, nada dela fica no banco e o
// script para ali — a mensagem é a do Postgres.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { PORTA_SISTEMA, RAIZ, psql, rodar, sair, supabase } from "./comum.mjs";

const MIGRATIONS = path.join(RAIZ, "supabase", "migrations");

if (!rodar("docker", ["info", "--format", "{{.ServerVersion}}"]).ok) {
	sair("O Docker não está rodando. Abra o Docker Desktop, espere ele ficar pronto e rode de novo.");
}

console.log("Subindo o Supabase local (da primeira vez ele baixa as imagens, alguns GB)…\n");
if (!supabase(["start"], { mostrar: true }).ok) {
	sair("O Supabase local não subiu. A mensagem do CLI está logo acima.");
}

const controle = psql(["-q"], `
	CREATE SCHEMA IF NOT EXISTS _local;
	CREATE TABLE IF NOT EXISTS _local.migracao (
		nome        text PRIMARY KEY,
		aplicada_em timestamptz NOT NULL DEFAULT now()
	);
`);
if (!controle.ok) sair(`Não deu para preparar o controle de migrations:\n${controle.erro}`);

const jaAplicadas = new Set(
	psql(["-At", "-c", "SELECT nome FROM _local.migracao"]).saida.split(/\r?\n/).filter(Boolean),
);

const pendentes = readdirSync(MIGRATIONS)
	.filter(f => f.endsWith(".sql"))
	.sort()
	.filter(f => !jaAplicadas.has(f));

if (pendentes.length === 0) {
	console.log("\nMigrations: nada novo, o banco local já está em dia.");
} else {
	console.log(`\nAplicando ${pendentes.length} migration(s)…`);
	for (const arquivo of pendentes) {
		const sql = readFileSync(path.join(MIGRATIONS, arquivo), "utf8");
		const r = psql(
			["-q", "--single-transaction"],
			`${sql}\n;\nINSERT INTO _local.migracao (nome) VALUES ('${arquivo.replaceAll("'", "''")}');\n`,
		);
		if (!r.ok) sair(`A migration ${arquivo} falhou e nada dela ficou no banco:\n\n${r.erro.trim()}`);
		// O Postgres manda WARNING da 019 e da 022 quando acham dado sujo; no banco vazio não deve haver.
		const avisos = r.erro.split(/\r?\n/).filter(l => /WARNING|AVISO/.test(l));
		console.log(`  ✓ ${arquivo}${avisos.length ? `\n    ${avisos.join("\n    ")}` : ""}`);
	}
	// O PostgREST guarda o esquema em cache; sem isto a API não vê as tabelas novas.
	psql(["-q", "-c", "NOTIFY pgrst, 'reload schema'"]);
}

console.log(`
Pronto.
  Banco e login locais:  http://127.0.0.1:54321
  Painel (Studio):       http://127.0.0.1:54323
  E-mails falsos:        http://127.0.0.1:54324

Agora: npm run dev:local   → o sistema em http://localhost:${PORTA_SISTEMA}, ligado neste banco.
Para desligar: npm run local:parar   (os dados ficam guardados para a próxima vez)
`);
