#!/usr/bin/env node
/**
 * Lê a planilha de filamentos e escreve o SQL de importação.
 *
 *   node scripts/importar-filamentos.mjs > supabase/consultas/importar_filamentos.sql
 *
 * A planilha é `docs/referencias/filamentos-planilha-base.xlsx`, que é o que o
 * usuário usa hoje. O SQL gerado insere os rolos, as compras a caminho e os
 * rolos acabados **uma vez só**, em cima das listas que a migration 026 já
 * semeou (tipos, grupos, tons e marcas).
 *
 * Sem dependência nenhuma: um .xlsx é um zip de XML, e tanto o zip quanto o
 * XML são lidos aqui. Acrescentar uma biblioteca ao projeto por causa de uma
 * importação que roda uma vez seria caro para sempre.
 *
 * Se a planilha mudar antes da importação, rode de novo — o SQL é derivado,
 * não escrito à mão.
 */

import { readFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";

const PLANILHA = "docs/referencias/filamentos-planilha-base.xlsx";

/* ------------------------------------------------------------------ zip --- */

/**
 * Extrai os arquivos de um zip. Lê o diretório central (no fim do arquivo),
 * e de cada entrada pula o cabeçalho local para chegar aos bytes.
 */
function lerZip(buffer) {
	// Fim do diretório central: assinatura 0x06054b50, nos últimos ~64 KB.
	let fim = -1;
	for (let i = buffer.length - 22; i >= 0 && i > buffer.length - 65558; i--) {
		if (buffer.readUInt32LE(i) === 0x06054b50) {
			fim = i;
			break;
		}
	}
	if (fim < 0) throw new Error("não parece um .xlsx (zip sem diretório central)");

	const total = buffer.readUInt16LE(fim + 10);
	let p = buffer.readUInt32LE(fim + 16);
	const arquivos = new Map();

	for (let n = 0; n < total; n++) {
		if (buffer.readUInt32LE(p) !== 0x02014b50) throw new Error("entrada corrompida");
		const metodo = buffer.readUInt16LE(p + 10);
		const tamComprimido = buffer.readUInt32LE(p + 20);
		const tamNome = buffer.readUInt16LE(p + 28);
		const tamExtra = buffer.readUInt16LE(p + 30);
		const tamComentario = buffer.readUInt16LE(p + 32);
		const offsetLocal = buffer.readUInt32LE(p + 42);
		const nome = buffer.toString("utf8", p + 46, p + 46 + tamNome);

		// O cabeçalho local tem tamanhos próprios de nome e extra.
		const nomeLocal = buffer.readUInt16LE(offsetLocal + 26);
		const extraLocal = buffer.readUInt16LE(offsetLocal + 28);
		const inicio = offsetLocal + 30 + nomeLocal + extraLocal;
		const bruto = buffer.subarray(inicio, inicio + tamComprimido);

		arquivos.set(nome, metodo === 0 ? bruto : inflateRawSync(bruto));
		p += 46 + tamNome + tamExtra + tamComentario;
	}

	return arquivos;
}

/* ------------------------------------------------------------------ xml --- */

function destext(s) {
	return s
		.replace(/<[^>]+>/g, "")
		.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
		.replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
		.replace(/&lt;/g, "<")
		.replace(/&gt;/g, ">")
		.replace(/&quot;/g, '"')
		.replace(/&apos;/g, "'")
		.replace(/&amp;/g, "&")
		.trim();
}

function indiceColuna(ref) {
	let n = 0;
	for (const c of ref.replace(/\d+/g, "")) n = n * 26 + (c.charCodeAt(0) - 64);
	return n - 1;
}

/** Devolve as linhas da aba como vetores de valor (texto, número ou null). */
function lerAba(xmlBuffer, compartilhadas) {
	const xml = xmlBuffer.toString("utf8");
	const linhas = [];
	for (const linha of xml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
		const celulas = [];
		for (const c of linha[1].matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
			const ref = /r="([A-Z]+\d+)"/.exec(c[1])?.[1];
			if (!ref) continue;
			const tipo = /t="([^"]+)"/.exec(c[1])?.[1];
			const corpo = c[2] ?? "";
			const v = /<v>([\s\S]*?)<\/v>/.exec(corpo)?.[1];
			let valor = null;
			if (tipo === "inlineStr") valor = destext(corpo);
			else if (tipo === "s") valor = compartilhadas[Number(v)] ?? null;
			else if (tipo === "str") valor = destext(v ?? "");
			else if (v !== undefined) valor = Number(v);
			celulas[indiceColuna(ref)] = valor;
		}
		linhas.push([...celulas].map(v => (v === undefined ? null : v)));
	}
	return linhas;
}

/** Serial do Excel (base 1900) → `YYYY-MM-DD`. */
function dataISO(serial) {
	if (typeof serial !== "number" || serial < 10000) return null;
	return new Date((serial - 25569) * 86400000).toISOString().slice(0, 10);
}

