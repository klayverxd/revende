# Requisitos do ecossistema – Imprimimos 3D (projeto "revende")

> Documento consolidado a partir de uma entrevista de levantamento de requisitos feita por módulos.
> Salvar em `docs/requisitos-ecossistema.md` e referenciar no `CLAUDE.md`.

---

## 0. Como usar este documento (instruções para a sessão do Claude Code)

**Primeira tarefa, antes de alterar qualquer código:**
1. Analisar o projeto atual (estrutura Next.js, tabelas e políticas do Supabase, rotas, componentes, PWA).
2. Comparar o que existe com este documento e listar: o que está pronto, o que está incompleto ou ruim e o que falta.
3. Propor o plano detalhado da **Fase 1** (seção 9), incluindo as migrations do banco, antes de implementar.

**Regras de trabalho:**
- Nunca trabalhar direto na branch `main`. Cada módulo ou melhoria em uma branch própria (`feature/nome-do-modulo`).
- O estado original do projeto está na tag `v1.0-estado-atual`.
- Commits pequenos e frequentes, com mensagens descritivas em português.
- Toda mudança de estrutura no banco via **migration do Supabase** versionada no Git. Antes de mudanças grandes, lembrar o usuário de fazer backup do banco.
- Restrições de acesso implementadas no banco (RLS), nunca só na interface.
- Interface sempre em português do Brasil.
- Para layout e identidade visual, seguir as skills `design-sistema` (sistema e portal) e `design-vitrine` (site de vendas), em `.claude/skills/`; para revisão visual, a skill Impeccable. A calculadora é a implementação de referência do layout do sistema.
- Regras detalhadas de domínio nas skills `regras-calculadora` e `regras-consignado`; fluxo de Git e deploy na skill `fluxo-git-deploy`; convenções técnicas no `CLAUDE.md`.
- **Continuar o projeto existente** (análise feita: base saudável, testes e CI verdes). Não recomeçar do zero: evoluir a fundação e reconstruir os módulos.

---

## 1. Contexto do negócio

- **Empresa:** Imprimimos 3D. Casal de programadores (você e sua esposa) e um ajudante no futuro.
- **Impressão:** só FDM. Hoje 2 Anycubic Kobra X; planejadas uma impressora de 4 bicos e uma Spark i8 (foco em multicor), possivelmente Flashforge. Impressoras rodam 24h.
- **Materiais:** PLA, PLA Silk e PETG (TPU no futuro). Cerca de 60 variações de material, cor e marca.
- **Nichos:** miniaturas, geek, action figures, decoração, personalizados (letreiros de nome, infantis, de mesa e de parede/fachada), lembrancinhas (aniversário, casamento, batizado, primeira comunhão, crisma), brinquedos sensoriais e outros, chaveiros, religioso, carimbos e cortadores de doce.
- **Canais:** Instagram e WhatsApp (principais), venda direta, consignado (3 lojas: academia, barbearia, loja de variedades), Shopee e Mercado Livre (baixa demanda), feiras, leilões no Instagram, site próprio (a construir), TikTok Shop (futuro).
- **Formalização:** hoje ME com atividade de desenvolvimento de tecnologia; possível volta ao MEI ou CNPJ específico para a loja. Sem emissão de nota por enquanto.
- **Slicers:** Anycubic Slicer (Kobra X), Bambu Studio (projetos mais elaborados), Flashforge no futuro.
- **Modelagem:** MakerWorld (maioria dos modelos), Fusion, Blender, Tinkercad, Figma e o próprio slicer.
- **Uso:** principalmente no desktop; celular para consignado, produção e venda rápida.

---

## 2. Princípios do sistema

1. **Menor trabalho manual possível.** Estimativas automáticas corrigidas por eventos simples (um clique quando algo acaba, falha ou é aberto), em vez de controles que exigem pesar, contar ou anotar tudo.
2. **Fonte única da verdade.** O sistema interno é dono dos dados. Site, portal do consignatário e exportações consomem esses dados.
3. **Custo zero de assinaturas.** Somente recursos gratuitos ou cobrados por transação (ex.: taxa do link de pagamento). Nada de mensalidade de plataforma.
4. **Pré-configurado por padrão.** Formulários já vêm preenchidos com os valores mais comuns; o usuário altera só o necessário.
5. **Histórico nunca se perde.** Produtos com vendas ou consignado ligados não são apagados, só descontinuados. Mudanças de preço têm data de vigência.

---

## 3. Arquitetura e stack

- **Stack mantida:** Next.js + Supabase (PostgreSQL, Auth, Storage) hospedado na Vercel. Já é um PWA instalável e continua sendo um projeto único (sem app nativo separado).
- **Três frentes sobre a mesma base:**
  - **Sistema interno de gestão** (este projeto).
  - **Site de vendas/catálogo:** varejo, atacado e catálogo de consignado, lendo apenas os dados públicos dos produtos.
  - **Portal do consignatário:** acesso restrito por loja.
- **Monorepo** (decisão tomada, substitui a ideia de manter a Vitrine no mesmo app): npm workspaces com `apps/sistema` (app atual), `apps/vitrine` (site de vendas) e `packages/tokens` (tokens de marca); migrations do Supabase na raiz, um banco para os dois apps. A Vitrine lê apenas uma view pública (ex.: `catalogo_publico`) com RLS de leitura para anônimos. Na Vercel, um projeto por app com Root Directory próprio; o projeto atual precisa apontar para `apps/sistema` antes do merge do monorepo na `main`.
- **API própria** para o site, para exportações e para integrações futuras (contador, ERP).
- **Nome do projeto:** `imprimimos` (renomear pacote, manifest, títulos e textos; ver `CLAUDE.md`).
- **Backups:** GitHub Action agendada fazendo `pg_dump` diário do banco para um repositório privado ou outro destino gratuito, já que o plano gratuito do Supabase não garante backups.
- **Pontos de atenção no plano gratuito** (conferir os números atuais):
  - Supabase: limites de tamanho do banco e de armazenamento de arquivos, pausa de projetos inativos.
  - Vercel Hobby: os termos restringem uso comercial. Avaliar o plano pago quando o site de vendas for ao ar.
- **Dados antigos:** os produtos serão recadastrados do zero, mas os dados atuais ficam disponíveis como referência (ex.: schema `legacy` ou exportação CSV) para entender como o cadastro era feito.

