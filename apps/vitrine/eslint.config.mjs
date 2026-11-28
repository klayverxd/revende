import path from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";
import { defineConfig, globalIgnores } from "eslint/config";

/**
 * Mesma configuração do sistema: `eslint-config-next@15` só publica configs no
 * formato legado, então precisa passar pelo FlatCompat.
 */
const compat = new FlatCompat({
	baseDirectory: path.dirname(fileURLToPath(import.meta.url)),
});

export default defineConfig([
	globalIgnores([
		".next/**",
		"out/**",
		"build/**",
		"next-env.d.ts",
	]),
	...compat.extends("next/core-web-vitals", "next/typescript"),
]);
