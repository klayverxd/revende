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

