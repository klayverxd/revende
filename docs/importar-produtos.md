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
temas:
medidas: 18 cm de altura
obs: sai em 3 dias, vai montada

---

nome: Chaveiro bola de futebol
preço: 12
custo: 3
categoria: Chaveiros
temas: Times
atacado: 9 a partir de 10

---

nome: Caneca personalizada com nome
preço: 38
categoria: Utilidades e organização
ocasiões: Dia das Mães, Dia dos Professores, Aniversário
obs: personalizável, escolhe a cor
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

**Categorias** (uma por produto):

```
Chaveiros
Lembrancinhas
Letreiros
Decoração
Luminárias
Brinquedos
Miniaturas e colecionáveis
Utilidades e organização
Carimbos e cortadores
```

**Ocasiões** (quantas quiser):

```
Natal              Páscoa             Dia das Mães
Dia dos Pais       Dia dos Professores Dia das Crianças
Batizado           Primeira comunhão  Aniversário
Casamento
```

**Temas** (quantos quiser):

```
Infantil    Geek    Games    Anime
Times       Fé      Religioso    Para negócios
```

Precisando de uma categoria, ocasião ou tema que não está aí, escreva mesmo
assim e **me avise na mensagem** — a gente decide junto se vira item novo ou
se encaixa num que já existe.

---

## Duas coisas que vale saber antes de gravar

**Variações viram produtos separados, por enquanto.** "Árvore de Natal modelo
1, 2 e 3" são três blocos. O sistema vai ganhar variações de produto mais
para a frente; para que dê para juntar depois sem retrabalho, **nomeie sempre
no mesmo padrão**: `Nome base — variação`, com o travessão.

```
nome: Árvore de Natal — modelo 1
nome: Árvore de Natal — modelo 2
```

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

> **Depende da migration `025`**, que ainda não foi aplicada: é ela que cria
> categorias, ocasiões e temas. Preço e nome entram sem ela; a classificação,
> não. O mais simples é aplicar a `025` antes da carga e fazer tudo de uma vez.
