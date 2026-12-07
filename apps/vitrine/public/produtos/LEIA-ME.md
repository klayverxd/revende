# As fotos dos produtos

Pode ir colocando **agora**, antes de o site ler o banco. A foto é arquivo em
qualquer cenário: o banco guarda o *caminho* dela, nunca os bytes. Nada do que
for colocado aqui se perde quando a Vitrine passar a ler `catalogo_publico`.

## O nome do arquivo

Use o `id` do produto, que está em `src/dados/produtos.json`:

```
produtos/chaveiro-com-nome.jpg
produtos/chaveiro-com-nome-2.jpg      ← segunda foto do mesmo produto
produtos/luminaria-lua.jpg
```

O sufixo `-2`, `-3` é a ordem na ficha. A primeira é a que aparece no cartão da
listagem e é a que mais importa: é ela que decide se alguém abre o produto.

## O formato

| O quê | Valor | Por quê |
|---|---|---|
| Proporção | **quadrada (1:1)** | o cartão da grade é quadrado; foto de outra proporção é cortada no meio, e o corte automático costuma comer a peça |
| Tamanho | 1200×1200px | dá zoom na ficha sem borrar, e o Next gera as versões menores sozinho |
| Formato | `.jpg` para foto, `.png` só se precisar de fundo transparente | JPG de foto pesa uma fração do PNG |
| Peso | até ~400 kB cada | quem chega pelo Instagram está no 4G |

Não precisa converter para WebP nem redimensionar à mão: o `next/image` faz
isso no servidor e entrega o tamanho certo para cada tela.

## Como fotografar (o que mais muda o resultado)

1. **Luz de janela, nunca o flash.** Flash estoura o brilho da peça e some com
   as camadas, que são a textura que mostra que a peça é impressa.
2. **Fundo liso e claro**, sempre o mesmo. Uma cartolina serve. Fundo igual em
   todas as fotos é o que faz a grade parecer uma loja em vez de um álbum.
3. **A peça preenchendo o quadro**, com uma folga pequena em volta.
4. **Uma foto com referência de tamanho** (mão, moeda, caneta) entre as
   secundárias: "medidas" em centímetros ninguém consegue imaginar.

## Enquanto a foto não vem

O site desenha a peça em SVG — é a composição que está no ar hoje. Ela continua
existindo como reserva: produto sem foto não aparece quebrado, aparece
desenhado. Por isso dá para subir as fotos aos poucos, uma por vez, sem o site
ficar num estado ruim no meio do caminho.
