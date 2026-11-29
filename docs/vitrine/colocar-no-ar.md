# Pôr a Vitrine no ar — o caminho inteiro

O que existe hoje, o que falta e em que ordem fazer. Nada aqui foi aplicado em
produção: a migration está escrita, não rodada.

## O que já está pronto

| Peça | Onde | Situação |
|---|---|---|
| O site | `apps/vitrine/src/app/(loja)/` | Funciona, lendo `src/dados/produtos.json` |
| A identidade | `apps/vitrine/src/app/loja.css` + skill `design-vitrine` | Escolhida e implementada |
| A área de montagem | `/vitrine` no sistema | Escrita; **depende da migration 025** |
| O banco | `supabase/migrations/025_vitrine.sql` | **Não aplicada** |
| As views públicas | dentro da 025 | Criadas pela migration, ainda não existem |
| A ligação site ↔ banco | — | **Falta fazer** (ver passo 6) |

## 1. Aplicar a migration

No SQL Editor do Supabase, o arquivo inteiro de
`supabase/migrations/025_vitrine.sql`, de uma vez. É aditiva: nenhuma coluna ou
tabela em uso é removida, e o código que já está no ar continua funcionando com
ela aplicada.

Ela semeia, para quem já tem produtos, as onze categorias e as dezenove tags dos
requisitos (5.2) — sem isso a primeira tela abre vazia e exige trinta cadastros
à mão antes de qualquer coisa aparecer.

Depois de rodar, confira que as views existem:

```sql
select table_name from information_schema.views
 where table_schema = 'public'
   and table_name in ('catalogo_publico','secoes_publicas','categorias_publicas','tags_publicas');
```

Esperado: quatro linhas.

## 2. Configurar a loja

`/vitrine/config`: endereço (vira o `loja_slug`), WhatsApp **com DDI e DDD, só
números**, Instagram. Salve — e **não publique ainda**.

## 3. Marcar os produtos

`/vitrine/produtos`. O interruptor da linha põe o produto no site; o lápis abre o
resto. Por produto, o que importa:

- **Quando chega** — pronta entrega, em produção ou sob encomenda. É a primeira
  pergunta de quem compra peça impressa, e aparece no cartão.
- **Categoria** — sem ela o produto não entra nos atalhos da home.
- **Descrição para o cliente** — é texto diferente da descrição interna, que fala
  de material e bico.
- **Prazo** e **medidas** — como o cliente lê: "sai hoje", "6 x 2,5 cm".
- **Tags** de ocasião e tema — são os filtros do catálogo.

A aba "A completar" mostra só os produtos que estão no site e têm algo faltando.

> **Produto sem preço de varejo não aparece no site**, mesmo marcado. A view
> pública o descarta de propósito: mostrar "R$ 0,00" é pior do que não aparecer.
> O preço se cadastra em Produtos → Preços, numa faixa de quantidade mínima 1.

## 4. Montar a home

`/vitrine`: cada seção é uma capa (título, subtítulo, chamada, tema da época) com
produtos escolhidos à mão, na ordem do carrossel. A chamada abre o catálogo já
filtrado, e o filtro é configurado na própria seção.

Uma seção sem produtos não aparece no site.

## 5. Publicar

`/vitrine/config` → "Pôr no ar". Antes disso as views públicas não devolvem nada,
mesmo com tudo cadastrado — é o que permite montar com calma.

## 6. Ligar o site no banco (o que ainda falta de código)

Hoje `apps/vitrine/src/dados/loja.ts` lê um JSON local. Para ler o banco:

1. `@supabase/supabase-js` em `apps/vitrine`, **só com a chave anônima**. Nunca a
   `service_role` — a Vitrine é um site público.
2. Trocar as constantes `produtos`, `secoes`, `categorias`, `ocasioes` e
   `temasProduto` por leituras das quatro views, filtrando por `loja_slug`.
3. **Não mexer em nada abaixo disso.** `buscar`, `filtrar`, `ordenar`,
   `contagemPorOpcao` e `preco` são funções puras sobre as mesmas estruturas, e
   continuam idênticas. É por isso que elas estão separadas.
4. `WHATSAPP` passa a vir do `vitrine_config`.
5. As composições de SVG (`Peca`) continuam como *fallback* de produto sem foto e
   como skeleton de carregamento.

## 7. Vercel

A Vitrine é um projeto novo, com **Root Directory `apps/vitrine`** e só duas
variáveis: a URL do Supabase e a chave anônima. Não compartilha nada com o
projeto do sistema.

Lembre que o projeto atual da Vercel só precisa mudar de Root Directory quando o
sistema for movido para `apps/sistema` — hoje ele continua na raiz, e por isso
nada precisa mudar lá para mesclar o que existe.

## O que fica para depois

- Fotos reais no lugar das composições de linha.
- Visualizador 3D, sitemap e estatísticas de visita (requisitos 5.14).
- Domínio próprio no Registro.br.
- Multi-loja: as views públicas filtram por `loja_slug`, mas hoje há um workspace
  só. Se outra loja entrar, confira se a Vitrine está mesmo passando o `loja_slug`
  em toda leitura.