---

## 4. Perfis e permissões

| Perfil | Quem | Acesso |
|---|---|---|
| Administrador | você e sua esposa | tudo |
| Operador | ajudante | catálogo (cadastro entra como Rascunho), produção, modelagem, estoque, geradores; **sem** custos, margens e financeiro |
| Consignatário | cada loja | só o portal da própria loja, por link exclusivo (sem e-mail) |

- Implementar com **RLS do Supabase**. Dados sensíveis (custos, margens, financeiro) em tabelas ou views separadas, com políticas só para administradores.
- A área atual de "convidados" deve ser substituída por esse modelo de perfis.
- Divisão de trabalho atual: você cuida da preparação para impressão, da criação e do cadastro de produtos; sua esposa cuida da mídia e do atendimento (orçamentos, conversas com clientes); o ajudante fará cadastro de produtos e modelagem.

---

## 5. Módulos

### 5.0 Requisitos transversais (valem para o sistema todo)

- **Registro de alterações:** quem alterou preços, moveu cards, editou ou excluiu movimentações, e quando.
- **Lixeira e desfazer:** exclusões vão para uma lixeira por alguns dias antes de serem apagadas de vez.
- **Ações em massa:** alterar preço ou status de vários produtos, imprimir etiquetas em lote.
- **Duplicar:** produto, orçamento, pedido e gerador.
- **Atalhos de teclado** para o uso no desktop (ex.: `/` busca global, `N` novo orçamento).
- **Importação por planilha (CSV)** para o recadastro inicial de produtos, materiais e insumos.
- **Funcionamento offline** na conferência de consignado: contar sem internet e sincronizar depois.
- **Ambiente de testes:** um segundo projeto Supabase (gratuito) com dados de exemplo, para desenvolver sem tocar nos dados reais.
- **Testes automatizados** das regras de cálculo: precificação, comissão, acerto de consignado, baixa de estoque.
- **LGPD:** política de privacidade no site, exclusão de dados de cliente a pedido e nenhum dado de cliente exposto no portal do consignatário.
- **Verificação em duas etapas** no login dos administradores (MFA do Supabase Auth).
- **Teste periódico de restauração do backup** no ambiente de testes.

### 5.1 Configurações básicas

- **Impressoras:** marca, modelo, número de bicos/cabeçotes, sistema multicor, volume de impressão, consumo (W), valor de compra, vida útil, valor fixo de manutenção por hora, status.
- **Energia:** tarifa de R$1,00/kWh (Coreaú–CE), editável.
- **Mão de obra** (R$/hora, editáveis): acabamento, embalagem e preparação R$20; montagem e pintura R$25; modelagem e design R$40.
- **Fator de falha** padrão, ajustado automaticamente pelo controle de carretéis (5.3).
- **Canais de venda:** comissão %, taxa fixa por item, **faixas de taxa por preço**, taxa de pagamento, embalagem padrão, regra de arredondamento. Valores iniciais: Shopee R$4 + 20%; Mercado Livre a preencher; venda direta sem taxa hoje (campo pronto para cartão e link de pagamento).
- **Contas/caixas:** conta bancária do negócio, dinheiro em espécie e, no futuro, conta do intermediador de pagamento.
- **Empresa e regime:** ME ou MEI, para o acompanhamento de limite anual.

### 5.2 Catálogo de produtos

**Organização:**
- **Categoria** (o que é): Chaveiros, Miniaturas e colecionáveis, Action figures, Letreiros (mesa e parede/fachada), Decoração, Luminárias, Brinquedos (sensoriais, articulados, outros), Lembrancinhas, Religioso, Carimbos e cortadores, Utilidades.
- **Tags de ocasião:** aniversário, casamento, batizado, primeira comunhão, crisma, Natal, Páscoa e outras datas.
- **Tags de tema:** times, anime, games, super-heróis, personagens infantis, religioso etc.
- **Personalizável** é um atributo, não uma categoria.
- Nichos a avaliar no futuro: topo de bolo, litofania, placas de QR Code para comércios e organizadores. Carimbos e cortadores de doce já são atendidos.

**Estrutura do produto:**
- **Produto principal → variações** (tamanho, modelo), cada variação com dados técnicos e preço próprios.
- **Cor não é variação de custo:** é uma opção escolhida no pedido. Só o **material** afeta o custo.
- **Peças/componentes impressos:** material, cor, gramas, tempo.
- **Kits:** produto composto de outros produtos (ex.: Kit de Natal = árvore em PLA Silk + letreiro em PETG + bandeja em PLA), cada parte com o preço do seu material.
- **Multicolor na mesma peça:** gramas por cor, incluindo a purga.
- **Configurações de mesa**, por tipo de impressora: unidades por mesa, tempo total e gramas totais (peças + purga). Cada configuração calcula o custo unitário, e uma delas é a **padrão para precificação**. Exemplo: 1 unidade ou 20 unidades por mesa.
- **Ficha técnica de insumos não impressos:** argola, corrente, switch, ímã, LED, velinha, bateria, tubete etc., com quantidade por unidade. Para cola e tinta, custo estimado por unidade.
- **Etapas manuais:** remoção de suporte, acabamento (lixa, maçarico), preparação, pintura, montagem e colagem, finalização, cada uma com tempo estimado por unidade e tipo de mão de obra.
- **Modo "produto base + sob orçamento":** cadastra-se o tamanho de referência, e os demais tamanhos viram pedido personalizado.

**Personalizados:**
- **Peça avulsa sob medida:** existe só no pedido, mas pode ser encontrada por busca.
- **Produto personalizável:** um modelo com campos que o cliente preenche. Exemplos: letreiro infantil (subtipos simples, nome, inicial e com ícone; campos nome, ícone, tamanho, cor) e chaveiro empresarial (logo, quantidade, cor).
- **Produto de catálogo:** quando um personalizado vende bem e vale oferecer pronto.
- **Biblioteca de elementos reaproveitáveis:** ícones e SVGs, fontes usadas.
- **Modelo de orçamento rápido para letreiros:** tabela de referência por tamanho para responder na hora, com ajuste após o fatiamento real.

