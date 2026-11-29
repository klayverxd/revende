---
name: regras-consignado
description: Regras de negócio do consignado da Imprimimos 3D (lojas parceiras, saldo por loja, envios, reposições, devoluções, conferências, perdas, acertos, comissão em níveis, preço com vigência, romaneio, relatório, portal do consignatário por token). Use sempre que mexer em revendedor/loja, envio, conferência, acerto, extrato público /r/[token] ou nas telas do consignado.
---

# Regras do consignado

## Estado: o modelo novo está implementado

O livro de movimentações (`loja_movimento`) existe desde a migration `029`, e a
`030` converte os envios antigos. O domínio puro está em `src/modules/consignado/`
(saldo, conferência, vigência, acerto, visita) e é a **fonte única**: nenhuma tela
soma `envio_item` por conta própria.

Os três bugs do modelo antigo foram corrigidos. O do `modo_valor` estava no
cliente, não no servidor: `ConferenciaRevendedorForm` mandava `valorManual` em toda
conferência, e o servidor, vendo um número, gravava `MANUAL` sempre.

**Ainda de pé, e ainda lido:** `envio`, `envio_item` e `acerto` do modelo antigo. A
desativação só acontece depois que os saldos convertidos forem conferidos contra o
banco real. Nunca `DROP` no mesmo passo em que a tela troca.

**Falta:** comissão em níveis (geral → loja → produto); romaneio com aceite do
lojista; encerramento de parceria.

## O modelo: centrado na loja

Cada loja tem um **saldo por modelo** (quantas peças estão lá), mantido por um
**livro de movimentações**. Movimentações são independentes e podem ocorrer a
qualquer momento, isoladas ou na mesma visita:

| Tipo | Efeito no saldo da loja | Efeito no estoque de casa |
|---|---|---|
| Envio (modelos novos) | + | − |
| Reposição | + | − |
| Retirada / devolução | − | + |
| Conferência | define o saldo contado; gera vendidos | — |
| Conferência remota | igual à conferência, informada pelo lojista | — |
| Perda / quebra | − (com motivo) | — |
| Ajuste | ± (com motivo) | — |

**Vendidos na conferência, por modelo** — vendido é o que sumiu sem explicação:

```
vendidos = saldo esperado (do livro) − perdas registradas − contados
```

Vendidos negativos indicam erro de contagem ou de lançamento: bloquear e pedir revisão.
A conferência **não grava "saldo = X"**: ela lança PERDA e VENDA, e o saldo cai em
cima do contado por construção. Um movimento de "definir saldo" quebraria o livro,
porque a soma deixaria de ser o saldo.

Peça que falta sem explicação conta como vendida. É decisão, não descuido: para não
contar, registra-se a perda.

**Conferência inicial:** na implantação, cada loja recebe uma conferência inicial que
define o saldo de partida. Sem ela, o primeiro acerto não tem base.

## Comissão

Formatos: **percentual** do preço; **valor fixo por unidade vendida**; **valor fixo por
período**. Níveis, valendo sempre o **mais específico**:

1. padrão geral (30%);
2. por loja;
3. por produto ou tipo de produto dentro da loja.

- Comissão percentual acompanha o preço praticado (preço cai → comissão cai).
- Comissão fixa não muda com o preço; alertar que a redução sai toda da parte da empresa.
- Promoção: comissão sobre o **preço efetivamente praticado**.
- Hoje o código tem `COMISSAO` (fixa + %) e `VALOR_MINIMO` (valor mínimo por unidade);
  preservar o comportamento desses modos ao migrar.

## Preço com vigência

- Tabela de preço padrão por tipo de produto (ex.: placa R$8, articulado R$12), com
  exceções por loja; etiquetas geradas com o preço da loja.
- Toda mudança de preço tem **data de vigência**. Numa conferência, antes dela vale o
  preço antigo e depois o novo.
