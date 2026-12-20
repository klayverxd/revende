# Decisões tomadas sem o usuário

Execução autônoma de 2026-11-28 (`docs/prompts/execucao-autonoma.md`). Sempre que
uma escolha dependeria do usuário, foi tomada a opção **mais conservadora** e
registrada aqui. Cada item diz o que foi decidido, por quê e o que o usuário
precisa confirmar.

---

## D1 — Branch `refactor/sistema-v2` criada da `main`

**Situação.** O roteiro manda confirmar que a sessão está em `refactor/sistema-v2`.
Essa branch não existia; a sessão estava na `main`, com alterações não commitadas
(o layout novo da calculadora, as skills em `.claude/`, `PRODUCT.md` e `docs/`).
A skill `fluxo-git-deploy` diz que trabalhos novos saem de `refactor/imprimimos`
ou da `main` "quando o usuário indicar".

**Decisão.** Criar `refactor/sistema-v2` a partir da `main`, levando as alterações
pendentes. A `main` fica intacta.

**Por quê.** A `main` já contém a `refactor/imprimimos` (mesclada no PR #1), então
sair da `main` não perde nada e evita ressuscitar uma branch antiga. A regra 1 do
`CLAUDE.md` ("nunca trabalhe direto na `main`") fica respeitada.

**Confirmar:** se a base pretendida era outra, basta rebasear a branch.

---

## D2 — Screenshots das telas autenticadas

**Situação.** A Fase 3 pede screenshots em 1440px e 390px de cada tela. Todas as
telas do sistema ficam atrás de login. As três formas de obter uma sessão são:

1. `npm run test:e2e`, que faz login com `TEST_USER_EMAIL`/`TEST_USER_PASSWORD`.
   Esbarra em duas regras desta execução: não ler `.env*` e não rodar nada
   contra produção — o projeto tem um só Supabase configurado localmente.
2. Eu fazer login no navegador com a senha do usuário. Não faço isso.
3. Renderizar a tela numa rota pública temporária com dados de exemplo,
   tirar o screenshot e apagar a rota. Foi o que funcionou na calculadora.

**Decisão.** Usar a opção 3 quando a tela aceitar dados de exemplo sem tocar o
banco, e **pular o screenshot** quando não aceitar, registrando aqui. O roteiro
diz "se possível", então a ausência do screenshot não trava a etapa.

**Consequência.** As telas refeitas foram conferidas por typecheck, lint, testes
e build, mas **nem todas foram vistas renderizadas**. Vale abrir cada uma no
navegador antes de mesclar.

---

## D3 — A identidade nova entrou *dentro* de `src/components/ui/`

**Situação.** O roteiro e a skill mandam extrair os componentes da calculadora
para `src/components/ui/`. Mas essa pasta já existia, com os componentes
antigos, importados por **48 arquivos**. Havia dois caminhos:

1. Pôr os novos lá com outros nomes e reescrever os 48 imports de uma vez —
   um *big bang* como o que o `CLAUDE.md` evita no wire do `Database`.
2. **Trocar a implementação por dentro**, mantendo a API que as telas já usam.

**Decisão.** O caminho 2. A pasta separada de componentes novos deixou de existir: tudo está em `src/components/ui/`.

**Por quê.** O sistema inteiro muda de aparência num commit, sem tocar em
nenhuma tela, e cada tela pode ser refinada depois no seu ritmo. Também é
reversível: um `git revert` desse commit devolve o visual antigo.

**O que precisou de cuidado.** Os componentes novos ganharam o que só existia
na versão antiga — `tooltip` e asterisco de obrigatório, `size="lg"`, `dropUp` —
e o `secondary` do `Button` **continua sendo o botão de contorno**. Na identidade
nova esse nome é do botão cinza, mas as telas antigas chamavam de `secondary` o
branco com borda; respeitar a identidade ao pé da letra deixaria dezenas de
botões cinzas de uma vez.

**Confirmar:** se preferir o `secondary` cinza da skill, é uma linha em
`src/components/ui/button-classes.ts` — depois de conferir os botões afetados.

---

## D4 — O menu continua dizendo "Revendedores", não "Lojas"

**Situação.** A skill `design-sistema` especifica o grupo "Consignado: Lojas,
Conferências, Acertos". O sistema inteiro — rotas, tabelas, textos de tela e o
tipo no banco — usa `revendedor`.

**Decisão.** Manter "Revendedores" no menu, com "Lojas parceiras" na descrição
da busca global.

**Por quê.** Trocar só o rótulo do menu deixaria o menu falando uma língua e as
30 telas, outra. Trocar em todo lugar é uma mudança de vocabulário do produto,
que é decisão sua, não de layout.

---

## D5 — `/dashboard` entrou no menu em vez de sumir

**Situação.** A raiz, o login, o OAuth e o middleware levavam a `/dashboard`,
que **não estava no menu**: quem saísse da tela não conseguia voltar. O
`CLAUDE.md` já registrava que a raiz deveria abrir `/hoje`.

**Decisão.** Os quatro pontos de entrada passam a abrir `/hoje`, e `/dashboard`
virou o item "Visão geral", no grupo Financeiro.

**Por quê.** Apagar uma tela de 435 linhas que você talvez use é irreversível
numa execução sem você; dar um endereço a ela não é.

**Efeito colateral tratado:** `tests/e2e/global.setup.ts` esperava cair em
`/dashboard` depois do login e agora espera `/hoje`. Os testes E2E **não foram
executados** (precisam de credenciais).

---

## D6 — O sistema **não** foi movido para `apps/sistema`

**Situação.** O `git mv` de `src/` e `tests/` falhou com *Permission denied*: o
seu servidor de desenvolvimento (`npm run dev`, porta 3000, PID 30460) estava
rodando e mantinha as pastas abertas. Tentei parar o processo e **a permissão foi
negada** pelo controle de ações desta sessão. Tentei mover o conteúdo em vez da
pasta: `src/app`, `src/components`, `src/lib`, `src/modules`, `tests/e2e` e
`tests/integration` continuaram travados.

O movimento parcial que chegou a acontecer foi **revertido** com
`git restore --staged --worktree .`, e a árvore voltou ao estado íntegro.

**Decisão.** Ligar os workspaces **sem mover o sistema**: a raiz continua sendo o
app (mesmo `package.json`, mesmos scripts) e ganha
`"workspaces": ["apps/*", "packages/*"]`. `packages/tokens` e `apps/vitrine`
entram como workspaces de verdade.

**Por quê.** É um estado válido de npm workspaces — a raiz de um workspace pode
ser, ela mesma, um pacote. E tem uma vantagem que o estado alvo não tem: **a
Vercel não precisa de nenhuma mudança agora.** O passo perigoso ("trocar o Root
Directory para `apps/sistema` antes de qualquer merge") deixa de existir até você
decidir fazer a mudança.

**O que falta, e é rápido.** Com o `npm run dev` parado:

```bash
git checkout chore/monorepo-vitrine
mkdir -p apps/sistema
git mv src public tests scripts middleware.ts next.config.ts \
       postcss.config.mjs tsconfig.json eslint.config.mjs \
       playwright.config.ts next-env.d.ts AGENTS.md vercel.json apps/sistema/
# e então: mover o package.json do sistema para apps/sistema/package.json,
# deixando na raiz só o workspace root (o rascunho está em
# docs/execucao/plano-monorepo.md), corrigir os caminhos da tabela daquele
# documento e rodar `npm install` na raiz.
```

**Antes de mesclar esse movimento na `main`**, o Root Directory do projeto atual
na Vercel precisa virar `apps/sistema`.