/* --------------------------------------------------------------- leitura --- */

const zip = lerZip(readFileSync(PLANILHA));

const compartilhadas = zip.has("xl/sharedStrings.xml")
	? [...zip.get("xl/sharedStrings.xml").toString("utf8").matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m =>
			destext(m[1]),
		)
	: [];

const wb = zip.get("xl/workbook.xml").toString("utf8");
const rels = zip.get("xl/_rels/workbook.xml.rels").toString("utf8");
/**
 * Id e Target saem de cada `<Relationship>` separadamente, e não de um padrão
 * com os dois em ordem: a ordem dos atributos no XML não é garantida, e aqui
 * ela é justamente Type, Target, Id.
 */
const alvoPorId = new Map(
	[...rels.matchAll(/<Relationship\b([^>]*)\/?>/g)]
		.map(m => [/Id="([^"]+)"/.exec(m[1])?.[1], /Target="([^"]+)"/.exec(m[1])?.[1]])
		.filter(([id, alvo]) => id && alvo),
);
const abas = new Map(
	[...wb.matchAll(/<sheet\b([^>]*)\/?>/g)]
		.map(m => {
			const nome = /name="([^"]+)"/.exec(m[1])?.[1];
			const id = /r:id="([^"]+)"/.exec(m[1])?.[1] ?? /\bid="([^"]+)"/.exec(m[1])?.[1];
			const alvo = id ? alvoPorId.get(id) : undefined;
			return nome && alvo ? [destext(nome), `xl/${alvo.replace(/^\/?xl\//, "")}`] : null;
		})
		.filter(Boolean),
);

function aba(nome) {
	const caminho = abas.get(nome);
	if (!caminho || !zip.has(caminho)) throw new Error(`aba "${nome}" não encontrada`);
	return lerAba(zip.get(caminho), compartilhadas);
}

const estoque = aba("Estoque completo")
	.slice(1)
	.filter(l => typeof l[0] === "number")
	.map(l => ({ numero: l[0], tipo: l[1], tom: l[3], marca: l[4], gramas: l[5] }));

const linhasCompras = aba("Compras");
const iCompras = linhasCompras.findIndex(l => l[0] === "Data da compra");
const compras = linhasCompras
	.slice(iCompras + 1)
	.filter(l => typeof l[1] === "string" && l[1])
	.map(l => ({
		data: dataISO(l[0]),
		tipo: l[1],
		tom: l[3],
		marca: l[4],
		rolos: l[5] ?? 1,
		gramasPorRolo: l[6] ?? 1000,
		loja: typeof l[8] === "string" && l[8] ? l[8] : null,
		previsao: dataISO(l[9]),
		status: l[10] ?? "Comprado",
	}));

const linhasAcabados = aba("Acabados");
const iAcabados = linhasAcabados.findIndex(l => l[0] === "Data em que acabou");
const acabados = linhasAcabados
	.slice(iAcabados + 1)
	.filter(l => typeof l[1] === "number")
	.map(l => ({
		dataFim: dataISO(l[0]),
		numero: l[1],
		tipo: l[2],
		tom: l[4],
		marca: l[5],
		observacao: typeof l[7] === "string" && l[7] ? l[7] : null,
	}));

/* ------------------------------------------------------------------- sql --- */

const txt = v => (v === null || v === undefined || v === "" ? "NULL" : `'${String(v).replace(/'/g, "''")}'`);
const num = v => (typeof v === "number" && Number.isFinite(v) ? String(Math.round(v)) : "NULL");

const STATUS = { Comprado: "COMPRADO", Enviado: "ENVIADO", Recebido: "RECEBIDO" };

/** Os nomes viram ids por subconsulta: a importação não depende de UUID nenhum. */
const idTipo = n => `(SELECT tipo_id FROM filamento_tipo WHERE nome = ${txt(n)} AND user_id = dono)`;
/**
 * Os tons que a migration 039 renomeou: "troca de cor" queria dizer outlet
 * num e bicolor no outro. A importação procura os dois nomes, para rodar
 * antes ou depois da 039.
 */
const RENOMEADOS_039 = {
	"Laranja, troca de cor": "Laranja outlet",
	"Azul e verde, troca de cor": "Azul e verde, bicolor",
};
const umTom = n => `(SELECT tom_id FROM filamento_tom WHERE nome = ${txt(n)} AND user_id = dono)`;
const idTom = n =>
	RENOMEADOS_039[n] ? `COALESCE(${umTom(n)}, ${umTom(RENOMEADOS_039[n])})` : umTom(n);
const idMarca = n => `(SELECT marca_id FROM filamento_marca WHERE nome = ${txt(n)} AND user_id = dono)`;

