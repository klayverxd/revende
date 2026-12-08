# Ambiente local: o sistema com banco e login no Docker

Para ver uma tela que exige login sem tocar no banco de produção, e para testar
uma migration num Supabase de verdade antes de colar no SQL Editor.

## Usar

Precisa do **Docker Desktop aberto**. Não precisa de conta nem de chave: o CLI
do Supabase vem pelo `npx`, numa versão fixa.

```powershell
npm run local:subir
```

```powershell
npm run dev:local
```

Abra **http://localhost:3002**, crie uma conta em *Cadastrar* (entra direto,
sem confirmar e-mail) e use. O `npm run dev` de sempre continua na 3000,
apontando para o Supabase da nuvem — **não rode os dois ao mesmo tempo**: eles
dividem a pasta `.next`.

```powershell
npm run local:parar
```

Desliga os containers e guarda os dados para a próxima vez.

| O quê | Onde |
|---|---|
| Sistema | http://localhost:3002 |
| API e login | http://127.0.0.1:54321 |
| Painel do banco (Studio) | http://127.0.0.1:54323 |
| E-mails que o login mandaria | http://127.0.0.1:54324 |

## Como funciona

- **`scripts/supabase-local/supabase/config.toml`** é a configuração do banco
  local, separada da `supabase/config.toml` da raiz. A da raiz aplica
  `supabase/migrations/` sozinha, e o CLI **pula a `010b` e a `017b`** (só
  aceita `<número>_<nome>.sql`) — a `011` quebraria sem a tabela `pedido`.
  A local não tem pasta de migrations, e tem realtime, analytics e edge
  functions desligados, porque o sistema não usa.
- **`local:subir`** sobe os containers e aplica as migrations **em ordem de nome
  de arquivo**, uma transação cada, como o SQL Editor e os testes. O que já
  entrou fica em `_local.migracao` (tabela que só existe no banco local), então
  rodar de novo aplica só o que é novo. Migration que falha não deixa nada no
  banco, e o script para nela com a mensagem do Postgres.
- **`dev:local`** lê as chaves do banco local no `supabase status` e as passa
  como variáveis do processo, que o Next prefere ao `.env.local`. O arquivo não
  é lido nem alterado. As três chaves trocam juntas (URL, anon, service role), e
  o script se recusa a subir se a URL não for `127.0.0.1`/`localhost`.

## Testar uma migration nova

1. Escreva o arquivo em `supabase/migrations/`.
2. `npm run local:subir` — só ela entra.
3. Veja na tela (`npm run dev:local`) e no Studio.
4. Para testar de novo do zero, apague tudo e suba outra vez:

```powershell
npx -y supabase@3.5.0 stop --no-backup --workdir scripts/supabase-local
```

O banco local começa **vazio**: nenhum produto, nenhuma loja. O que aparecer na
tela é o que foi criado nele.

## Conta de teste

Só existe no banco local (some com o `--no-backup`, e aí é só cadastrar de
novo pela tela):

| E-mail | Senha |
|---|---|
| `teste@imprimimos.test` | `teste-local-3d` |

## O que o local não prova

- **Que a produção está igual.** A produção teve tabelas feitas à mão antes das
  migrations; o local é o que as migrations produzem do zero. Para conferir a
  produção, `supabase/consultas/conferir_migrations_aplicadas.sql`.
- **Login com Google.** Só e-mail e senha.
