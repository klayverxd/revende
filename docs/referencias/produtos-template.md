# Template de produtos — como preencher

Arquivo: [`produtos-template.csv`](produtos-template.csv)

Abra no Excel ou no Google Sheets, apague as sete linhas de exemplo (ou use-as
de modelo) e preencha. Quando estiver pronto, me mande de volta: eu escrevo o
importador que transforma isto em `modelo`, `modelo_preco`, `modelo_tag` e nos
campos de vitrine, e rodo primeiro num banco de teste.

**Separador: ponto e vírgula (`;`).** É o que o Excel em português usa por
padrão — com vírgula ele joga a linha toda numa célula só. O arquivo tem BOM
UTF-8, então acento abre certo no Windows; se salvar de volta, mantenha
**UTF-8**, senão "Presépio" vira "PresÃ©pio".

**Listas dentro de uma célula** (ocasiões, temas, cores) também usam `;`.
No Excel isso convive bem com o separador de colunas porque o campo inteiro
fica entre aspas — não tire as aspas na mão.

---

## As colunas

| Coluna | O que é | Obrigatório |
|---|---|---|
| `codigo` | O código interno da peça (`NAT-001`). Se deixar em branco, o sistema gera. | não |
| `nome` | O nome que o cliente lê. | **sim** |
| `categoria` | Uma só, da lista abaixo. É o que vira menu no site. | **sim** |
| `forma` | Qual desenho de linha representa a peça enquanto não há foto. Lista abaixo. | **sim** |
| `disponibilidade` | `PRONTA_ENTREGA`, `EM_PRODUCAO` ou `SOB_ENCOMENDA`. | **sim** |
| `preco` | Preço de venda no site. Vírgula decimal: `69,90`. | **sim** |
| `preco_de` | Preço antigo, só quando é promoção — é ele que aparece riscado. | não |
| `custo_producao` | O que a peça custa para fazer. **Não aparece no site**; é o que faz o lucro do pedido ser verdade. | não |
| `prazo` | Em palavras, como o cliente lê: "sai hoje", "2 a 4 dias". | não |
| `medidas` | "6 x 2,5 cm". | não |
| `personalizavel` | `sim` / `nao` — leva nome, data ou logo. | **sim** |
| `atacado` | `sim` / `nao` — entra na tabela de revenda. | **sim** |
| `destaque` | `sim` / `nao` — aparece em "os que mais saem". | **sim** |
| `no_site` | `sim` / `nao`. **Comece com `nao`** no que ainda não quer publicar: o produto entra no sistema e só vai ao ar quando você disser. | **sim** |
| `ocasioes` | Zero ou mais, separadas por `;`. Viram filtro no catálogo. | não |
| `temas` | Zero ou mais, separados por `;`. | não |
| `cores` | `Nome #hex`, separados por `;`. **O nome e o hex, os dois** — a bolinha é desenhada com o hex, mas a mensagem do WhatsApp precisa dizer "Azul". | não |
| `descricao_site` | Uma ou duas frases para quem compra. | **sim** |
| `descricao_interna` | Material, placas, tempo, o que lembrar na hora de imprimir. **Nunca aparece no site.** | não |

---

## Valores aceitos

**categoria** — `chaveiros`, `lembrancinhas`, `letreiros`, `decoracao`,
`luminarias`, `brinquedos`, `miniaturas`, `religioso`, `utilidades`,
`cozinha`.

**ocasioes** — `natal`, `pascoa`, `maes`, `pais`, `professores`, `criancas`,
`batizado`, `comunhao`, `aniversario`, `casamento`.

**temas** — `infantil`, `geek`, `games`, `anime`, `times`, `fe`, `negocios`.

**forma** (o desenho que representa a peça) — `anjo`, `articulado`, `arvore`,
`bola`, `caixa`, `carimbo`, `chaveiro`, `coelho`, `copo`, `cubo`, `dragao`,
`estrela`, `letreiro`, `lua`, `medalha`, `miniatura`, `polvo`, `presepio`,
`quadro`, `terco`, `vaso`.

**disponibilidade** — e repare que **não existe "esgotado"**: o que acabou
volta a ser impresso, o que muda é o prazo.

| Valor | O cliente lê | Quando usar |
|---|---|---|
| `PRONTA_ENTREGA` | Pronta entrega | Já está impresso e embalado aqui. |
| `EM_PRODUCAO` | Em produção | Está na impressora agora. |
| `SOB_ENCOMENDA` | Sob encomenda | Só começa depois do pedido. |

---

## Precisa de uma categoria, ocasião, tema ou forma que não está na lista?

Escreva o valor novo na célula mesmo assim e me avise. Categoria, ocasião e
tema eu crio no banco; **forma é desenho**, então ou aponto para a mais
parecida ou desenho a nova — me diga a peça e eu resolvo.

## O que não vai neste arquivo

- **Fotos.** Entram depois, pelo sistema, uma por produto. Enquanto não houver
  foto, o site mostra o desenho de linha da coluna `forma`.
- **Faixas de atacado** (quantidade → preço). São por produto e vêm numa
  segunda rodada, quando as faixas estiverem decididas.
- **Estoque.** Quem controla é a produção; o site não mostra quantidade.
