#!/usr/bin/env node
/**
 * Baixa os últimos Reels do Instagram para dentro do site.
 *
 * ────────────────────────────────────────────────────────────────────────────
 * O QUE ELE FAZ
 *
 *   1. pergunta à API do Instagram quais são as últimas mídias do perfil;
 *   2. fica só com vídeo e carrossel (um Reel é VIDEO);
 *   3. baixa a capa de cada um para `public/reels/`;
 *   4. reescreve `src/dados/instagram.json`.
 *
 * Depois disso é só `git add` e publicar. O site NÃO fala com o Instagram em
 * tempo de execução: nenhuma chave no navegador, nenhuma página que quebra
 * quando a API do Meta está fora do ar, nenhum pedido a outro domínio no
 * meio do carregamento. O custo dessa escolha é ter que rodar isto de vez em
 * quando — e esse é o lado certo para se pagar num site estático.
 *
 * COMO USAR
 *
 *   IG_TOKEN=<token de longa duração>  npm run reels -w apps/vitrine
 *
 * O token é de LONGA DURAÇÃO (60 dias) e sai do app da Meta, em
 * developers.facebook.com, com o produto "Instagram" ligado numa conta
 * Comercial ou de Criador. Nunca comite esse valor: ele mora no `.env.local`
 * (que o Git ignora) ou na variável de ambiente do terminal.
 *
 *   npm run reels:renovar -w apps/vitrine
 *
 * estende o token por mais 60 dias. Vale rodar junto com a atualização; um
 * token que vence é a única forma deste script parar de funcionar sozinho.
 * ────────────────────────────────────────────────────────────────────────────
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = dirname(fileURLToPath(import.meta.url));
const APP = join(AQUI, "..");
const PASTA_CAPAS = join(APP, "public", "reels");
const ARQUIVO = join(APP, "src", "dados", "instagram.json");

/** Quantos cartões a fileira mostra. Acima disso ninguém arrasta. */
const QUANTOS = 12;

const token = process.env.IG_TOKEN;
if (!token) {
	console.error(
		"Falta a variável IG_TOKEN.\n" +
			"  IG_TOKEN=<token> npm run reels -w apps/vitrine",
	);
	process.exit(1);
}

/** Nunca deixe o token aparecer numa mensagem de erro — ela vai para o log. */
function semSegredo(texto) {
	return String(texto).replaceAll(token, "<token>");
}

async function api(caminho, params) {
	const url = new URL(`https://graph.instagram.com/${caminho}`);
	for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
	url.searchParams.set("access_token", token);

	const r = await fetch(url);
	const corpo = await r.json();
	if (!r.ok) {
		throw new Error(semSegredo(corpo?.error?.message ?? `HTTP ${r.status}`));
	}
	return corpo;
}

/** Corta a legenda numa frase curta: ela vira rótulo de leitor de tela. */
function legenda(texto) {
	const limpo = (texto ?? "").replace(/\s+/g, " ").trim();
	if (limpo.length <= 110) return limpo;
	return `${limpo.slice(0, 110).replace(/\s+\S*$/, "")}…`;
}

async function baixarCapa(url, destino) {
	const r = await fetch(url);
	if (!r.ok) throw new Error(`capa: HTTP ${r.status}`);
	await writeFile(destino, Buffer.from(await r.arrayBuffer()));
}

async function principal() {
	if (process.argv.includes("--renovar")) {
		const r = await api("refresh_access_token", { grant_type: "ig_refresh_token" });
		const dias = Math.round(r.expires_in / 86400);
		console.log(`Token renovado. Vence em ${dias} dias — anote para não esquecer.`);
		return;
	}

	const eu = await api("me", { fields: "username" });

	const { data } = await api("me/media", {
		fields: "id,caption,media_type,permalink,thumbnail_url,media_url,timestamp",
		limit: "40",
	});

	/*
	 * `thumbnail_url` só existe em VIDEO. Em IMAGE e CAROUSEL_ALBUM a capa é a
	 * própria `media_url` — e o álbum entra porque "bastidor da semana" com
	 * frequência é um carrossel de fotos, não um Reel.
	 */
	const uteis = data
		.filter(m => m.media_type === "VIDEO" || m.media_type === "CAROUSEL_ALBUM")
		.slice(0, QUANTOS);

	if (uteis.length === 0) {
		console.error("A API respondeu, mas o perfil não tem vídeo nem carrossel recente.");
		process.exit(1);
	}

	await mkdir(PASTA_CAPAS, { recursive: true });

	const reels = [];
	for (const m of uteis) {
		const origem = m.thumbnail_url ?? m.media_url;
		if (!origem) continue;
		const nome = `${m.id}.jpg`;
		await baixarCapa(origem, join(PASTA_CAPAS, nome));
		reels.push({
			id: m.id,
			permalink: m.permalink,
			capa: `/reels/${nome}`,
			legenda: legenda(m.caption),
		});
		console.log(`  ✓ ${nome}`);
	}

	/*
	 * `perfil` vem do arquivo e não da API de propósito: quem edita o JSON à
	 * mão para apagar um post não pode perder o nome do perfil junto.
	 */
	const antigo = JSON.parse(await readFile(ARQUIVO, "utf8"));
	const novo = {
		perfil: eu.username ?? antigo.perfil,
		atualizado: new Date().toISOString().slice(0, 10),
		reels,
	};
	await writeFile(ARQUIVO, `${JSON.stringify(novo, null, 2)}\n`);

	console.log(`\n${reels.length} capas em public/reels/ e instagram.json reescrito.`);
	console.log("Confira a home e comite o que apareceu.");
}

principal().catch(e => {
	console.error(semSegredo(e.message));
	process.exit(1);
});
