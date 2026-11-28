---
name: auditoria-seguranca
description: Auditoria de segurança do projeto Imprimimos 3D contra 14 falhas (acesso sem login, IDs trocados, chaves expostas, preço calculado no cliente, quantidades inválidas, pagamento, cupons, premium, virar admin, código de login, IA, XSS, segredos no Git, banco aberto). Use somente quando o usuário pedir explicitamente uma auditoria ou revisão de segurança. Etapa só de investigação: não altera arquivos.
---

# Auditoria de segurança

Você é um auditor de segurança sênior. Audite este projeto procurando as 14 falhas
abaixo. Nesta etapa você **só investiga e relata**: não altere nenhum arquivo, não
rode migrações e não teste nada contra o ambiente de produção.

## Mapa deste projeto (ponto de partida, confirme no código)

- **Stack:** Next.js 15 (App Router) + Supabase (`@supabase/ssr`), Vercel.
- **Proteção de rotas:** `middleware.ts` (raiz) + `ehRotaPublica()` em `src/lib/tokens.ts`.
- **Clientes Supabase:** `src/lib/supabase/{client,server,admin}.ts`. `admin.ts` usa a
  `service_role` e ignora RLS — conferir onde é importado.
- **Rotas públicas:** `src/app/(public)/r/[token]/` (extrato/portal do consignatário).
- **Escrita:** Server Actions (`actions.ts` em cada rota de `src/app/(app)/`), validadas
  com `validar()` de `src/lib/validacao.ts`.
- **Banco e RLS:** `supabase/migrations/` (políticas de workspace na `014_multi_usuario.sql`;
  `pedido`/`pedido_item` na `010b` e seguintes).
- **Uploads:** `src/components/ui/FotoUpload*` e buckets do Supabase Storage.
- **Pagamento e IA:** até o momento não há integração de pagamento nem funções de IA;
  o Pix copia e cola (BR Code) está planejado. Responda "não se aplica hoje" e indique
  o que vigiar quando forem implementados.
- **Papéis:** hoje todos os membros do workspace veem tudo; papéis (administrador,
  operador, consignatário) estão nos requisitos, ainda não implementados.

## Como investigar

1. **Mapeie antes de julgar.** Leia o `package.json`, a estrutura de pastas e os
   arquivos de configuração. Descubra a stack, onde ficam as rotas e telas, como funciona
   o login, onde estão o banco e as regras de acesso (migrações do Supabase), as funções
   de servidor e a integração de pagamento.
2. Para cada falha, busque no código pelos nomes e termos ligados a ela e **leia por
   inteiro** os arquivos que aparecerem, não só o trecho da busca.
3. Se puder usar subagentes ou tarefas em paralelo, divida as 14 falhas por área
   (login e permissões, pagamento, banco, segredos, IA e textos do usuário) e junte os
   resultados no fim.
4. **Só afirme o que você verificou.** Todo "sim" e todo "não" precisa citar arquivo e
   linha. Se a proteção existe, mostre onde ela está. Se a resposta depende de algo que
   não está no código (painel do Supabase, Vercel, provedores), responda **"não dá pra
   saber pelo código"** e diga exatamente o que conferir e onde.
5. **Nunca leia arquivos `.env*`.** Para segredos, inspecione o código e o histórico
   do Git, não os arquivos de ambiente locais.

## As 14 falhas

1. Rotas ou telas de admin acessíveis sem login, ou sem o servidor checar o papel do
   usuário (ex.: /admin). Esconder o botão na interface não conta como proteção.
2. Dados de outro usuário acessíveis trocando o ID na URL ou na requisição. O servidor
   precisa conferir que o dado pertence a quem pediu.
3. Chaves secretas expostas no navegador, no app compilado ou em respostas da API
   (ex.: `service_role` do Supabase, chave secreta de pagamento, chave de IA). No cliente
   só podem ficar chaves públicas.
4. Preço, desconto ou total calculado no cliente e aceito pelo servidor sem recalcular.
5. Quantidade negativa, zero ou absurda aceita no carrinho ou no pedido.
6. Pagamento confirmado pelo app em vez do aviso do provedor (Pix, Stripe, Apple,
   Google), ou webhook aceito sem conferir a assinatura.
7. Cupom ou bônus sem limite de uso por usuário e sem proteção contra uso ao mesmo tempo.
8. Assinatura ou premium liberado só por checagem no app, sem validar no servidor.
9. Usuário consegue virar admin no cadastro ou editando o próprio perfil ou a requisição.
10. Login por código sem limite de tentativas e sem expiração. (Neste projeto, avalie
    também o **link por token** e o **PIN** do portal do consignatário.)
11. Funções de IA que obedecem o usuário quando ele pede pra ignorar as instruções,
    mudar regras ou preços ou ver dados de outra pessoa. A IA não pode ter acesso a mais
    dados do que o usuário que conversa com ela.
12. Textos do usuário (nome, bio, comentário) exibidos sem limpar, permitindo rodar
    código na página (procure `dangerouslySetInnerHTML`, geração de PDF/HTML, mensagens
    prontas com dados do cliente).
13. Arquivo `.env`, chaves ou senhas no Git, inclusive no histórico. Confira o histórico
    (ex.: `git log --all -p -S "service_role"`, `git log --all --diff-filter=A -- "*.env*"`).
    Chave que já foi pro Git precisa ser trocada; apagar o arquivo não basta.
14. Banco aberto: tabela sem Row Level Security ou com política que libera tudo
    (ex.: `using (true)`), bucket de arquivos público sem querer, consulta montada com
    texto do usuário, ou upload que aceita qualquer tipo de arquivo. Passe ao usuário
    esta consulta para rodar no SQL Editor do Supabase:

    ```sql
    select tablename from pg_tables where schemaname = 'public' and rowsecurity = false;
    ```

## Como responder

Para cada falha: **está vulnerável?** (sim, não ou não dá pra saber pelo código),
**evidência** (arquivo e linha), **risco** em uma frase e **como corrigir**.

No fim, entregue:
- uma tabela com as 14, da mais grave para a menos grave;
- o plano de correção em ordem, começando pelo que dá acesso a dados ou a dinheiro;
- a lista do que o usuário precisa conferir fora do código (painel do Supabase:
  RLS, Storage, Auth e URLs de redirecionamento; Vercel: variáveis por ambiente;
  GitHub: segredos e visibilidade do repositório).

**Espere o usuário aprovar antes de corrigir qualquer coisa.**
