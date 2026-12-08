# Template para cadastrar produtos em lote

Preencha este formato com a sua transcrição, salve num arquivo de texto e me
envie. Eu transformo em SQL e insiro direto no banco — você não precisa
digitar nada no sistema. Depois, na listagem de produtos, você completa foto,
medidas e o resto.

---

## O formato

**Um bloco por produto**, separado por `---`. Cada campo numa linha, com o
rótulo na frente.

**Só `nome` e `preço` são obrigatórios.** Todo o resto é opcional: se não
souber ou não se aplicar, **apague a linha inteira** — não precisa deixar em
branco.

```
nome: Árvore de Natal — modelo 1
preço: 45
custo: 12
categoria: Decoração
ocasiões: Natal
medidas: 18 cm de altura
obs: sai em 3 dias, vai montada

---

nome: Chaveiro bola de futebol
preço: 12
custo: 3
categoria: Brindes
temas: Times
atacado: 9 a partir de 10

---

nome: Tubete para lembrancinha
preço: 6
categoria: Festa e lembrancinhas
ocasiões: Batizado, Primeira comunhão, Casamento
obs: sai com o nome impresso

---

nome: Suporte de controle do PS5
preço: 55
categoria: Geek
temas: Games
```

### Os campos

| Campo | Obrigatório | Como preencher |
|---|---|---|
| `nome` | **sim** | Como você chama a peça. É o que vai aparecer na lista. |
| `preço` | **sim** | Preço de varejo. `45`, `45,00` ou `R$ 45` — tanto faz. |
| `custo` | não | Quanto custa produzir. Se não lembrar, deixe fora: dá para calcular depois. |
| `atacado` | não | `9 a partir de 10` (preço e quantidade mínima). |
| `categoria` | não | **Uma só**, da lista abaixo. É o que a peça é. |
| `ocasiões` | não | Várias, separadas por vírgula. Quando se compra. |
| `temas` | não | Vários, separados por vírgula. Sobre o que a peça fala. |
| `medidas` | não | Texto livre: `18 cm de altura`, `10 × 6 cm`. |
| `site` | não | `não` se esta peça **não** deve ir para o site. O padrão é sim. |
| `obs` | não | Qualquer coisa solta. Eu guardo na descrição e você ajusta depois. |

### Listas para usar

Use **exatamente** estes nomes — se escrever um que não existe, eu pergunto
antes de inserir em vez de criar um parecido.

**Categorias** — uma por produto. São os **nichos**, e viram o menu do site:

| Categoria | O que entra |
|---|---|
| `Decoração` | vasos, bandejas, potes, porta-incenso, kits |
| `Geek` | suporte de controle, suporte de fone, miniaturas, articulados, porta-lápis, decorativos |
| `Pet` | comedouros, plaquinhas, porta-petiscos |
| `Confeitaria` | cortadores, carimbos, marcadores, ejetores |
| `Festa e lembrancinhas` | lembrancinhas, tubetes, porta-aliança |
| `Religioso` | pias, imagens |
| `Brindes` | chaveiros, porta-celular, porta-latas |

**O tipo da peça vai no NOME, não num campo.** `Vaso canelado`, `Bandeja
redonda`, `Suporte de controle do PS5`. A busca procura no nome, então o tipo
fica encontrável sem virar estrutura — e quando um nicho crescer a ponto de
precisar de submenu, a informação já está lá.

**Quando o produto cabe em dois nichos, vale o nicho de quem compra.**
Chaveiro do Mario é `Geek`; chaveiro com o logo de uma empresa é `Brindes`.
O outro nicho você põe em `temas`, e ele continua aparecendo no filtro.

**Ocasiões** (quantas quiser) — **quando** se compra:

```
Natal              Páscoa              Dia das Mães
Dia dos Pais       Dia dos Professores Dia das Crianças
Batizado           Primeira comunhão   Casamento
Aniversário
```

Batizado, primeira comunhão e casamento são **ocasião, não categoria**. É o
que faz o mesmo tubete servir para os três sem ser cadastrado três vezes.

**Temas** (quantos quiser) — sobre o que a peça fala:

```
Infantil    Games    Anime    Times    Para negócios
```

Precisando de uma categoria, ocasião ou tema que não está aí, escreva mesmo
assim e **me avise na mensagem** — a gente decide junto se vira item novo ou
se encaixa num que já existe.

---

## Duas coisas que vale saber antes de gravar

**Variações viram produtos separados, por enquanto.** Três presépios são
três blocos. O sistema vai ganhar variações de produto mais para a frente;
para que dê para juntar depois sem retrabalho, **nomeie sempre no mesmo
padrão**: `Nome base — variação`, com o travessão.

```
nome: Presépio — Sagrada Família
nome: Presépio — completo com 11 peças
nome: Presépio — de parede
```

O padrão já trabalha hoje: na ficha do site, os produtos com o mesmo nome
base aparecem juntos em **"Outros modelos"**. A variação diz o que o cliente
vê (tamanho, quantas peças, estilo) — "modelo 2" não diz nada a ele nem à
busca. Cor não é variação: é escolhida no pedido.

**Kit é um produto próprio**, com o preço do kit e uma foto das peças
juntas: `Kit de Natal — bandeja, árvore e Sagrada Família`. As peças que
também saem avulsas continuam sendo produtos delas. Na ficha, o kit e as
peças se encontram pela ocasião (Natal) em "Veja também".

**Nenhum produto vai ao ar sozinho.** Todos entram com o site desligado, mesmo
os marcados para a vitrine — porque nenhum vai ter foto no momento da carga, e
produto sem foto no site é pior que produto nenhum. Você liga um a um, na hora
em que subir a foto.

---

## O que acontece depois que você me enviar

1. Eu gero o SQL e **mostro para você antes de rodar**, com a contagem do que
   vai entrar e a lista do que ficou em dúvida.
2. Os produtos aparecem em **Produtos**, com preço, e em **Site → Produtos**,
   com categoria e marcações.
3. Cada um mostra **o que falta para ir ao ar** — foto, descrição do site,
   medidas, prazo e disponibilidade — e dá para filtrar por "faltam dados".
4. Você completa no seu ritmo e liga o produto no site quando ele estiver
   pronto.

> A migration `025`, que cria categorias, ocasiões e temas, **foi aplicada em
> 2026-12-02**. Não falta nada do banco para esta carga.

---

## Por que não existe um nível de subcategoria

A lista de nichos tem dois níveis na cabeça (`decoração → vasos, bandejas`),
e o banco guarda só um. É de propósito, por enquanto.

Com algumas dezenas de produtos, o nicho sozinho já organiza o menu, e o tipo
da peça está no nome — `Vaso canelado` é encontrado por quem busca "vaso". Um
submenu começa a valer quando um nicho passa de uns quinze produtos e a pessoa
precisa estreitar dentro dele.

A coluna que faria isso (`vitrine_categoria.pai_id`) é anulável e aditiva:
**adiar custa uma migration de quatro linhas no dia em que fizer falta, e
decidir errado agora custa reorganizar o catálogo inteiro.** Por isso o
template coleta o tipo dentro do nome — a informação não se perde.
