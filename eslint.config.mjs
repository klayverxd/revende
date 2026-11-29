import path from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";
import { defineConfig, globalIgnores } from "eslint/config";

/**
 * `eslint-config-next@15` só publica configs no formato legado (.eslintrc),
 * então precisa passar pelo FlatCompat. A versão anterior deste arquivo
 * importava `eslint-config-next/core-web-vitals` como se fosse flat config
 * ESM — o que só existe no eslint-config-next 16 — e por isso `npm run lint`
 * falhava com ERR_MODULE_NOT_FOUND desde sempre.
 */
const compat = new FlatCompat({
	baseDirectory: path.dirname(fileURLToPath(import.meta.url)),
});

export default defineConfig([
	globalIgnores([
		// Com os workspaces ligados, o lint da raiz enxerga apps/ e packages/.
		// Os padrões precisam valer em qualquer profundidade, senão o `.next`
		// de um app filho entra na varredura.
		"**/.next/**",
		"**/node_modules/**",
		"**/out/**",
		"**/build/**",
		"**/next-env.d.ts",
		"playwright-report/**",
		"test-results/**",
		// As skills instaladas em .claude/ são MATERIAL DE REFERÊNCIA, não fonte
		// deste projeto: a do Motion traz templates .tsx de exemplo, com as
		// aspas e apóstrofos que o `react/no-unescaped-entities` recusa. Lintar
		// o manual de outra pessoa reprova o nosso build por nada.
		".claude/**",
		// Gerado a partir das migrations — nao editar, nao lintar.
		"src/lib/db/types.ts",
		// Temporarios do teste de contrato, caso uma execucao seja interrompida.
		"src/.contrato-*/**",
	]),
	...compat.extends("next/core-web-vitals", "next/typescript"),
]);