**Informações internas:** caminho na biblioteca de arquivos (com botão copiar), origem (MakerWorld, modelagem própria, outro), link do autor ou modelo, **licença** (permite uso comercial?), marcação **"não exibir em vitrine pública"** (ex.: produtos de times), NCM (para a nota fiscal futura), peso e dimensões da embalagem.

**Informações para o cliente:** fotos, dimensões, cores disponíveis e o aviso "outras cores sob consulta", preço de varejo, selo "atacado: consulte condições", descrição, prazo de produção. Cuidados de uso e avisos de segurança (calor, contato com alimentos, peças pequenas ou ímãs em produtos infantis) entram como texto na própria descrição, escrito no momento do cadastro.

**Produtos relacionados:** cada produto pode indicar outros que combinam com ele (ex.: letreiro + topo de bolo + lembrancinha), exibidos no site e sugeridos no orçamento.

**Produtos de gerador:** um produto ou item de pedido pode apontar para uma **versão de gerador com os parâmetros usados** (ver 5.10). O modelo de dados já deve prever isso desde a Fase 1.

**Visibilidade por canal:** Instagram/WhatsApp, site varejo, site atacado, catálogo de consignado, Shopee, Mercado Livre, TikTok Shop.

**Fotos:**
- Galeria por produto/variação (não por cor).
- Cada foto marcada como **real**, **render** (capturada no visualizador 3D) ou **referência** (internet, só para uso interno).
- Indicador **"sem foto real"** e aviso para "tirar foto antes de embalar" quando o produto passar pela produção.
- Fotos comprimidas automaticamente no upload (ex.: ~1200px, WebP) e guardadas no Supabase Storage.

**SKU e status:**
- SKU legível gerado automaticamente (ex.: `CHV-ART-DRAGAO-M`, `LET-INF-15CM`).
- Status: **Rascunho** (incompleto, invisível), **Ativo**, **Pausado** (temporário ou sazonal), **Descontinuado** (mantém histórico; nunca apagar produto com movimentação).
- Cadastro feito pelo operador entra como Rascunho e precisa de revisão de um administrador.

**Marketplaces:** guardar o link/ID do anúncio. No futuro, gerar dados de anúncio (título, descrição, atributos, fotos, SKU) e exportar planilha de cadastro em massa.

### 5.3 Insumos e estoque

**Filamentos: rolos numerados (modelo da planilha atual).** Cada rolo tem Nº etiquetado, tipo, grupo de cor, cor/tom, marca e gramas aproximadas, com situação pelos limites configuráveis (acabando ≤ 200 g, médio ≤ 500 g, OK acima). Há compras a caminho (Comprado → Enviado → Recebido, que cria os rolos), histórico de rolos acabados com consumo por mês e indicadores por tipo e por marca. Interface **interativa** (cartões com ações diretas, chips de filtro), não tabela. Detalhes na skill `regras-filamentos`; planilha de referência em `docs/referencias/filamentos-planilha-base.xlsx`, que será importada como dado inicial.

Complemento, para reduzir trabalho manual (opcional):
- Botão **"abri carretel"** ao iniciar um carretel novo.
- Baixa **estimada** das gramas a cada mesa concluída.
- Botão **"acabou"** ao terminar o carretel. O sistema compara o estimado com o real (1 kg), e a diferença vira um **fator de correção de desperdício** usado nas estimativas e na precificação.
- Contagem de **carretéis fechados** por filamento.
- **Estoque mínimo** para os principais (PLA branco, preto e dourado silk; PETG branco e preto), com **alerta por previsão de consumo**, considerando que a reposição leva cerca de 1 semana.
- Alerta quando um pedido aceito exigir mais filamento do que existe.
- **Estoque reservado:** filamento e insumos comprometidos com pedidos aceitos aparecem separados do disponível (disponível = físico − reservado).

**Insumos em duas classes:**
- **Controlados** (estoque e custo unitário): ímã, argola, corrente, switch de teclado, LED, velinha a bateria, bateria, tubete. Compra em pacote convertida em custo por unidade.
- **De consumo geral** (só custo estimado por unidade de produto): cola e insumos de colagem, tinta, plástico bolha, fita, papelaria. O controle de estoque é um botão "acabando", que envia o item para a lista de compras.

**Embalagem padrão por canal:**
- Consignado: sem embalagem.
- Marketplace: saquinho + plástico bolha + caixa de papelão.
- Venda direta: saquinho + sacola boca de palhaço + cartão ou adesivo.

**Produtos prontos (estoque de casa):** pequeno, já que a produção é quase toda sob demanda. Nasce do **excedente de mesa** (ex.: mesa de 20 para um pedido de 15 gera 5 no estoque), com aviso "você já tem X prontos" em novos pedidos. Produção para estoque também é possível (ex.: miniaturas). O que está nos consignatários é controlado no módulo de consignado, mas aparece no patrimônio.

**Falhas:** registro opcional em dois cliques no card (quantas peças, em que momento), que estima a perda, recoloca as peças na fila e alimenta a taxa de falha real.

**Outros:**
- Sobras de carretel: destacar carretéis acabando e sugerir produtos pequenos (baixa prioridade).
- Manutenção: valor fixo por hora de máquina, mais uma lista simples de peças sobressalentes (bicos, placas).
- Inventário: sem contagem periódica, só uma tela de ajuste manual quando necessário.

### 5.4 Compras

- **Registro mínimo:** item, quantidade e **valor total pago (já com frete)**. Campos opcionais: onde comprou (texto livre), forma de pagamento (à vista ou cartão com parcelas) e foto do comprovante.
- **Tipo da compra:**
  - **Insumo:** atualiza estoque e custo médio.
  - **Investimento:** impressoras e equipamentos. Entra na depreciação e no acompanhamento "já se pagou?".
  - **Despesa:** vai para o financeiro.
- **Lista de compras automática:** junta alertas de estoque mínimo, itens marcados como "acabando" e cores pedidas por clientes.
- **Compras a caminho:** a compra pode ser registrada como "pedida" e depois marcada como "recebida". Itens a caminho não geram alerta de reposição de novo, e o estoque só aumenta no recebimento.
- **Orçamento avisa** quando falta uma cor: "PLA vermelho não disponível: considere +7 dias no prazo".
- **Sinal para nova impressora:** quando a ocupação das máquinas ficar consistentemente acima de ~80%.

### 5.5 Produção

