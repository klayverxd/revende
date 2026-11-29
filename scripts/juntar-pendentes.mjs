#!/usr/bin/env node
/**
 * Junta as migrations pendentes e a importação num arquivo só, para colar de
 * uma vez no SQL Editor do Supabase.
 *
 *   node scripts/juntar-pendentes.mjs > supabase/consultas/aplicar_pendentes.sql
 *
 * NÃO substitui as migrations: elas continuam sendo a fonte da verdade, uma
 * por arquivo, e são elas que o CI aplica num Postgres limpo. Isto aqui é
 * conveniência — quatro colagens viram uma, e a ordem deixa de depender de
 * alguém lembrar dela.
 *
 * Todas são idempotentes (`IF NOT EXISTS`, `ON CONFLICT`, e a importação para
 * sozinha se já houver rolo), então rodar duas vezes não faz estrago.
 *
 * Quando aplicar mais uma migration à mão, tire-a de `PENDENTES` e rode de
 * novo — o arquivo é derivado, não escrito.
 */

import { readFileSync } from "node:fs";

const PENDENTES = [
	"supabase/migrations/025_vitrine.sql",
	"supabase/migrations/026_filamentos.sql",
	"supabase/migrations/027_identidade.sql",
	"supabase/migrations/028_calculadora.sql",
	"supabase/migrations/029_consignado_livro.sql",
	"supabase/migrations/030_consignado_conversao.sql",
	"supabase/migrations/031_calculadora_sem_arredondamento.sql",
	"supabase/consultas/importar_filamentos.sql",
];

const regua = "-- " + "=".repeat(74);

const partes = [
	regua,
	"-- APLICAR PENDENTES — gerado por scripts/juntar-pendentes.mjs",
	regua,
	"-- Cole tudo de uma vez no SQL Editor do Supabase e execute.",
	"--",
	"-- Contém, nesta ordem:",
	...PENDENTES.map((f, i) => `--   ${i + 1}. ${f}`),
	"--",
	"-- A ordem importa: a 027 cria uma view que usa uma tabela da 025, e a",
	"-- importação precisa das listas que a 026 semeia.",
	"--",
	"-- Rodar duas vezes não duplica nada.",
	"--",
	"-- NÃO EDITE À MÃO: é derivado dos arquivos acima.",
	regua,
	"",
];

for (const arquivo of PENDENTES) {
	partes.push("", regua, `-- ${arquivo}`, regua, "", readFileSync(arquivo, "utf8").trimEnd(), "");
}

process.stdout.write(partes.join("\n") + "\n");
process.stderr.write(`Juntados ${PENDENTES.length} arquivos.\n`);
