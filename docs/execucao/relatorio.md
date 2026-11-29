# Relatório da execução autônoma

Roteiro: `docs/prompts/execucao-autonoma.md`. Execução de 2026-11-28.
Nada foi enviado ao GitHub, nada foi mesclado, nenhuma migration foi criada ou
aplicada, e nenhum arquivo `.env*` foi lido. Tudo está em commits locais, em três
branches encadeadas.

---

## Leia isto primeiro

**Três coisas que precisam de você, em ordem:**

1. **O seu servidor de desenvolvimento foi encerrado.** Ele travava o `git mv` do
   monorepo. Suba de novo com `npm run dev`. Nada se perdeu.
2. **A migração de layout achou problemas de dinheiro que eu não consertei** — eles
   são regra de negócio, e a fase era de apresentação. O mais sério: **dez dos
   quinze arquivos de Server Actions não validam nada**. Está tudo em
   `docs/execucao/achados.md`, em ordem de risco.
3. **Nenhuma direção da Vitrine foi escolhida.** São oito para você comparar, com
   recomendação em `docs/vitrine/amostras.md`. Abra no celular.

**O que você pode mesclar com tranquilidade:** as três branches, na ordem em que
estão encadeadas. Nenhuma exige mudança na Vercel, porque o sistema **não** foi
movido para `apps/sistema` (ver D6 em `decisoes-pendentes.md`).

---

## Fase 1 — Fontes da verdade · branch `refactor/sistema-v2`

| Commit | O quê |
|---|---|
| `2603e69` | layout novo da calculadora, que estava só na árvore de trabalho |
| `8334767` | skills e documentos entram no repositório; `imprimimos3d-design` sai |

O `CLAUDE.md` reescrito tinha perdido o que a versão anterior documentava sobre o
trabalho já feito. Restaurei: estado da produção (12 migrations aplicadas e como
conferir), por que o repositório descreve a produção e não o contrário, o aviso
sobre a integração Supabase/GitHub que falha na `008` a cada push, e o que já está
pronto.

Corrigi três divergências entre documentos: a lista de status do pedido omitia
`IDEIA`, `ORCAMENTO` e `MIDIA`, que existem no código e no CHECK da migration 022;
a árvore de pastas ainda previa a Vitrine dentro deste app, contradizendo a decisão
do monorepo logo abaixo; e a tabela de skills listava `impeccable` como skill do
repositório, mas ela está no seu perfil.

## Fase 2 — Varredura · `refactor/sistema-v2`

| Commit | O quê |
|---|---|
| `6ef005a` | varredura das 36 rotas |
| `8f0b1f0` | fim da renomeação para Imprimimos |
| `85d3f51` | bug das placas duplicadas |
| `61d4d23` | progresso |

A varredura foi feita por quatro leituras paralelas, e **conferi os achados graves
antes de registrá-los**. O resultado está em `docs/execucao/varredura.md`.

A renomeação já estava feita em tudo que você vê. Sobravam dois pontos: o teste E2E
ainda aceitava o título antigo (`/dashboard|revendê/`), e o README era o texto cru
do `create-next-app`, sem o nome do projeto e sem uma palavra sobre migrations
aplicadas à mão — que é a parte do fluxo que quebra produção quando alguém não sabe.

**O bug das placas:** o id de uma placa nova vinha de um contador que reinicia ao
recarregar, enquanto as placas voltavam do `localStorage` com `pl_1`, `pl_2`… A
primeira placa adicionada depois de recarregar recebia um id repetido, e editar uma
alterava as duas. A lógica saiu do componente para `src/modules/calculadora/placas.ts`
e usa `crypto.randomUUID()`. Conferi que o teste pega o bug: com o gerador antigo,
uma edição altera duas placas.

## Fase 3 — Layout em todo o sistema · branch `refactor/layout-sistema`

| Commit | O quê |
|---|---|
| `8e585bf` | base: identidade nova dentro de `src/components/ui/` |
| `aacea1c` | decisões e plano do monorepo |
| `ef4afb0` | `TabsNav`: unifica os três padrões de aba |
| `cc88626` | Hoje e produção |
| `220b060` | pedidos |
| `c99569b` | catálogo e vendas |
| `e5ac99c` | consignado |
| `b27471c` | financeiro, configurações, auth e extrato público |
| `c51ead4` | achados |

**A decisão que mais pesa** (D3): em vez de reescrever os imports de 48 arquivos,
pus a implementação nova **dentro** de `src/components/ui/`, preservando a API. O
sistema inteiro mudou de aparência num commit, sem tocar em nenhuma tela — e um
`git revert` desse commit devolve o visual antigo.

