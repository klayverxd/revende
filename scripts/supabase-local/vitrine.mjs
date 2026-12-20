// A VITRINE em modo de desenvolvimento, lendo o catálogo do Supabase LOCAL.
//
//   npm run vitrine:local    → http://localhost:3013
//
// É o jeito de ver um lote (scripts/importar-produtos.ts) no site antes de
// ele ir para a produção: o catálogo vem do banco (CATALOGO_DO_BANCO=1), da
// primeira loja publicada no banco local. Como no `dev:local`, as chaves
// entram como variáveis do PROCESSO e os .env ficam intocados.
//
// Não rode junto com o `npm run dev -w apps/vitrine`: os dois dividem a pasta
// `apps/vitrine/.next`.
import { spawn } from "node:child_process";
import path from "node:path";
import { RAIZ, sair, supabase } from "./comum.mjs";

const PORTA = 3013;

const status = supabase(["status", "-o", "json"]);
let variaveis;
try {
	variaveis = JSON.parse(status.saida.slice(status.saida.indexOf("{")));
} catch {
	sair("O Supabase local não está de pé. Rode antes: npm run local:subir");
}
const url = variaveis.API_URL;
const anon = variaveis.ANON_KEY ?? variaveis.PUBLISHABLE_KEY;
if (!url || !anon) sair("O `supabase status` não trouxe a URL e a chave anônima.");
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url)) {
	sair(`A URL do Supabase "local" não é local: ${url}. Parando por segurança.`);
}

// A loja: a que o pedido disser, senão a primeira publicada no banco local.
let loja = process.env.VITRINE_LOJA_SLUG?.trim();
if (!loja) {
	const r = await fetch(`${url}/rest/v1/categorias_publicas?select=loja_slug&limit=1`, {
		headers: { apikey: anon, Authorization: `Bearer ${anon}` },
	});
	loja = (await r.json())?.[0]?.loja_slug;
}
if (!loja) sair("Nenhuma loja publicada no banco local. Publique em Site → Configurações (npm run dev:local).");

const site = `http://localhost:${PORTA}`;
console.log(`\nVitrine LOCAL em ${site} — loja "${loja}", catálogo do banco em ${url}.\n`);

const next = spawn(
	process.execPath,
	[path.join(RAIZ, "node_modules", "next", "dist", "bin", "next"), "dev", "-p", String(PORTA)],
	{
		cwd: path.join(RAIZ, "apps", "vitrine"),
		stdio: "inherit",
		env: {
			...process.env,
			SUPABASE_URL: url,
			SUPABASE_ANON_KEY: anon,
			VITRINE_LOJA_SLUG: loja,
			CATALOGO_DO_BANCO: "1",
			NEXT_PUBLIC_SITE_URL: site,
		},
	},
);

for (const sinal of ["SIGINT", "SIGTERM"]) process.on(sinal, () => next.kill(sinal));
next.on("exit", codigo => process.exit(codigo ?? 0));
