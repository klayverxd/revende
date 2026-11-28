# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Administradores (o casal dono da Imprimimos 3D):** programadores que tocam o negócio de impressão 3D em paralelo ao trabalho. Ele cuida da preparação para impressão, criação e cadastro de produtos; ela cuida da mídia (fotos) e do atendimento a clientes (orçamentos, conversas). Usam principalmente no **computador**, à noite e nos intervalos do trabalho.
- **Operador (ajudante, futuro):** cadastra produtos e faz modelagem; não vê custos, margens nem financeiro.
- **Consignatários (lojas parceiras: academia, barbearia, loja de variedades):** abrem um link exclusivo, sem login por e-mail, para ver o estoque da loja, o histórico e os valores em aberto. Uso eventual, geralmente no celular.
- **Clientes finais (futuro site de vendas):** pessoas comprando presentes, lembrancinhas e decoração personalizados, vindas principalmente do Instagram e do WhatsApp.

## Product Purpose

Centralizar toda a operação de um negócio pequeno de impressão 3D FDM, que hoje se espalha entre Trello, calculadora própria, bloco de notas e cabeça: catálogo, precificação, orçamentos, produção, estoque de filamento e insumos, compras, consignado, vendas e financeiro. Sucesso é **saber quanto cada produto realmente dá de lucro em cada canal**, entregar no prazo sem planilhas paralelas e fazer o acerto do consignado sem erro e sem retrabalho.

## Positioning

Sistema feito sob medida para a realidade de uma fazenda de impressão pequena: entende mesas com várias unidades, purga de multicor, carretéis, consignado com comissões variáveis por loja e preço com vigência, e transforma os dados do fatiador em custo real. Ferramentas genéricas (ERP, Trello) não entendem impressão 3D; ferramentas de impressão 3D não entendem consignado e financeiro.

## Operating Context

- Pedidos chegam majoritariamente pelo **Instagram e WhatsApp**; também venda direta, feiras, leilões no Instagram, Shopee e Mercado Livre (baixa demanda) e consignado.
- Produção em impressoras Anycubic Kobra X (crescendo para outras marcas, incluindo multicor); impressoras rodam 24h, trabalho manual feito à noite.
- Fatiadores: Anycubic Slicer, Bambu Studio; modelos do MakerWorld e modelagem própria (Fusion, Blender, Tinkercad, Figma).
- Consignado: visitas periódicas às lojas; a contagem costuma ser feita por vídeo no local e passada ao sistema em casa.
- Documentos gerados: romaneio de envio, relatório de conferência/acerto, etiquetas de preço.
- Região: Coreaú, Ceará. Moeda BRL, idioma português do Brasil.

## Capabilities and Constraints

- Módulos: catálogo, calculadora, orçamentos, quadro de produção (substitui o Trello), insumos e estoque, compras, vendas e clientes, consignado, financeiro, geradores de produtos (OpenSCAD no navegador), visualizador 3D, site de vendas e portal do consignatário.
- **Custo zero de assinaturas:** apenas recursos gratuitos ou cobrados por transação.
- **Menor trabalho manual possível:** estimativas automáticas corrigidas por eventos simples (um clique), formulários pré-preenchidos.
- Termos do domínio: mesa/placa, carretel, purga, conferência, acerto, romaneio, consignatário, sinal, markup ("lucro %" sobre o custo).
- Detalhes e decisões pendentes: `docs/requisitos-ecossistema.md`.

## Brand Commitments

- Nome: **Imprimimos 3D**. Cor de marca: **azul `#1E56D6`** sobre base branca e neutra.
- Sistema interno: estilo neutro e preciso (referência shadcn/ui), fonte Geist, fluido e com animações curtas; a tela da calculadora é a implementação de referência.
- Site de vendas (Vitrine): **prioridade máxima no layout mobile**; template e layout próprios, mais divertido e interativo, com microinterações. Direção em exploração: neo-brutalismo divertido (Playful Brutalism), retropop ou formas orgânicas; precisa ser coringa para todas as datas do ano (Natal, Dia dos Professores, religiosas...), com seções e capas divisórias no estilo da Shopee. O azul da marca é a âncora comum.
- Regras: `.claude/skills/design-sistema/SKILL.md` (sistema) e `.claude/skills/design-vitrine/SKILL.md` (Vitrine).

## Evidence on Hand

- Produtos reais com fotos tiradas pelo casal (parte delas ainda sem foto real).
- Não existem depoimentos, cases ou imprensa registrados; não inventar.

## Product Principles

1. O dado é digitado uma vez e reaproveitado em todo lugar (catálogo → site, calculadora → produto → orçamento).
2. Clareza de números acima de decoração: custo, lucro e acerto precisam ser verificáveis.
3. O histórico nunca se perde nem muda retroativamente.
4. Cada tela serve ao trabalho do dia com o mínimo de cliques.
5. O que é público (site, portal) mostra só o que o visitante precisa ver.

## Accessibility & Inclusion

Contraste WCAG AA, foco de teclado visível, `prefers-reduced-motion` respeitado, telas-chave utilizáveis no celular com uma mão (contagem do consignado, venda rápida).