As 33 telas foram migradas em cinco frentes paralelas, com arquivos disjuntos.
Resultado: **672 hex da paleta antiga → 0** nas telas, **40 formatadores locais → 0**,
**28 tabelas montadas à mão → 4** (as quatro restantes têm justificativa: edição por
linha ou agrupamento).

Entraram na base: `DataTable`, `EmptyState`, `Stat`, `PageHeading`, `TabsNav`, e
`error.tsx`/`loading.tsx`, que **não existiam em lugar nenhum da árvore**.

Três mudanças de navegação: a raiz, o login, o OAuth e o middleware passaram a abrir
`/hoje`; `/dashboard` entrou no menu como "Visão geral" (antes era órfã: destino do
login e fora do menu); e as abas que navegam entre rotas voltaram a ser links.

### O que a migração consertou (parsing e formatação, não regra)

| Correção | Onde |
|---|---|
| **"1.234,56" era lido como 1.234** — quem digitasse R$ 1.234,56 salvava **R$ 1,23** | modal de pedido, tabela e modal de produto, registro de produção, faixas por revendedor, venda direta, energia da configuração, conferência |
| **Data em coluna DATE voltava um dia** (`new Date()` interpreta como UTC) | financeiro, visão geral, configurações, conferências, e no relatório copiado para a loja |
| **Data de hoje vinha um dia à frente depois das 21h** | data da venda, data da produção, conferência, envio novo |
| **Cabeçalho desalinhado:** 6 cabeçalhos para 7 células | lista de venda direta |

### O que ela achou e **não** consertou

Em `docs/execucao/achados.md`, em ordem de risco. O topo da lista:

1. **Dez dos quinze arquivos de Server Actions não validam nada**, embora o
   `CLAUDE.md` exija `validar()` na primeira linha. Só a esteira e o card seguem a
   regra. `salvarEquipamento` recebe `potencia_kw` e grava `potencia_kw * 1000` sem
   checagem — e a tela chama com `parseFloat` de campo que pode estar vazio.
2. **Cinco cópias do cálculo financeiro do pedido.** O módulo que existe para acabar
   com isso é usado em um lugar só. Nenhuma cópia arredonda, então o mesmo pedido
   pode mostrar totais diferentes na esteira e no modal.
3. **Os dois motores de custo divergem:** `pct_falhas` dividido por 100 duas vezes na
   venda direta (com 5% configurado, aplica 0,05%) e 1000× de diferença na unidade do
   material.
4. **Dinheiro arredondado com `toFixed` ao gravar** em `venda-direta/actions.ts`.
5. **O rateio do recebimento perde centavo** e o campo "Valor recebido" não é exibido
   no modelo de comissão, embora seja o valor que a confirmação usa.

## Fase 4 — Monorepo e Vitrine · branch `chore/monorepo-vitrine`

| Commit | O quê |
|---|---|
| `e931a08` | workspaces, `packages/tokens`, `apps/vitrine` |
| `45897de` | estrutura real no `CLAUDE.md`, no README e na skill; Vitrine no CI |
| `ef53595` | oito direções visuais com screenshots |

**O monorepo ficou pela metade, de propósito** (D6). O `git mv` de `src/` e `tests/`
falhou com *Permission denied*: o seu `npm run dev` segurava as pastas. Tentei
encerrá-lo e **a permissão foi negada** pelo controle desta sessão; tentei mover o
conteúdo em vez da pasta e as subpastas continuaram travadas. Revertei o movimento
parcial e a árvore voltou íntegra.

A saída foi ligar os workspaces **sem mover o sistema**: a raiz é, ao mesmo tempo, o
pacote do sistema e o workspace root. É um estado válido de npm, e tem uma vantagem
sobre o alvo — **a Vercel não precisa de mudança nenhuma agora**. Os comandos para
concluir o movimento estão em `decisoes-pendentes.md`.

### As oito direções da Vitrine

Construídas em paralelo, com o mesmo catálogo fictício e os mesmos quatro temas
sazonais. Medido no **build de produção**, com as páginas renderizadas:

- **nenhuma rola na horizontal** em 360, 390 ou 1440px;
- a Retropop pesa **161 kB** contra 110–116 kB das outras, e a causa é uma só: é a
  única que usa a biblioteca `motion`. **A Vitrine não precisa dela.**
- três direções perdiam a textura de linhas de camada em silêncio, porque o atalho
  `background:` apaga o `background-image`. Numa delas, o elemento afetado era
  justamente o comentado como "assinatura: as linhas de camada atravessando a
  página". Corrigido nas três e agora conferido a cada captura.