**Três espaços:**
- **Ideias/Projetos:** quadro separado. Um card pode virar produto ou pedido.
- **Orçamentos:** lista com os status aguardando resposta, aprovado e recusado (guardando o motivo). Aprovado vira pedido automaticamente.
  - **Aprovação da arte acontece aqui:** nos personalizados, o orçamento leva o render ou a prova (gerado no visualizador ou no gerador), e a aprovação do cliente fica registrada no orçamento (data e anexo do print da conversa), principalmente para nomes e textos.
  - **Data do evento** (festa, batizado, casamento): campo opcional no orçamento e no pedido, além da data de entrega. Hoje vai na descrição; com o campo, o sistema alerta quando a entrega estiver perto do evento.
- **Quadro de produção** (um card por pedido): Modelagem → A fazer → Imprimindo → Processo manual → Mídia → Enviar/entregar → Concluído.
  - Cancelar é uma ação com motivo, não uma coluna. O card sai do quadro e fica no histórico.
  - **Pulos automáticos:** produto de catálogo começa em "A fazer"; produto com foto real pula "Mídia".
  - Ordens internas (consignado, estoque, feira) entram no mesmo quadro, com etiqueta própria, disputando a mesma capacidade.

**Card do pedido:**
- Igual ao Trello: data de entrega, membros, descrição, anexos e fotos, etiquetas, comentários.
- Específico do sistema: cliente, canal, itens e variações, materiais, cores e gramas, tempo de impressão e de trabalho manual, progresso das mesas ("3 de 5 impressas", com impressora usada em cada uma), registro de falha, status de pagamento.
- No quadro: arrastar entre colunas, filtrar por membro, canal ou etiqueta, ordenar por data de entrega e destacar atrasos ou riscos.

**Impressoras:** o sistema sugere a impressora livre mais cedo e a **mais barata para cada mesa** (importante nas multicor, já que máquinas de vários bicos reduzem a purga).

**Capacidade:**
- **Máquinas:** 24h × número de impressoras, com margem configurável.
- **Mão de obra:** horas disponíveis por pessoa por dia (o trabalho manual é feito à noite e nos intervalos).
- **Calendário:** visão de entregas por dia e visão de ocupação diária (% de máquina e % de mão de obra).

**Prazo sugerido:** fila atual + tempo de impressão × **fator de segurança** (padrão 2x) + modelagem + tempo manual + espera de filamento. É editável antes de enviar o orçamento.

**Urgência:** taxa opcional configurável quando o cliente pede prazo menor que o sugerido. O sistema mostra quais pedidos seriam empurrados.

**Sinal:** obrigatório para pedidos **acima de R$100** (limite e percentual configuráveis; sugestão de 50%). Alerta ao concluir um pedido sem pagamento total.

**Entrega:**
- Modos: entrega própria (maioria, sem cobrança), retirada em casa, Correios via SuperFrete (venda direta para outras cidades), Correios via marketplace.
- Campos de endereço e código de rastreio.
- O calendário lista as entregas do dia.

**Mensagens prontas** (editáveis), preenchidas com os dados do pedido: orçamento, confirmação com sinal, pronto para retirada ou entrega, enviado com rastreio, pós-entrega (pedir foto e marcação no Instagram). No WhatsApp, o botão abre um link `wa.me` com o texto pronto; no Instagram, copia o texto. **Sem integração por API com WhatsApp.**

### 5.6 Precificação e calculadora

**Motor único e validação:** todo cálculo de custo vem de `src/modules/custo/` (hoje há dois motores divergentes). A refatoração começa por testes de caracterização com casos de referência conferidos à mão, e toda diferença de resultado precisa de explicação. Bug conhecido: IDs de placa duplicados no modo de placas individuais (corrigir com `crypto.randomUUID()`). Detalhes na skill `regras-calculadora`.

**O que manter da calculadora atual:**
- Cálculo por lote e por unidade.
- Modos de placas iguais e placas individuais.
- Resumo de custos (energia, matéria-prima, depreciação, falhas).
- Fluxo "salvar como novo produto / atualizar custo do produto existente".

**Convenção de preço:** "lucro %" é **markup sobre o custo** (300% = custo × 4). A margem real sobre o preço aparece como referência.

**Custo por peça:**
- material (gramas × R$/kg de **cada** material);
- energia;
- depreciação e manutenção da impressora;
- mão de obra por etapa;
- modelagem (personalizados, embutida no preço);
- componentes não impressos;
- embalagem do canal;
- fator de falha.

**Novidades:**
- **Pré-configurada:** impressora, material, unidades, energia, falha e mão de obra padrão. O uso normal é alterar só peso, tempo e unidades.
- **Vários materiais por placa ou peça**, e configuração por impressora.
- **Leitura de arquivo (opcional):**
  - **.3mf fatiado** (Bambu Studio, Anycubic Slicer, OrcaSlicer): lista as placas encontradas com miniatura, tempo e peso, e o usuário **escolhe a placa** (ex.: só a placa 2 de 4). Traz também as gramas por filamento.
  - **.gcode:** lê tempo e peso do cabeçalho.
  - A leitura é feita **no navegador** (descompactar o 3mf e ler os metadados de cada placa), sem enviar o arquivo a servidor nenhum.
  - Projetos não fatiados não têm tempo e peso. Testar com arquivos de cada slicer usado.
