# Execução autônoma: base, varredura, layout do sistema e init da Vitrine

Vou ficar ausente. Execute as 4 fases abaixo **em sequência, sem esperar minhas
respostas**. Quando houver uma decisão que dependeria de mim, escolha a opção mais
conservadora, registre a escolha em `docs/execucao/decisoes-pendentes.md` e siga.

## Antes de começar

1. Leia `CLAUDE.md`, `PRODUCT.md`, `docs/requisitos-ecossistema.md` (só as seções que
   cada fase usar) e as skills em `.claude/skills/` relevantes a cada fase.
2. Crie `docs/execucao/progresso.md` com a lista de fases e etapas e **atualize-o ao fim
   de cada etapa** (o que foi feito, commit, resultado do `npm run verify`). Se o contexto
   for compactado, retome a partir desse arquivo.
3. Confirme que está na branch `refactor/sistema-v2` com a árvore limpa, exceto pelos
   arquivos de base recém-extraídos.

## Regras invioláveis

- **Não faça `git push`, não faça merge em nenhuma branch e nunca toque na `main`.**
  Tudo fica em commits locais.
- **Não aplique migrations** em nenhum banco remoto e não rode nada contra produção.
  Nesta execução não crie migrations novas.
- **Não leia nem altere arquivos `.env*`.** Não altere configurações da Vercel nem do Supabase.
- **Não mude regras de negócio** nas fases de layout: só apresentação. Cálculos, queries,
  Server Actions e fluxos continuam com o mesmo comportamento.
- Rode `npm run verify` **antes de cada commit**. Commit pequeno por etapa, mensagem em
  português no padrão `tipo(escopo): descrição`.
- Se uma etapa não passar no `verify` depois de 3 tentativas de correção, descarte as
  alterações não commitadas dela (`git restore --staged --worktree .`), registre o
  problema em `docs/execucao/decisoes-pendentes.md` e siga para a próxima etapa
  independente. Se a fase seguinte depender dela, pare e vá direto ao relatório final.
- Instale apenas os pacotes listados nas fases, em versões fixas e publicadas há mais de
  duas semanas.
- Não chame comandos que façam perguntas interativas (por exemplo `/impeccable init`).

## Fase 1 — Arquivos de base (fonte da verdade)

1. Se existir `.claude/skills/imprimimos3d-design/`, remova a pasta: ela foi substituída
   por `design-sistema` e `design-vitrine`.
2. Compare o `CLAUDE.md` novo com a versão do commit anterior (`git show HEAD:CLAUDE.md`).
   Preserve no novo tudo o que a versão anterior documentava sobre o trabalho já feito
   (esteira de produção, card estilo Trello, tela Hoje, reconciliação com produção,
   layout novo da calculadora) e que estiver ausente.
3. Confira a coerência entre `CLAUDE.md`, `PRODUCT.md`, `docs/requisitos-ecossistema.md`,
   `docs/design-decisoes.md` e as skills (nomes de skills, caminhos, decisões). Corrija
   divergências simples; anote as que precisarem de decisão minha.
4. Commit: `docs: atualiza fonte da verdade e skills do projeto`.

## Fase 2 — Varredura de alinhamento

1. Percorra **todo** o app: cada rota de `src/app`, componentes, `src/lib`, `src/modules`.
   Para cada tela, registre em `docs/execucao/varredura.md`:
   - se já segue o layout novo (referência: tela da calculadora + skill `design-sistema`);
   - desvios das convenções do `CLAUDE.md` (cálculo dentro de componente, `parseFloat`
     com `replace`, `toFixed` para dinheiro, cores hex soltas, tabelas montadas à mão,
     IDs gerados por contador, textos "Revendê", componentes com mais de ~400 linhas);
   - prioridade (alta, média, baixa) e esforço estimado.
2. Faça a **renomeação para "imprimimos"** nos pontos listados em "Pendências" do
   `CLAUDE.md` (só código e textos; nada na Vercel). Atualize o teste E2E que procura o nome.
3. Se o bug de IDs de placa duplicados da calculadora ainda existir, corrija com
   `crypto.randomUUID()` e um teste que reproduza o bug (ver `regras-calculadora`).
4. Commits separados para a varredura, a renomeação e a correção do bug.

## Fase 3 — Layout novo em todo o sistema

