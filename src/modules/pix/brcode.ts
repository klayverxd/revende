/**
 * Pix copia e cola — o BR Code do Banco Central, montado aqui.
 *
 * Não há intermediador nem API: o "copia e cola" é só um texto no formato
 * EMV®QRCPS, com campos de tamanho declarado e um CRC no fim. Qualquer app de
 * banco lê. É por isso que isto cabe num módulo puro e não precisa de
 * integração nenhuma.
 *
 * O formato é `ID + tamanho em 2 dígitos + valor`, repetido. Um tamanho
 * errado em qualquer campo invalida o código inteiro — e o app do banco só
 * diz "QR inválido", sem dizer onde. Daí os testes.
 *
 * Não importa Supabase, React nem Next.
 */

/** Um campo EMV: id de 2 dígitos, tamanho de 2 dígitos, valor. */
function campo(id: string, valor: string): string {
	const tamanho = valor.length.toString().padStart(2, "0");
	return `${id}${tamanho}${valor}`;
}

/**
 * Tira acento, cedilha e tudo que não for ASCII imprimível.
 *
 * O padrão aceita só um subconjunto, e um "ç" no nome do beneficiário é
 * suficiente para o app recusar o código.
 */
function limpar(texto: string, max: number): string {
	return texto
		.normalize("NFD")
		.replaceAll(/[̀-ͯ]/g, "")
		.replaceAll(/[^ -~]/g, "")
		.trim()
		.slice(0, max);
}

/**
 * CRC16/CCITT-FALSE, polinômio 0x1021, valor inicial 0xFFFF.
 *
 * Calculado sobre o payload inteiro JÁ COM `6304` no fim — o próprio
 * marcador do CRC entra na conta. Esquecer isso gera um código que parece
 * certo e não passa.
 */
export function crc16(payload: string): string {
	let crc = 0xff_ff;
	for (let i = 0; i < payload.length; i++) {
		crc ^= payload.charCodeAt(i) << 8;
		for (let bit = 0; bit < 8; bit++) {
			crc = crc & 0x80_00 ? ((crc << 1) ^ 0x10_21) & 0xff_ff : (crc << 1) & 0xff_ff;
		}
	}
	return crc.toString(16).toUpperCase().padStart(4, "0");
}

export interface DadosPix {
	/** CPF, CNPJ, e-mail, telefone ou chave aleatória. */
	readonly chave: string;
	readonly nome: string;
	readonly cidade: string;
	/** Em reais. Omitido ou zero gera um código de valor livre. */
	readonly valor?: number;
	/** Identificador da transação; sem ele vai `***`, que é o padrão. */
	readonly referencia?: string;
}

const GUI_PIX = "br.gov.bcb.pix";

/**
 * O texto do copia e cola.
 *
 * A referência aceita só letras e números: é o campo que o banco devolve na
 * conciliação, e um hífen basta para alguns apps recusarem.
 */
export function gerarPixCopiaECola(dados: DadosPix): string {
	const chave = limpar(dados.chave, 77);
	const nome = limpar(dados.nome, 25) || "RECEBEDOR";
	const cidade = limpar(dados.cidade, 15) || "BRASIL";
	const referencia =
		limpar(dados.referencia ?? "", 25).replaceAll(/[^A-Za-z0-9]/g, "") || "***";

	const merchant = campo("00", GUI_PIX) + campo("01", chave);

	let payload =
		campo("00", "01") + // formato
		campo("26", merchant) +
		campo("52", "0000") + // categoria do comerciante: não informada
		campo("53", "986"); // BRL

	if (dados.valor !== undefined && dados.valor > 0) {
		payload += campo("54", dados.valor.toFixed(2));
	}

	payload +=
		campo("58", "BR") +
		campo("59", nome.toUpperCase()) +
		campo("60", cidade.toUpperCase()) +
		campo("62", campo("05", referencia));

	// O marcador do CRC entra no cálculo, e por isso é concatenado antes.
	const comMarcador = `${payload}6304`;
	return comMarcador + crc16(comMarcador);
}

/** Confere o CRC de um código recebido — útil para testar o que geramos. */
export function pixValido(codigo: string): boolean {
	if (codigo.length < 8) return false;
	const corpo = codigo.slice(0, -4);
	if (!corpo.endsWith("6304")) return false;
	return crc16(corpo) === codigo.slice(-4).toUpperCase();
}