- **Uma única tabela de markup** com os canais em colunas (direto, Shopee, ML, consignado), no lugar das três tabelas repetidas de hoje.
- **Três referências de preço:** preço mínimo (piso), preço sugerido (markup padrão) e preço final escolhido.
- **Markup padrão:** varejo 300% (faixa usual 250–400%), atacado 175% (faixa 150–200%), ajustável por categoria e por produto.
- **Faixas de atacado por produto** (ex.: 1–9 varejo; 10–49: 200%; 50–99: 175%; 100+: 150%; início em 5 ou 10 unidades), calculadas sobre a **configuração de mesa cheia**, com **piso de negociação** em destaque.
- **Modo consignado "preço de prateleira → lucro":** informa o preço (ex.: R$8) e a comissão, e mostra o valor recebido, o custo real (com argola, corrente ou switch), o lucro por unidade e o markup real.
- **Sugestão de kit mínimo** para marketplaces com taxa fixa por item (ex.: chaveiro avulso não compensa na Shopee).
- **Arredondamento por canal:** consignado e feiras com preço redondo (R$8, R$12); site, Instagram e marketplaces com preço quebrado (R$14,90).
- **Promoções:** desconto ou preço promocional por período, para canais e produtos escolhidos, com expiração automática. Alerta se o preço ficar abaixo do mínimo.
- **Painel de produtos com margem abaixo do mínimo**, atualizado a cada compra registrada.
- **Lucro por hora de impressora:** indicador por produto (lucro ÷ horas de máquina), exibido na calculadora e nos relatórios. Mostra quais produtos ocupam a máquina por muito tempo rendendo pouco.
- **Impostos:** campo de percentual de imposto sobre o faturamento, por regime, que entra no preço quando vocês estiverem formalizados.
- **Simulação de reajuste:** ver o impacto de uma mudança de custo (ex.: "filamento +10%") nas margens de todos os produtos antes de alterar preços.
- **Regra de cálculo de letreiros:** preço por altura e por quantidade de letras, para o orçamento rápido de letreiros de nome.
- **Saída da calculadora:** novo produto, atualização de produto existente ou orçamento.

### 5.7 Vendas, clientes e canais

- **Clientes:** cadastro mínimo criado automaticamente no primeiro orçamento. Campos: nome, WhatsApp, @ do Instagram, cidade e endereço (só quando há entrega), tipo (consumidor, revendedor, consignatário), histórico de pedidos, total gasto e data comemorativa opcional (lembrete de recompra).
- **Venda rápida (celular):** produto, quantidade e pagamento, com baixa no estoque de casa.
- **Modo feira:** estoque levado, vendas no evento, devolução do que sobrou e resultado descontando os custos da feira.
- **Pagamentos:** Pix e dinheiro hoje; cartão e link de pagamento parcelado no futuro (intermediador sem mensalidade). Cada forma tem sua taxa. **Decisão pendente:** quem paga os juros do parcelamento.
- **Pix copia e cola gerado pelo sistema:** código Pix com valor e identificação do pedido, no padrão aberto do Banco Central (BR Code), sem intermediador e sem custo. Usado no sinal, no saldo do pedido e no acerto de consignado. Mostrar também o QR code.
- **Marketplaces:** registro manual dos pedidos por enquanto.
- **Revendedores:** tipo de cliente com acesso ao preço de atacado.
- **Ocorrências:** troca, quebra ou erro ligados ao pedido, com o custo da reimpressão.
- **Leilão no Instagram:**
  1. Criar o leilão: produto, lance inicial, incremento mínimo, data e hora de encerramento, link do post.
  2. Lance inicial protegido pelo preço mínimo calculado.
  3. No encerramento, registrar vencedor e valor, mais o 2º colocado como reserva.
  4. Prazo de pagamento (ex.: 24h). Se não houver pagamento, sugerir passar ao 2º colocado, com mensagem pronta.
  5. Gera venda com canal "Instagram – Leilão".
  6. Relatório de quanto os leilões renderam em relação ao preço normal.
  - A leitura automática de comentários fica fora do escopo, porque existe outro projeto do usuário que trata do Instagram.

### 5.8 Consignado

**Modelo de dados alvo: centrado na loja.** O modelo atual (centrado no envio) exige uma conferência por envio e não permite devolução isolada. O novo modelo mantém um **saldo por modelo em cada loja**, alimentado por movimentações independentes (envio, reposição, retirada/devolução, conferência, conferência remota, perda, ajuste). A conferência é da loja, não do envio. Os dados atuais são convertidos em movimentações históricas. Detalhes e plano de migração na skill `regras-consignado`. As telas devem ser refeitas para serem mais práticas e intuitivas.

**Lojas:** cadastro com frequência de visita (meta mensal; hoje cerca de 2 meses) e lista de visitas próximas e atrasadas na tela inicial.

**Comissão flexível.** Formatos:
- percentual do preço;
- valor fixo por unidade vendida;
- valor fixo por período.

Níveis, valendo sempre o **mais específico**: padrão geral (30%) → por loja → por produto ou tipo dentro da loja.

**Preço por loja:** tabela padrão por tipo de produto (ex.: placa R$8, articulado R$12), com exceções por loja. **Geração de etiquetas** com o preço da loja e um QR code opcional do Instagram.

**Mudança de preço com data de vigência:**
- Pode acontecer numa conferência ou num acordo sem visita.
- Num acordo sem visita, o sistema pede uma **conferência remota** (o lojista informa a contagem).
- Sem contagem, vale uma regra padrão configurável (sugestão: preço novo para o período em aberto).

**A comissão acompanha o preço:** no percentual, o preço cai e a comissão cai junto. Na comissão fixa, o sistema alerta que a redução sai inteira da parte de vocês.

**Promoções no consignado:** comissão calculada sobre o preço efetivamente praticado.

**Movimentações:**
- Envio de modelos novos.
- Reposição.
- Retirada (volta ao estoque de casa).
- Conferência: contagem **por modelo**, numa tela com foto e botões +/−, já preenchida com o saldo esperado e utilizável no celular enquanto se assiste ao vídeo. O vídeo não é guardado.
- Cálculo: saldo anterior + enviados − retirados − contados = vendidos.

**Perdas e quebras:** registradas com motivo. Vocês arcam com elas, então não são cobradas da loja, mas entram como custo no lucro da loja.

**Acerto em dois modos**, configurados por loja:
- **A, cliente paga a vocês:** o acerto mostra o valor a pagar à loja (comissão). Opcionalmente, lançar os Pix recebidos entre visitas para comparar com as vendas apuradas.
- **B, cliente paga à loja:** o acerto mostra o valor a receber da loja.
- Status pendente ou quitado. Saldos em aberto acumulam para a próxima visita.

**Documentos com identidade visual:**
- **Romaneio** de envio, reposição ou retirada: itens, quantidades, preços, total em valor de venda, condições de comissão e **aceite** do lojista (assinatura no celular ou link).
- **Relatório de conferência/acerto:** vendido, enviado, retornado ao estoque, situação atual, valor bruto, comissão e valor do acerto.
- Enviados como PDF ou link pelo WhatsApp.

