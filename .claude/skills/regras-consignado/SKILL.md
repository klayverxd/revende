---
name: regras-consignado
description: Regras de negócio do consignado da Imprimimos 3D (lojas parceiras, saldo por loja, envios, reposições, devoluções, conferências, perdas, acertos, comissão em níveis, preço com vigência, romaneio, relatório, portal do consignatário por token). Use sempre que mexer em revendedor/loja, envio, conferência, acerto, extrato público /r/[token] ou nas telas do consignado.
---

# Regras do consignado

## Diagnóstico do modelo atual

Hoje o consignado é **centrado no envio**: cada envio passa por
`ABERTO → CONFERIDO → ENCERRADO` e tem o próprio acerto. Isso não corresponde ao uso
real: o sistema exige uma conferência por envio e não permite uma devolução isolada.
Bugs conhecidos: botão de devolução com condição invertida (`envios/[id]/page.tsx`),
`modo_valor` sempre `"MANUAL"`, `/envios/novo?revendedor=` ignorado.

## Modelo alvo: centrado na loja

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

**Vendidos na conferência, por modelo:**

```
vendidos = saldo_desde_a_última_conferência + enviados + repostos − retirados − perdas − contados
```

Vendidos negativos indicam erro de contagem ou de lançamento: bloquear e pedir revisão.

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
  Sem contagem, aplicar a regra padrão configurável (sugestão aprovada: preço novo para
  o período em aberto).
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
- **Tela de contagem:** lista de modelos com foto, saldo esperado já preenchido e
  botões +/− grandes; funciona no celular e, no futuro, offline.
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