1. Crie a branch `refactor/layout-sistema` a partir da atual.
2. **Base primeiro:**
   - tokens da skill `design-sistema` no `globals.css`, sem quebrar a calculadora;
   - extraia da calculadora para `src/components/ui/` os componentes e padrões reutilizáveis
     (cabeçalho de página, card, seção, bloco de número, badges, botões, campos, estado vazio,
     barra de ferramentas) e crie um componente de **tabela reutilizável**;
   - reorganize a navegação (`nav-config.ts`, barra lateral, menu inferior do celular)
     **por módulos**, na ordem da skill; rotas inexistentes não aparecem;
   - instale `motion` para as transições descritas na skill, respeitando
     `prefers-reduced-motion`.
   Commit da base.
3. **Tela por tela**, nesta ordem, um commit por tela ou grupo pequeno:
   Hoje → Pedidos/produção → Orçamentos (se existir) → Produtos e estoque de produtos →
   Venda direta → Consignado (revendedores, envios, conferências, acertos; **só layout**,
   sem mudar o modelo de dados) → Financeiro → Configurações → Login e cadastro →
   extrato público `/r/[token]` (versão leve, só leitura).
4. Para cada tela: siga a calculadora como referência; mantenha comportamento idêntico;
   se possível, tire screenshots em desktop (1440px) e celular (390px) com o Playwright
   do projeto e salve em `docs/execucao/screenshots/<tela>/`.
5. Não remodele o consignado nem crie o módulo de filamentos nesta execução: registre na
   varredura o que o layout novo vai exigir deles.

## Fase 4 — Monorepo e init da Vitrine (amostras)

1. Crie a branch `chore/monorepo-vitrine` a partir da atual.
2. **Monorepo com npm workspaces** (sem Turborepo):
   - mova o app atual para `apps/sistema` com `git mv` (preservando histórico), incluindo
     `src`, `public`, `tests`, `scripts`, `middleware.ts` e os arquivos de configuração do app;
   - mantenha `supabase/`, `docs/`, `.claude/`, `CLAUDE.md`, `PRODUCT.md` e `.github/` na raiz;
   - crie o `package.json` raiz com `workspaces` e scripts que repassam para os apps
     (`verify` roda os dois);
   - ajuste caminhos quebrados (tsconfig, eslint, playwright, scripts que leem
     `supabase/migrations`, `vercel.json`, workflow de CI);
   - `npm run verify` do sistema precisa continuar 100% verde. Commit.
3. **`packages/tokens`:** tokens de marca compartilhados (azul `#1E56D6` e variações,
   nome da marca), consumidos pelos dois apps. Commit.
4. **`apps/vitrine`:** Next.js 15 + TypeScript strict + Tailwind 4 + `motion`, mesmo
   padrão de lint e typecheck do sistema, sem Supabase por enquanto. Commit.
5. **Amostras** conforme a skill `design-vitrine` ("Prioridade máxima: celular" e
   "Entregável das amostras"). **O celular é a prioridade máxima:** construa e revise cada
   amostra primeiro em 390px e só depois adapte ao desktop. Rotas
   `/amostras`, `/amostras/brutalista`, `/amostras/retropop`, `/amostras/organica`, com
   seletor de tema sazonal (Neutro, Natal, Dia dos Professores, Religioso), capas de seção,
   cards em todos os estados, trecho de página de produto e microinterações. Dados fictícios
   em JSON local. Screenshots em `docs/vitrine/amostras/` e comparação em
   `docs/vitrine/amostras.md` com uma recomendação. Commits por amostra.
6. Atualize `CLAUDE.md` (estrutura real do monorepo e comandos) e a skill `fluxo-git-deploy`
   se algo mudou. Commit.

## Relatório final

Crie `docs/execucao/relatorio.md` com:
- o que foi feito em cada fase, com a lista de commits por branch;
- resultado final do `npm run verify` em cada app;
- etapas puladas ou revertidas e por quê;
- decisões tomadas sem mim (resumo de `decisoes-pendentes.md`);
- **o que eu preciso fazer**, em ordem: revisar as branches, conferir as amostras da Vitrine
  (`npm run dev -w apps/vitrine` e abrir `/amostras`), alterar o Root Directory da Vercel
  para `apps/sistema` **antes** de qualquer merge do monorepo na `main`, criar o projeto da
  Vitrine na Vercel, e a ordem sugerida de merges.

Ao terminar, pare. Não faça push nem merge.