**Indicadores:**
- lucro real por loja (descontando perdas);
- faturamento e comissão por período, com evolução mensal;
- modelos mais vendidos, no geral e por loja;
- taxa de venda (vendidos ÷ enviados);
- giro médio;
- produtos parados há mais de X dias, com sugestão de troca ou retirada;
- sugestão de mix entre lojas;
- perdas por loja;
- valor parado nas lojas (a custo e a preço de venda);
- saldos em aberto;
- comparação do consignado com outros canais.

Não incluir custo de deslocamento.

**Implantação:** antes do primeiro acerto no sistema novo, fazer uma **conferência inicial** em cada loja, que serve de saldo de partida.

**Encerramento de parceria:** fluxo de retirada total + acerto final + arquivamento da loja, com o histórico preservado.

**Aviso de visita ao lojista:** mensagem pronta lembrando a data da próxima conferência, gerada a partir da frequência da loja.

**Termo de consignação (opcional):** modelo de documento com as regras da parceria (prazo de acerto, comissão, responsabilidade por perdas, encerramento), gerado com os dados da loja para quem quiser formalizar.

**Prospecção:**
- Página "Seja um revendedor" no site, com os produtos visíveis no catálogo de consignado, explicação do funcionamento, "comissão a combinar" e formulário de interesse.
- Lista de prospecção com os status novo, em conversa, visita marcada, parceiro, sem interesse. Ao virar parceiro, o cadastro da loja é criado a partir do contato.

### 5.9 Financeiro e relatórios

**Lançamentos:**
- Toda venda, compra e acerto indica a conta/caixa de origem ou destino.
- **Despesas fixas:** cadastro opcional, começando vazio, com sugestões de despesas comuns no primeiro uso e lançamento mensal por confirmação. A energia das impressoras já está no custo dos produtos e **não deve ser lançada de novo**.
- **Reinvestimento:** o lucro é reinvestido (não há retiradas hoje), então o sistema mostra quanto virou equipamento e estoque. A função de retirada existe, mas discreta.

**Dashboard financeiro**, em ordem de importância:
1. Cards do mês: faturamento, lucro, margem e saldo em conta, comparados ao mês anterior.
2. A receber (sinais, saldos, acertos) e a pagar (comissões, parcelas de cartão).
3. Gráfico de 12 meses: faturamento x lucro.
4. Resultado por canal.
5. Resultado por categoria e produtos mais lucrativos.
6. Ticket médio e número de pedidos.
7. Investimentos e retorno de cada impressora.
8. Alertas: margem baixa, estoque crítico, pedidos atrasados, visitas atrasadas, produtos parados.

**Outros recursos:**
- **Formalização:** acompanhamento do faturamento acumulado no ano em relação ao limite do regime, e relatório mensal de receitas.
- **Exportação:** todos os relatórios e listagens em Excel/CSV, e PDF onde fizer sentido.
- **Fechamento mensal em PDF:** baixa prioridade.

### 5.10 Geradores de produtos (OpenSCAD)

Uso **interno** da empresa. A arquitetura deve permitir abrir os geradores a clientes no futuro, mas isso não está no escopo. Referência de experiência: o editor do site Mafagrafos.

**Armazenamento: híbrido com versões.**
- `geradores`: nome, categoria, descrição, miniatura, link de tutorial em vídeo, status.
- `gerador_versoes`: código .scad, manifesto (grupos de parâmetros, peças de saída com suas cores, instruções de impressão, suporte a lote) e status **rascunho** ou **publicada**. Salvar nunca sobrescreve: cria uma versão nova.
- **Recursos** (fontes, SVGs de base, STLs de base) no Supabase Storage.
- **Cada item de pedido ou produto guarda a versão do gerador e os parâmetros usados**, para gerar exatamente a mesma peça no futuro (ex.: repetir a lembrancinha no ano seguinte).
- **Exportar e importar gerador** como pacote .zip (código + recursos + manifesto), para backup, migração entre o ambiente de testes e o real, e eventual compartilhamento futuro.
- Os geradores iniciais nascem no repositório como dados iniciais (seed) e depois evoluem pela interface.

**Funcionamento interno, tudo no navegador e gratuito:**
1. **Preparação em JavaScript:** vetorização de imagem (PNG/JPG/WebP → SVG), geração de QR code, emojis, lista de nomes do lote.
2. **OpenSCAD em WebAssembly** rodando num Web Worker (a interface não trava), com a biblioteca BOSL2 disponível.
3. **Finalização em JavaScript:** montagem de um **3MF já separado por cor** (cada parte atribuída a um filamento), distribuição do lote pelas mesas conforme a capacidade da impressora e vínculo com o pedido.

**Editor de geradores:** tela com editor de código (componente web do tipo Monaco ou CodeMirror) e prévia ao lado, teste de parâmetros e botão de publicar versão.

**Formulário automático** a partir dos parâmetros do Customizer do OpenSCAD (ex.: `diametro = 50; // [30:80]`), com:
- grupos recolhíveis (ex.: Anel, Cores, Ajustes de texto, Espessura);
- slider + campo numérico, mínimo e máximo, unidade e frase de ajuda;
- botão **"Gerar prévia"** (em vez de recalcular a cada tecla).

**Validação do SVG e da geometria:** avisar sobre detalhes menores que a largura do bico (0,4 mm), contornos abertos e texto não convertido em curvas. No QR code e no Pix, exibir o aviso "confira com o aplicativo do banco antes de imprimir".

**Geradores iniciais:**
- **Carimbo de doce:** base fixa + arte em relevo, com **espelhamento automático** da arte.
- **Cortador de doce:** parede de corte a partir do contorno (offset), borda de apoio, espessuras parametrizadas.
- **Letreiros:** texto com fontes de licença livre e ícone SVG opcional.
- **Genérico:** qualquer .scad com parâmetros, respeitando a licença de scripts de terceiros.

**Recursos a refinar (referências do Mafagrafos):**
- **Geração em lote:** colar uma lista de nomes (ou importar planilha) e gerar todos, com um arquivo completo e um por nome.
- **Atalhos nos campos de texto:** `+` quebra a linha; emojis no início ou no fim viram relevo.
- **Multicor por camadas** (base, meio e topo com contorno deslocado).
- **Paleta de cores = filamentos em estoque**, com aviso se a cor estiver acabando, além do hex livre.
- **Fontes curadas** num menu.
- **Configuração salva no pedido**, para reabrir e ajustar.
- **Instruções de impressão por gerador** (bico, camada, preenchimento, suporte, material, dicas).
- **Arquivos complementares** de saída (ex.: placa + suporte + suporte com furo).
- **Tolerâncias por impressora** (folga de encaixe de ímã, furo de argola), usadas como valores padrão dos geradores.
- **Tutorial em vídeo ou passo a passo** por gerador, para treinar o ajudante.

