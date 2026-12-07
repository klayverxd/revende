/**
 * A revenda — atacado e consignação para lojas — fica FECHADA no lançamento
 * (decisão do usuário em 2026-12-07).
 *
 * Fechada não quer dizer apagada. Tudo o que era de revenda continua no
 * site, só que no estado "em construção":
 *
 *   - menu e rodapé: o link fica, com o selo "em breve";
 *   - home: a chamada vira aviso, sem botão;
 *   - /revendedores: vira o aviso "em construção", fora do mapa do site e
 *     com `noindex` — o Google não guarda uma página que vai mudar;
 *   - o que PROMETIA revenda sai: a linha "temos preço de atacado" da ficha,
 *     o cartão "Quero revender" do contato e a resposta das dúvidas que
 *     mandava para a página de revendedores.
 *
 * A página completa continua escrita em `revendedores/page.tsx`. Para abrir,
 * troque para `true`: menu, rodapé, home, ficha, dúvidas, contato e mapa do
 * site voltam juntos, porque todos leem esta constante.
 *
 * O tipo `boolean` explícito é de propósito: sem ele o TypeScript estreita
 * para o literal `false` e passa a tratar o lado "aberto" como código morto.
 */
export const REVENDA_ABERTA: boolean = false;
