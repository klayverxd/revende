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