**Ferramentas utilitárias** (submódulo do mesmo espaço):
- Conversor de imagem para SVG (vetorização no navegador), para logos recebidas como imagem pelo WhatsApp.
- Gerador de QR code (PNG/SVG): Instagram, Wi-Fi, cardápio, Pix.
- Arquivos de teste e calibração (tolerância, encaixe), ligados às tolerâncias por impressora.

**Observação para o futuro:** se os geradores forem abertos a clientes, o código .scad roda no navegador do cliente e fica visível. Para proteger o código ao vendê-los, a geração teria que acontecer num servidor, com custo.

### 5.11 Visualizador 3D

- Feito com three.js no navegador. Abre STL e 3MF arrastados da pasta local, **sem upload**.
- Girar e aproximar, trocar a cor do material.
- **Presets visuais:** fundo (branco, azul da marca, escuro), iluminação (estúdio, suave, brilhante, dramática) e câmera (isométrica, isométrica de cima, frente, topo, lateral). Com eles, todos os renders do catálogo ficam padronizados.
- Botão **"capturar imagem"** (PNG), que pode ser salvo como foto do tipo *render* no produto ou anexado a um orçamento para aprovação.
- Reutilizado nos geradores, na calculadora e, no futuro, no site.

### 5.12 Arquivos e armazenamento

- **Biblioteca de modelos (100+ GB):** fica no computador e é sincronizada entre os computadores com **Syncthing** (gratuito, sem limite, sem nuvem). A esposa sincroniza tudo; o ajudante, só uma subpasta de "ativos". A sincronização ocorre quando os computadores estão ligados ao mesmo tempo.
- **Backup da biblioteca:** HD externo, porque sincronização não é backup.
- **No sistema:** o produto guarda o caminho na biblioteca e o link de origem. Downloads do MakerWorld podem ser baixados de novo; os arquivos próprios são os que exigem cuidado.
- **Supabase Storage:** só fotos de catálogo e renders, comprimidos.

### 5.13 Notificações

- No sistema e por **push no celular** (Web Push do PWA, gratuito; no iPhone exige o app instalado na tela inicial).
- **Resumo diário** via agendamento diário (cron da Vercel), por push e opcionalmente por e-mail (camada gratuita de algum serviço de envio).
- **Bot do Telegram** opcional para alertas num grupo (criado pelo BotFather; envio com uma chamada HTTP).
- **Sem integração com WhatsApp:** a API oficial é paga, e as bibliotecas não oficiais violam os termos e podem banir o número.
- **Preferências por usuário:** cada pessoa escolhe quais alertas recebe e define um horário silencioso.
- **Calendário de entregas no Google Agenda:** link de calendário (iCal) gratuito, só de leitura, com as entregas e as visitas de consignado.

### 5.14 Site de vendas e portal do consignatário

**Site (Vitrine):**
- **Prioridade máxima: layout mobile.** A Vitrine é desenhada e avaliada primeiro no celular (390px); o desktop é adaptação.
- Template, layout e microinterações próprios (skill `design-vitrine`). Antes do site completo, **amostras** de três direções (neo-brutalismo divertido, retropop, formas orgânicas) para o usuário escolher. Precisa ser coringa para todas as datas do ano.
- **Seções com capas divisórias** (estrutura semelhante à Shopee): cada seção é uma coleção (ocasião, data ou categoria) com uma arte de abertura cadastrada como dado (título, subtítulo, arte, tema), seguida dos produtos. Temas sazonais aplicados como "pele" (tokens trocáveis), sem mudar a base.
- Catálogo com filtros por categoria, ocasião e tema, mostrando só os produtos marcados como visíveis no site.
- Carrinho que **finaliza pelo WhatsApp** (gera mensagem pronta com os itens). Checkout com pagamento fica para depois.
- Varejo com preços visíveis e selo de atacado ("consulte condições").
- Página "Seja um revendedor" (5.8).
- Visualizador 3D de produtos como diferencial.
- **Prévia ao compartilhar** (Open Graph): foto, nome e preço aparecem quando o link de um produto é enviado no WhatsApp ou no Instagram.
- **SEO básico:** URLs amigáveis, sitemap, títulos e descrições.
- **Estatísticas de visita** com ferramenta gratuita (produtos mais vistos, origem das visitas).
- **Domínio próprio** (.com.br, custo anual baixo no Registro.br): provavelmente o único custo inevitável do projeto.

**Portal do consignatário:**
- **Primeira versão:** situação atual (estoque na loja por modelo, com foto e preço), histórico de visitas, envios e acertos com relatórios para baixar, valor em aberto e próxima visita prevista. Aproveita a página atual "produtos em consignação por estabelecimento".
- **Depois:** botão "pedir reposição" (gera ordem interna), catálogo para escolher modelos novos e conferência remota feita pelo lojista.
- **Acesso do lojista sem e-mail:** cada loja recebe um **link exclusivo** (com um código secreto e difícil de adivinhar), enviado por WhatsApp. O portal é só de leitura e mostra apenas os dados daquela loja. Um **PIN** opcional de 4 a 6 dígitos pode ser pedido ao abrir. O link pode ser **revogado e gerado de novo** a qualquer momento (ex.: ao encerrar a parceria ou se o link vazar). Nenhum dado do lojista é enviado ou exigido por e-mail.

---

## 6. Rascunho do modelo de dados (entidades principais)

