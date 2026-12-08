---
name: fluxo-git-deploy
description: Fluxo de trabalho com Git, branches, commits, tags, migrations do Supabase, backups e deploy na Vercel do projeto Imprimimos 3D. Use sempre que for criar branch, commitar, fazer push, abrir ou mesclar Pull Request, criar tag, aplicar migration, fazer backup do banco ou quando o usuário perguntar se algo vai para produção.
---

# Fluxo de Git, banco e deploy

## Como as coisas chegam à produção

- `git commit` salva só na máquina local.
- `git push` envia ao GitHub (`origin`).
- A Vercel está ligada ao repositório: **push/merge na `main` = deploy em produção**;
  push em qualquer outra branch = **deploy de pré-visualização** (URL própria).
- **Migrations não são aplicadas pelo push.** São aplicadas manualmente no Supabase.
- As pré-visualizações usam as variáveis do ambiente *Preview* da Vercel. Elas devem
  apontar para o **projeto Supabase de testes**, nunca para o banco de produção.
  Se não tiver certeza de que isso está configurado, avise o usuário antes de sugerir
  testar algo que grave dados numa pré-visualização.

## Monorepo e Vercel

**Estado atual:** os workspaces estão ligados, mas o sistema **ainda está na raiz**.
A raiz é, ao mesmo tempo, o pacote do sistema e o workspace root. Existem
`apps/vitrine` e `packages/tokens`.

- Comandos: `npm run <script>` na raiz roda o sistema;
  `npm run <script> -w apps/vitrine` roda a Vitrine.
- **Enquanto o sistema estiver na raiz, a Vercel não precisa de mudança alguma.**
- **Quando o sistema for para `apps/sistema`**, aí sim o usuário precisa alterar o
  Root Directory do projeto atual na Vercel para `apps/sistema` (Settings → Build
  and Deployment) **antes** do merge na `main`. Sem isso o deploy de produção
  quebra. Nunca faça esse merge sem confirmação explícita de que a Vercel já foi
  ajustada. Os comandos do movimento estão em
  `docs/execucao/decisoes-pendentes.md` (D6).
- A Vitrine será um **projeto novo** na Vercel (Root Directory `apps/vitrine`),
  criado pelo usuário. Por enquanto ela não fala com o Supabase, então não precisa
  de variável nenhuma; quando falar, só a URL e a anon key.
- O CI precisa rodar as verificações dos dois apps.

## Branches

- **O padrão é a `main`** (decisão do usuário, 2026-12-08): commit e push direto
  nela, depois do `verify`. Push na `main` publica em produção — por isso o
  `verify` antes do commit não é opcional, e código que depende de migration
  nova espera o usuário aplicá-la.
- Branch própria **só quando o usuário pedir**. Aí valem as regras abaixo.
- Nomes: `fix/...`, `feat/...`, `refactor/...`, `chore/...`, `docs/...`, em minúsculas
  com hífens (ex.: `fix/calculadora-placas-duplicadas`).
- Uma branch por assunto; mudanças pequenas e revisáveis.

## Commits

- Antes de commitar: `npm run verify` (typecheck, lint, testes, tipos do banco e build).
- Mensagem em português, padrão do repositório: `tipo(escopo): descrição`
  (`feat`, `fix`, `refactor`, `chore`, `docs`, `test`).
- Confira `git status` antes do `git add`: nenhum `.env*`, backup de banco ou arquivo
  com dados de clientes pode entrar no commit.
- Nunca reescreva histórico já enviado (`push --force`) sem pedido explícito.

## Pull Request e merge

1. `git push -u origin <branch>` → a Vercel gera a pré-visualização.
2. Testar na pré-visualização (com banco de testes).
3. Abrir PR para a branch de destino; esperar o CI ficar verde.
4. Merge. **Merge na `main` publica em produção** — confirme com o usuário antes.

## Tags

- Marcam estados importantes. A tag de segurança do estado de produção antes da
  refatoração é `v1.0-estado-atual`, criada sobre a **`main`**:
  `git tag -a v1.0-estado-atual main -m "..."` e `git push origin v1.0-estado-atual`.
- Releases seguintes: `v1.1`, `v1.2`... após cada fase mesclada na `main`.

## Migrations

- Sempre em `supabase/migrations/`, nunca editando o banco pelo painel.
- Depois de criar ou alterar: `npm run db:types` e `npm run test:db`.
- **Compatíveis com o código anterior:** adicionar coluna, tabela ou view é seguro;
  remover ou renomear algo que o código em produção usa, não. Remoções vêm numa
  migration posterior, depois que o código novo já estiver em produção.
- Ordem: aplicar primeiro no **banco de testes**; em produção, aplicar **antes** do
  merge que depende dela, e só quando o usuário pedir.
- Toda tabela nova com RLS habilitado e políticas por workspace no mesmo arquivo.
- Antes de migrations grandes, lembrar o usuário de fazer **backup**.

## Backup do banco

Com o `pg_dump` (mesma versão do Postgres do Supabase ou mais nova), usando os dados
do **Session pooler** (botão *Connect* no painel). No PowerShell:

```powershell
$env:PGPASSWORD = "<senha do banco>"
pg_dump -h <host do pooler> -p 5432 -U postgres.<project-ref> -d postgres --schema-only -f backup-estrutura.sql
pg_dump -h <host do pooler> -p 5432 -U postgres.<project-ref> -d postgres --data-only -f backup-dados.sql
Remove-Item Env:PGPASSWORD
```

Os arquivos ficam **fora do repositório** (contêm dados de clientes). Nunca peça ao
usuário para colar a senha ou a string de conexão na conversa.

## Segredos

- Nunca leia nem exiba `.env*`. Chaves públicas: `NEXT_PUBLIC_SUPABASE_URL` e a anon
  key. A `SUPABASE_SERVICE_ROLE_KEY` só existe no servidor.
- Variáveis novas: documentar o **nome** em `README.md` (nunca o valor) e lembrar o
  usuário de cadastrá-las na Vercel (Production e Preview).
