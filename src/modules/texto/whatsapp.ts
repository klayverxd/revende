/**
 * Formatação de números para texto que vai para o WhatsApp.
 *
 * **Parece duplicar `@/lib/format` e não duplica.** `fmtBRL` existe para a
 * tela, e um dia pode ganhar um espaço fino, um cifrão alinhado ou qualquer
 * coisa que faça sentido em HTML. Estas strings vão para dentro do WhatsApp,
 * onde caractere invisível vira quadradinho no celular de alguém. São dois
 * destinos diferentes, e amarrar um ao outro faria a mensagem quebrar por um
 * ajuste de layout.
 *
 * Mora aqui, e não dentro de um módulo, porque já são duas mensagens — o
 * orçamento entre os dois donos (`@/modules/custo/orcamento`) e os valores
 * para o cliente (`@/modules/pedido/mensagem`) — e uma terceira cópia de
 * `brl` seria a que fica para trás quando as outras mudarem.
 */

/** `R$ 1.234,56`. Negativo sai com o sinal antes do cifrão. */
export function brl(v: number): string {
	const n = Math.abs(v).toFixed(2).replace(".", ",");
	const [inteiro, centavos] = n.split(",");
	const comPonto = inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
	return `${v < 0 ? "-" : ""}R$ ${comPonto},${centavos}`;
}

export function pct(v: number): string {
	const arredondado = Math.round(v * 10) / 10;
	return `${String(arredondado).replace(".", ",")}%`;
}

/** Número com vírgula e sem zero à toa: 70 vira "70", 70,5 continua "70,5". */
export function num(v: number): string {
	const arredondado = Math.round(v * 100) / 100;
	return String(arredondado).replace(".", ",");
}

/** `4h33`, `45min`, `2h` — do jeito que se fala, não `4:33:00`. */
export function tempo(horas: number): string {
	const total = Math.round(horas * 60);
	const h = Math.floor(total / 60);
	const m = total % 60;
	if (h === 0) return `${m}min`;
	return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, "0")}`;
}