const faltando = new Set();
const tonsConhecidos = new Set();
for (const r of [...estoque, ...compras, ...acabados]) {
	if (r.tom) tonsConhecidos.add(r.tom);
	if (!r.marca) faltando.add("marca em branco");
}

const linhas = [];
linhas.push(`-- Gerado por scripts/importar-filamentos.mjs a partir de`);
linhas.push(`-- ${PLANILHA}. NÃO EDITE À MÃO: rode o script de novo.`);
linhas.push(`--`);
linhas.push(`-- ${estoque.length} rolos em estoque · ${compras.length} compras a caminho · ${acabados.length} acabados.`);
linhas.push(`--`);
linhas.push(`-- Roda UMA VEZ, depois da migration 026. É protegido: se já houver`);
linhas.push(`-- rolo cadastrado, não faz nada — rodar duas vezes não duplica.`);
linhas.push(`--`);
linhas.push(`-- Marca e tom são resolvidos por nome, contra o que a 026 semeou. Um nome`);
linhas.push(`-- que não exista lá entra como NULL e o INSERT falha na hora, em vez de`);
linhas.push(`-- gravar um rolo sem cor.`);
linhas.push("");
linhas.push("DO $$");
linhas.push("DECLARE");
linhas.push("  dono UUID;");
linhas.push("BEGIN");
linhas.push("  FOR dono IN SELECT DISTINCT user_id FROM filamento_grupo_cor WHERE user_id IS NOT NULL");
linhas.push("  LOOP");
linhas.push("    IF EXISTS (SELECT 1 FROM filamento_rolo WHERE user_id = dono) THEN");
linhas.push("      RAISE NOTICE 'Workspace % já tem rolos; pulando.', dono;");
linhas.push("      CONTINUE;");
linhas.push("    END IF;");
linhas.push("");

linhas.push("    -- Rolos em estoque, com o Nº da etiqueta preservado.");
linhas.push("    INSERT INTO filamento_rolo (numero, tipo_id, tom_id, marca_id, gramas, status, user_id) VALUES");
linhas.push(
	estoque
		.map(
			r =>
				`      (${num(r.numero)}, ${idTipo(r.tipo)}, ${idTom(r.tom)}, ${idMarca(r.marca)}, ${num(r.gramas)}, 'ATIVO', dono)`,
		)
		.join(",\n") + ";",
);
linhas.push("");

if (acabados.length > 0) {
	linhas.push('    -- Rolos que já acabaram, com 0 g: acabou é acabou. O "último peso"');
	linhas.push("    -- da planilha não vem junto — ele era o erro da estimativa, não sobra.");
	linhas.push("    -- `data_fim` nulo o CHECK não aceita, e os 4 registros antigos não têm");
	linhas.push("    -- data: entram com a data da importação e a observação original.");
	linhas.push(
		"    INSERT INTO filamento_rolo (numero, tipo_id, tom_id, marca_id, gramas, status, data_fim, observacao, user_id) VALUES",
	);
	linhas.push(
		acabados
			.map(
				a =>
					`      (${num(a.numero)}, ${idTipo(a.tipo)}, ${idTom(a.tom)}, ${idMarca(a.marca)}, 0, 'ACABADO', ` +
					`COALESCE(${txt(a.dataFim)}::DATE, CURRENT_DATE), ${txt(a.observacao)}, dono)`,
			)
			.join(",\n") + ";",
	);
	linhas.push("");
}

if (compras.length > 0) {
	linhas.push("    -- Compras que ainda não chegaram.");
	linhas.push(
		"    INSERT INTO filamento_compra (data_compra, tipo_id, tom_id, marca_id, rolos, gramas_por_rolo, loja, previsao, status, user_id) VALUES",
	);
	linhas.push(
		compras
			.map(
				c =>
					`      (${txt(c.data)}::DATE, ${idTipo(c.tipo)}, ${idTom(c.tom)}, ${idMarca(c.marca)}, ${num(c.rolos)}, ` +
					`${num(c.gramasPorRolo)}, ${txt(c.loja)}, ${txt(c.previsao)}::DATE, ${txt(STATUS[c.status] ?? "COMPRADO")}, dono)`,
			)
			.join(",\n") + ";",
	);
	linhas.push("");
}

linhas.push("    RAISE NOTICE 'Importados % rolos, % acabados e % compras.', " +
	`${estoque.length}, ${acabados.length}, ${compras.length};`);
linhas.push("  END LOOP;");
linhas.push("END;");
linhas.push("$$;");
linhas.push("");

process.stdout.write(linhas.join("\n"));

if (faltando.size > 0) {
	process.stderr.write(`AVISO: ${[...faltando].join(", ")}\n`);
}
process.stderr.write(
	`Lidos: ${estoque.length} rolos, ${compras.length} compras, ${acabados.length} acabados, ` +
		`${tonsConhecidos.size} tons distintos.\n`,
);
