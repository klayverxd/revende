// O sistema em modo de desenvolvimento, ligado no Supabase LOCAL.
//
//   npm run dev:local        → http://localhost:3002
//
// As chaves do banco local entram como variáveis do PROCESSO: o Next dá
// preferência a elas sobre o `.env.local`, que fica intocado e continua
// apontando para o Supabase de verdade no `npm run dev` de sempre. As três que
// importam são trocadas juntas — URL, anon e service role —, para nunca
// existir um sistema com a URL local e a chave de produção, ou o contrário.
//
// Não rode os dois ao mesmo tempo: `dev` e `dev:local` dividem a pasta `.next`.
import { spawn } from "node:child_process";
import path from "node:path";
import { PORTA_SISTEMA, RAIZ, sair, supabase } from "./comum.mjs";

const status = supabase(["status", "-o", "json"]);
let variaveis;
try {
	variaveis = JSON.parse(status.saida.slice(status.saida.indexOf("{")));
} catch {
	sair("O Supabase local não está de pé. Rode antes: npm run local:subir");
}

const primeira = (...nomes) => nomes.map(n => variaveis[n]).find(Boolean);
const url = primeira("API_URL");
const anon = primeira("ANON_KEY", "PUBLISHABLE_KEY");
const servico = primeira("SERVICE_ROLE_KEY", "SECRET_KEY");
if (!url || !anon || !servico) {
	sair(`O \`supabase status\` não trouxe o que era esperado (veio: ${Object.keys(variaveis).join(", ")}).`);
}
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url)) {
	sair(`A URL do Supabase "local" não é local: ${url}. Parando por segurança.`);
}

const site = `http://localhost:${PORTA_SISTEMA}`;
console.log(`\nSistema LOCAL em ${site} — banco e login em ${url} (Docker).\n`);

const next = spawn(
	process.execPath,
	[path.join(RAIZ, "node_modules", "next", "dist", "bin", "next"), "dev", "-p", String(PORTA_SISTEMA)],
	{
		cwd: RAIZ,
		stdio: "inherit",
		env: {
			...process.env,
			NEXT_PUBLIC_SUPABASE_URL: url,
			NEXT_PUBLIC_SUPABASE_ANON_KEY: anon,
			SUPABASE_SERVICE_ROLE_KEY: servico,
			NEXT_PUBLIC_SITE_URL: site,
		},
	},
);

for (const sinal of ["SIGINT", "SIGTERM"]) process.on(sinal, () => next.kill(sinal));
next.on("exit", codigo => process.exit(codigo ?? 0));