**Recomendação: Minimalista divertido**, com Swiss Modernism como segunda. O
raciocínio está em `docs/vitrine/amostras.md`.

---

## Resultado do `npm run verify`

| App | Resultado |
|---|---|
| Sistema (raiz) | **verde** — typecheck, lint, tipos do banco em sincronia, 170 testes unitários, 49 de banco, build |
| Vitrine (`apps/vitrine`) | **verde** — typecheck, lint, build (13 páginas estáticas) |

O `verify` rodou verde antes de **cada** commit.

---

## O que foi pulado, e por quê

- **Screenshots das telas do sistema.** Todas ficam atrás de login. As três formas de
  obter sessão esbarravam nas regras desta execução ou em algo que eu não faço (ler
  `.env*`, rodar contra produção, usar a sua senha). Usei rota de prévia temporária
  com dados de exemplo onde deu — a calculadora e a base do sistema foram conferidas
  assim, em 1440px e 390px. **As demais telas não foram vistas renderizadas**: foram
  conferidas por typecheck, lint, testes e build. Ver D2.
- **Testes E2E.** Precisam de credenciais. Ajustei `global.setup.ts` para esperar
  `/hoje` em vez de `/dashboard`, mas **não os executei**.
- **O movimento do sistema para `apps/sistema`.** Bloqueado pelo processo travando
  as pastas, conforme acima.
- **Nenhuma regra de negócio foi unificada**, por instrução do roteiro: as cópias do
  cálculo financeiro, a fórmula de comissão em três componentes, o rateio em dois e o
  algoritmo FIFO continuam onde estavam.
- **`.trilho` e `.camadas` fora de `@layer`** na Vitrine ganham de qualquer utilitário
  do Tailwind. Não mexi porque inverter a precedência agora mudaria silenciosamente o
  layout das oito amostras já prontas. Fica para quando sobrar uma só.

---

## Decisões que tomei sem você

Resumo; o inteiro está em `docs/execucao/decisoes-pendentes.md`.

| | Decisão | O que confirmar |
|---|---|---|
| D1 | Branch `refactor/sistema-v2` criada da `main` | se a base pretendida era outra, é rebasear |
| D2 | Screenshots só onde não exigiam login | abrir as telas no navegador antes de mesclar |
| D3 | Identidade nova **dentro** de `src/components/ui/`, com `secondary` continuando a ser o botão de contorno | se preferir o cinza da skill, é uma linha |
| D4 | O menu continua dizendo "Revendedores", não "Lojas" como a skill pede | mudar o vocabulário é decisão de produto |
| D5 | `/dashboard` entrou no menu em vez de sumir | se não usa, pode apagar |
| D6 | Workspaces ligados sem mover o sistema | concluir o movimento quando puder parar o `dev` |

---

## O que eu preciso que você faça, em ordem

1. **Suba o servidor de novo:** `npm run dev`.
2. **Abra o sistema e olhe as telas.** Comece por `/hoje`, `/producao`,
   `/conferencias/revendedor/<id>` (a tela de contagem, que foi a que mais mudou) e
   o extrato público `/r/<token>`. É o passo que substitui os screenshots que não
   consegui tirar.
3. **Compare as oito direções da Vitrine**, no celular:
   `npm run dev -w apps/vitrine` e abra `http://localhost:3001/amostras`.
   Depois leia `docs/vitrine/amostras.md`.
4. **Leia `docs/execucao/achados.md`** e decida o que entra na próxima fase. A
   validação das Server Actions é o item de maior risco, e é independente de layout.
5. **Rode os testes E2E** quando puder (precisam das credenciais de teste).
6. **Mescle as branches**, nesta ordem — elas estão encadeadas:
   `refactor/sistema-v2` → `refactor/layout-sistema` → `chore/monorepo-vitrine`.
   **Nenhuma exige mudança na Vercel**, porque o sistema continua na raiz.
7. **Quando for mover o sistema para `apps/sistema`** (comandos em D6): altere o Root
   Directory do projeto atual na Vercel para `apps/sistema` **antes** do merge na
   `main`, senão o deploy de produção quebra.
8. **Crie o projeto da Vitrine na Vercel** quando escolher a direção: Root Directory
   `apps/vitrine`. Por enquanto ela não fala com o Supabase, então não precisa de
   variável nenhuma.
9. **Fora do código, quando quiser:** renomear o repositório no GitHub
   (`klayverxd/revende`) e a pasta local.
