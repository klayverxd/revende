import { QUALIDADE_WEBP, TAMANHO_MAXIMO_BYTES, medidasReduzidas } from "@/modules/produto/fotos";

/**
 * Reduz a foto no próprio navegador antes de subir: lado maior em 1200px,
 * WebP. A foto do celular tem 4 a 12 MB e 4000px; quem abre o site no 4G
 * não precisa de nada disso, e o upload fica dez vezes mais curto.
 *
 * O SAFARI NÃO ESCREVE WEBP: pedido "image/webp", ele devolve PNG. Por isso
 * o formato é conferido, e no Safari a foto sai em JPEG.
 *
 * O fundo é pintado de branco antes de desenhar: sem isso, um PNG com
 * transparência viraria JPEG com fundo preto. No site o cartão é branco, e
 * a foto com fundo branco fica igual.
 */
export async function reduzirFoto(arquivo: File): Promise<Blob> {
	let imagem: ImageBitmap;
	try {
		imagem = await createImageBitmap(arquivo);
	} catch {
		throw new Error(`"${arquivo.name}" não abriu como imagem. Use JPG, PNG ou WebP.`);
	}

	const { largura, altura } = medidasReduzidas(imagem.width, imagem.height);
	const tela = document.createElement("canvas");
	tela.width = largura;
	tela.height = altura;
	const ctx = tela.getContext("2d");
	if (!ctx) {
		imagem.close();
		throw new Error("O navegador não conseguiu preparar a foto.");
	}
	ctx.fillStyle = "#ffffff";
	ctx.fillRect(0, 0, largura, altura);
	ctx.drawImage(imagem, 0, 0, largura, altura);
	imagem.close();

	const webp = await paraArquivo(tela, "image/webp");
	const foto = webp?.type === "image/webp" ? webp : await paraArquivo(tela, "image/jpeg");
	if (!foto) throw new Error("O navegador não conseguiu preparar a foto.");
	if (foto.size > TAMANHO_MAXIMO_BYTES) {
		throw new Error(`"${arquivo.name}" ficou grande demais mesmo reduzida.`);
	}
	return foto;
}

function paraArquivo(tela: HTMLCanvasElement, tipo: string): Promise<Blob | null> {
	return new Promise(resolver => tela.toBlob(resolver, tipo, QUALIDADE_WEBP));
}
