# Plano do monorepo (Fase 4)

Levantamento feito antes de mover qualquer arquivo. Serve de checklist durante a
migração e de registro do que foi conferido.

## Estrutura alvo

```
/                      package.json raiz com workspaces
  apps/
    sistema/           o app de hoje, movido com `git mv`
    vitrine/           site de vendas (Next 15 + Tailwind 4 + motion)
  packages/
    tokens/            tokens de marca compartilhados
  supabase/            fica na raiz — um banco para os dois apps
  docs/  .claude/  .github/  CLAUDE.md  PRODUCT.md  README.md
```

## O que move para `apps/sistema/`

`src/`, `public/`, `tests/`, `scripts/`, `middleware.ts`, `next.config.ts`,
`postcss.config.mjs`, `tsconfig.json`, `eslint.config.mjs`,
`playwright.config.ts`, `next-env.d.ts`, `AGENTS.md`, `package.json`.

## Caminhos que quebram ao mover — conferidos um a um

| Arquivo | Linha | Hoje | Depois |
|---|---|---|---|
| `scripts/gerar-tipos.mjs` | 28-29 | `process.cwd()` + `supabase/migrations` | precisa subir dois níveis: `../../supabase/migrations` |
| `tests/integration/migrations.test.ts` | 35 | `process.cwd()` + `supabase/migrations` | idem |
| `tests/integration/migrations.test.ts` | 45 | `process.cwd()` + `scripts/preludio.sql` | continua dentro do app |
| `tests/integration/contrato.test.ts` | 18 | `process.cwd()` | continua dentro do app |
| `tests/integration/producao.test.ts` | 29 | `process.cwd()` | continua dentro do app |
| `vercel.json` | — | `{ "buildCommand": "next build" }` | a Vercel passa a usar Root Directory `apps/sistema`; decidir se o arquivo fica na raiz ou vai para o app |
| `.github/workflows/ci.yml` | — | roda tudo na raiz | precisa rodar os dois workspaces |
| `tsconfig.json` | 25-28 | `"@/*": ["./src/*"]` | relativo ao app; continua valendo |

**Nota importante:** como `supabase/` fica na raiz e os scripts que a leem ficam
em `apps/sistema/scripts/`, a resolução não pode ser por `process.cwd()`: o npm
roda o script com `cwd` no diretório do workspace. Usar caminho relativo ao
arquivo (`import.meta.url`) e subir até a raiz do repositório é mais robusto que
contar níveis a partir do `cwd`.

## Ordem de execução

1. `git mv` dos arquivos do app (um commit só, para o histórico seguir os arquivos).
2. `package.json` raiz com `workspaces` e scripts que repassam.
3. Corrigir os caminhos da tabela acima.
4. `npm run verify -w apps/sistema` precisa ficar verde antes de seguir.
5. `packages/tokens`.
6. `apps/vitrine` + amostras.

## Antes de qualquer merge na `main`

**O Root Directory do projeto atual na Vercel precisa virar `apps/sistema`**
(Settings → Build and Deployment). Sem isso o deploy de produção quebra no
primeiro push. Está na skill `fluxo-git-deploy` e vai repetido no relatório.