- Mudança por acordo **sem visita**: pedir uma conferência remota para fechar o período.
  Sem contagem, vale a regra configurável por loja (`regra_preco_sem_contagem`).
  **Decidido em 2026-11-29: `ANTIGO`** — o período em aberto fecha pelo preço que valia
  quando as peças foram enviadas, que é o que o lojista combinou ao receber a
  mercadoria. As outras opções são `NOVO` e `EXIGIR_CONFERENCIA`.
- **Snapshots imutáveis:** o preço vigente é gravado na movimentação; mudanças futuras
  nunca alteram o passado.

## Acerto

Gerado a partir da conferência. Dois modos, configurados por loja:

- **A — clientes pagam à empresa:** acerto mostra o **valor a pagar à loja** (comissão).
  Opcional: lançar Pix recebidos entre visitas e comparar com vendidos × preço.
- **B — clientes pagam à loja:** acerto mostra o **valor a receber da loja**
  (preço − comissão).

Status **pendente** ou **quitado**; saldo em aberto acumula para o próximo acerto.
Perdas e quebras são absorvidas pela empresa: não são cobradas da loja, mas entram
como custo no lucro da loja. Pix copia e cola pode ser gerado para o valor do acerto.

## Documentos

- **Romaneio** (envio, reposição, retirada): itens, quantidades, preços, total em
  valor de venda, condições de comissão e **aceite** do lojista (assinatura no celular
  ou link). Enviado como PDF ou link pelo WhatsApp.
- **Relatório de conferência/acerto:** vendidos, enviados, retornados ao estoque,
  situação atual, valor bruto, comissão, valor do acerto.
- **Termo de consignação** (opcional): modelo com as regras da parceria.

## Portal do consignatário

- Acesso por **link exclusivo com token opaco**, enviado por WhatsApp; **sem e-mail**.
  PIN opcional. Link **revogável e regenerável**. Só leitura, só dados da própria loja.
- Segue as regras atuais de `/r/[token]`: token validado como UUID antes de tocar o
  banco; `notFound()` em qualquer falha; `createAdminClient()` só no servidor e com
  escopo estrito pela loja do token.
- Primeira versão: situação atual (estoque por modelo com foto e preço), histórico de
  visitas, envios e acertos, valor em aberto, próxima visita. Depois: pedir reposição,
  catálogo de modelos novos, conferência remota.

## Telas (experiência)

- **Ações independentes e diretas** na página da loja: Enviar, Repor, Devolver ao
  estoque, Conferir, Registrar perda. Nenhuma exige outra antes.
- **Tela de contagem:** lista de modelos **sem foto** (decisão do usuário: a miniatura
  empurraria metade dos produtos para baixo da dobra no celular), saldo esperado já
  preenchido e botões +/− grandes. Funciona offline: a contagem é guardada no
  navegador por loja e por data, e o fechamento espera o sinal voltar. O service
  worker **não** repete requisição que escreve — uma conferência reenviada sozinha
  cobraria o parceiro duas vezes.
- **Registro da visita:** uma ou duas fotos da vitrine, em bucket privado. O vídeo da
  contagem não é guardado.
- Página da loja mostra: saldo atual por modelo, valor parado (custo e venda),
  última e próxima visita, saldo financeiro em aberto e linha do tempo de movimentações.
- Lista de lojas com visitas atrasadas destacadas (frequência configurável por loja).
- Encerramento de parceria: retirada total + acerto final + arquivamento, mantendo o histórico.
- Mensagem pronta de aviso da próxima visita ao lojista.

## Migração do modelo atual

1. Criar as tabelas novas (movimentações por loja) sem remover as antigas.
2. Converter `envio`/`envio_item`/`acerto` existentes em movimentações históricas,
   preservando os snapshots de preço.
3. Validar saldos convertidos contra a conferência inicial de cada loja.
4. Trocar as telas; só depois desativar as tabelas antigas (soft, nunca `DROP` no
   mesmo passo).

## Indicadores

Lucro real por loja (descontando perdas), faturamento e comissão por período, modelos
mais vendidos (geral e por loja), taxa de venda (vendidos ÷ enviados), giro médio,
produtos parados há mais de X dias, sugestão de mix entre lojas, perdas por loja,
valor parado nas lojas, saldos em aberto. Sem custo de deslocamento.
