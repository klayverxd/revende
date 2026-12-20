# Imprimimos 3D

Sistema de gestão da Imprimimos 3D, uma empresa de impressão 3D FDM. Cobre a
cadeia inteira — orçamento, cálculo de custo, produção, acabamento, entrega e
financeiro — mais o consignado em lojas parceiras (envios, conferências, acertos)
e o controle de insumos.

O repositório ainda se chama `revende`, nome do projeto antigo, que cobria só a
consignação.

## Como rodar

```bash
npm install          # instala os dois apps (npm workspaces)
npm run dev          # o sistema, em http://localhost:3000
npm run dev -w apps/vitrine   # a Vitrine, em http://localhost:3001
```

O repositório é um monorepo com npm workspaces. O **sistema** ainda mora na raiz,
e a raiz é ao mesmo tempo o pacote dele e o workspace root. `apps/vitrine` é o
site de vendas (em fase de amostras de direção visual) e `packages/tokens` guarda
o que é da marca e vale para os dois.

Antes de commitar:

```bash
npm run verify       # typecheck, lint, tipos do banco, testes e build
```

| Comando | O que faz |
|---|---|
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm run test` | testes unitários (`node --test`, importando do fonte) |
| `npm run test:db` | aplica as migrations num PostgreSQL real (PGlite/WASM, sem Docker) |
| `npm run test:e2e` | Playwright (precisa das variáveis de teste, abaixo) |
| `npm run db:types` | regera `src/lib/db/types.ts` a partir das migrations |
| `npm run db:types:check` | falha se os tipos divergirem das migrations |
| `npm run build` | build de produção |

## Variáveis de ambiente

Os **nomes** ficam aqui; os valores, nunca. Copie `.env.local.example` para
`.env.local` e preencha.

| Variável | Onde é usada |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | navegador e servidor |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | navegador e servidor (protegida por RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | **só no servidor**; ignora RLS, usada apenas na rota pública por token |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | navegador e servidor; chave pública dos avisos no aparelho (migration 038) |
| `VAPID_PRIVATE_KEY` | **só no servidor**; assina o envio dos avisos. Sem ela, o aviso fica só no sininho |
| `VAPID_CONTATO` | só no servidor; `mailto:` + e-mail de contato para o serviço de push |
| `VITRINE_URL` | só no servidor; o endereço do site de vendas (`https://...`), para onde vai o aviso "o site mudou" |
| `VITRINE_REVALIDAR_SEGREDO` | **só no servidor**, e a MESMA nos dois projetos (sistema e Vitrine); a senha do aviso. Sem ela, o site atualiza sozinho a cada 10 minutos |
| `TEST_USER_EMAIL`, `TEST_USER_PASSWORD` | só para `npm run test:e2e` |

Variável nova: documente o nome aqui e cadastre na Vercel (Production e Preview).

## Banco de dados

As migrations ficam em `supabase/migrations/` e são aplicadas **à mão, uma por vez,
no SQL Editor do Supabase**, em ordem de nome de arquivo. O push não aplica
migration nenhuma. A ordem é sempre **migration primeiro, deploy depois**.

Mexeu numa migration? Rode `npm run db:types`. O CI confere.

## Estrutura

```
src/app/         rotas do sistema (App Router): (auth), (app), (public)/r/[token]
src/modules/     domínio puro, com testes — não importa Supabase, React nem Next
src/lib/         formatação, validação, queries e clients do Supabase
src/components/  ui (componentes do sistema), layout (casca)
apps/vitrine/    site de vendas, sem Supabase por enquanto
packages/tokens/ nome da marca e o azul, compartilhados
supabase/        migrations e consultas de conferência
docs/            requisitos, decisões de design e registros de execução
```

A regra que sustenta o resto: **`src/modules/**` recebe dados e devolve números**.
É o que torna o cálculo testável e impede que a mesma fórmula reapareça em cinco
telas.

## Onde continuar

- `CLAUDE.md` — contexto completo do projeto, convenções e pendências.
- `docs/requisitos-ecossistema.md` — requisitos por módulo.
- `docs/design-decisoes.md` — decisões visuais já tomadas.
- `.claude/skills/` — regras de negócio e de design por assunto.