- `impressoras`, `materiais` (tipo, cor, marca, custo médio/kg), `carreteis` (status: fechado, aberto, acabou)
- `insumos` (classe: controlado ou consumo geral), `embalagens_padrao_canal`
- `categorias`, `tags` (tipo: ocasião ou tema)
- `produtos` → `variacoes` → `componentes_impressos` (material, gramas, tempo) → `configuracoes_mesa` (por tipo de impressora)
- `produto_insumos` (ficha técnica), `produto_etapas_manuais`, `produto_fotos` (real, render, referência), `kits` (composição)
- `precos` (por canal, com vigência), `promocoes` (período, canais, produtos), `faixas_atacado`
- `canais` (taxas, faixas, arredondamento)
- `clientes`, `orcamentos`, `pedidos` → `pedido_itens` → `mesas` (impressora, status, falhas)
- `estoque_movimentos` (entrada, saída, ajuste, excedente de mesa), `compras` (tipo: insumo, investimento, despesa)
- `lojas` (modo de acerto, frequência), `regras_comissao` (formato e nível), `precos_loja` (vigência)
- `consignado_movimentos` (envio, reposição, retirada, conferência, conferência remota), `consignado_itens`, `acertos`, `perdas`, `prospeccao`
- `contas`, `lancamentos_financeiros`, `despesas_fixas`
- `leiloes` (vencedor, reserva, prazo)
- `geradores` → `gerador_versoes` (código .scad, manifesto, status), `gerador_recursos` (fontes, SVGs e STLs de base), `geracoes` (versão + parâmetros usados, ligada a produto ou item de pedido)
- `tolerancias_impressora` (folgas de encaixe por impressora), `biblioteca_elementos` (SVGs, fontes)
- `produtos_relacionados`, `log_alteracoes`, `lixeira`
- `usuarios_perfis` (administrador, operador, consignatário ligado a uma loja)

Dados sensíveis (custos, margens, financeiro) em tabelas ou views com RLS só para administradores.

---

## 7. Design e identidade visual

- **Marca:** Imprimimos 3D, paleta azul e branco.
- **Estilo do sistema:** neutro e preciso, na linha do shadcn/ui (canvas `#f5f5f5`, cards brancos com borda fina, raios 18/24px, fonte Geist), com o **azul `#1E56D6`** como única cor de marca. Fluido e com animações curtas (Motion).
- Refatoração visual total do sistema, tela a tela, usando a skill de design e o Impeccable (`critique` e `audit` para diagnóstico, `polish` e `animate` para acabamento). Decisões registradas em `docs/design-decisoes.md`.
- **Dois templates diferentes:**
  - **Sistema interno:** intuitivo, organizado, foco em produtividade.
  - **Site de vendas:** alegre, moderno e interativo, com animações, sem perder a funcionalidade.
- Sistema e portal: skill `design-sistema`. Vitrine: skill `design-vitrine` (template, layout e microinterações próprios; direção visual em fase de amostras).
- Documentos (romaneio, relatórios, etiquetas) seguem a identidade do sistema.

---

## 8. Fora do escopo agora (backlog)

- Metas financeiras.
- FAQ e prazo estimado no site (quando o site estiver no ar).
- Validade do orçamento e desconto máximo por perfil.
- Itens de 5.2 não incluídos: receita de impressão estruturada e notas de produção (hoje ficam na descrição), versão do arquivo do modelo, ativação sazonal, cor genérica.
- Coleções curadas no site (vitrines montadas à mão, como no Mafagrafos).
- Novos produtos e nichos observados: chaveiro NFC (tag NFC como insumo + etapa "gravar NFC"), bottons, letra grande (texturizada, floral, com borda para resina epóxi), string art, plaquinhas de colorir, rolo texturizado, moldes de termoformagem, marcadores de página.
- Abrir os geradores para clientes ou vender arquivos gerados como linha de receita.
- Integração com SuperFrete.
- Integração com Instagram (há outro projeto para isso).
- Integração com WhatsApp por API.
- Recursos de IA: leitura de print de compra, geração de descrições, sugestão de respostas. Avaliar opções com camada gratuita.
- Sincronização automática com marketplaces.
- Nota fiscal (depende da formalização).
- Checkout com pagamento no site.
- App nativo.

---

## 9. Fases de implementação

1. **Base + calculadora:** ambiente de testes e testes automatizados, requisitos transversais (5.0), perfis e RLS, configurações (5.1), catálogo com SKU e status (5.2), materiais, impressoras, insumos, canais, nova calculadora (5.6) com leitura de .3mf/.gcode e visualizador 3D (5.11).
2. **Consignado completo (5.8):** incluindo romaneio, relatórios, etiquetas e conferência inicial.
3. **Produção (5.5):** ideias, orçamentos, pedidos, kanban, calendário, capacidade e mensagens prontas. Substitui o Trello.
4. **Geradores e ferramentas utilitárias (5.10).**
5. **Estoque, compras e financeiro (5.3, 5.4, 5.9)**, mais vendas rápidas, feira e leilão (5.7).
6. **Site de vendas e portal do consignatário (5.14).**
7. **Integrações restantes e IA**, conforme o backlog.

---

## 10. Pontos em aberto

- Quem paga os juros do parcelamento quando o cartão for ativado.
- Valores de taxa do Mercado Livre e faixas atualizadas da Shopee.
- Regra padrão para mudança de preço no consignado sem conferência (sugestão: preço novo).
- Formalização: confirmar com um contador se a venda de produtos pode ser feita no CNPJ atual e qual será o regime.
- Paleta e fontes finais: confirmar a proposta da skill de design.
- Financeiro (5.9), a decidir:
  - **Transferências entre contas:** registrar movimentação de dinheiro entre contas (ex.: depositar o dinheiro em espécie no banco), que não é receita nem despesa.
  - **Conciliação:** comparar periodicamente o saldo do sistema com o saldo real do banco e registrar ajustes.
  - **DRE simplificado:** relatório de receita − custos − despesas = resultado, no formato pedido por contadores.
- Geradores (5.10): os requisitos serão refinados pelo usuário mais adiante.

---

## 11. Glossário

- **SKU:** código curto e único de cada produto ou variação, gerado automaticamente.
- **Markup ("lucro %"):** percentual sobre o custo. 300% = preço igual a 4× o custo.
- **Mesa/placa:** uma impressão completa na impressora, que pode conter várias unidades.
- **Configuração de mesa:** combinação de unidades, tempo e gramas para um produto numa impressora.
- **Purga:** filamento descartado nas trocas de cor.
- **Conferência:** contagem dos produtos na loja consignatária.
- **Acerto:** fechamento financeiro após uma conferência.
- **Romaneio:** documento que lista o que foi entregue ou retirado de uma loja.
- **Render:** imagem gerada a partir do modelo 3D, antes da foto real.
