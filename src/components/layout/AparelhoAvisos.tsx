"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, useToast } from "@/components/ui";
import { inscreverAparelho, removerAparelho } from "@/app/(app)/avisos/actions";
import {
	chaveParaBytes,
	ehIOS,
	nomeDoAparelho,
	situacaoDoAparelho,
	type FatosDoAparelho,
	type SituacaoDoAparelho,
} from "@/modules/aviso/aparelho";

/**
 * O rodapé do sininho: este aparelho recebe aviso? Se não, por quê, e o
 * que fazer.
 *
 * Só aparece o botão quando ele funciona. Nas outras situações vai a frase
 * que diz o caminho — principalmente no iPhone, onde o aviso existe mas só
 * com o sistema na Tela de Início, e um botão que não faz nada ensinaria a
 * desistir.
 */

const CHAVE = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

async function lerFatos(): Promise<{
	fatos: FatosDoAparelho;
	inscricao: PushSubscription | null;
}> {
	const temServiceWorker = "serviceWorker" in navigator;
	const temPush = "PushManager" in globalThis;
	const temNotificacao = "Notification" in globalThis;
	const registro = temServiceWorker
		? await navigator.serviceWorker.getRegistration().catch(() => undefined)
		: undefined;
	const inscricao =
		registro && temPush ? await registro.pushManager.getSubscription().catch(() => null) : null;
	const instalado =
		globalThis.matchMedia?.("(display-mode: standalone)").matches === true ||
		(navigator as Navigator & { standalone?: boolean }).standalone === true;

	return {
		inscricao,
		fatos: {
			temChave: CHAVE.length > 0,
			temServiceWorker,
			temPush,
			temNotificacao,
			ehIOS: ehIOS(navigator.userAgent, navigator.maxTouchPoints ?? 0),
			instalado,
			registrado: Boolean(registro),
			permissao: temNotificacao ? Notification.permission : "default",
			inscrito: Boolean(inscricao),
		},
	};
}

function mesmaChave(a: ArrayBuffer, b: Uint8Array): boolean {
	const x = new Uint8Array(a);
	return x.length === b.length && x.every((v, i) => v === b[i]);
}

async function enviar(inscricao: PushSubscription) {
	const json = inscricao.toJSON();
	await inscreverAparelho({
		endpoint: json.endpoint ?? inscricao.endpoint,
		p256dh: json.keys?.p256dh ?? "",
		auth: json.keys?.auth ?? "",
		aparelho: nomeDoAparelho(navigator.userAgent, navigator.maxTouchPoints ?? 0),
	});
}

let sincronizado = false;

/**
 * Uma vez por carregamento: se este navegador já recebe aviso, confirma no
 * servidor que ele é de QUEM ESTÁ LOGADO AGORA.
 *
 * Sem isto, num computador da casa em que os dois usam o sistema, o aviso
 * de um continuaria chegando no navegador depois de o outro entrar.
 */
export async function sincronizarEsteAparelho() {
	if (sincronizado || !CHAVE) return;
	sincronizado = true;
	try {
		const { fatos, inscricao } = await lerFatos();
		if (inscricao && fatos.permissao === "granted") await enviar(inscricao);
	} catch {
		// Arrumação: se falhar, tenta de novo no próximo carregamento.
		sincronizado = false;
	}
}

const FRASES: Record<Exclude<SituacaoDoAparelho, "ligado" | "desligado">, string> = {
	"sem-chave":
		"Os avisos no aparelho ainda não foram configurados. Por enquanto, eles aparecem só aqui.",
	"sem-suporte": "Este navegador não recebe avisos fora do sistema. Eles continuam aparecendo aqui.",
	"instalar-no-iphone":
		"No iPhone, os avisos só chegam com o sistema na Tela de Início: toque em Compartilhar, depois em Adicionar à Tela de Início, e abra por lá.",
	"so-no-site-publicado":
		"Os avisos no aparelho funcionam no site publicado. Aqui, eles ficam só nesta lista.",
	bloqueado:
		"Os avisos estão bloqueados neste navegador. Para liberar, toque no cadeado ao lado do endereço e permita as notificações.",
};

export default function AparelhoAvisos() {
	const [situacao, setSituacao] = useState<SituacaoDoAparelho | null>(null);
	const [ocupado, setOcupado] = useState(false);
	const { showToast } = useToast();

	const ler = useCallback(async () => {
		const { fatos } = await lerFatos();
		setSituacao(situacaoDoAparelho(fatos));
	}, []);

	useEffect(() => {
		void ler();
	}, [ler]);

	async function ativar() {
		setOcupado(true);
		try {
			// Precisa vir do toque: o navegador só pergunta em resposta a um gesto.
			const permissao = await Notification.requestPermission();
			if (permissao !== "granted") return;

			const registro = await navigator.serviceWorker.getRegistration();
			if (!registro) return;

			const chave = chaveParaBytes(CHAVE);
			let inscricao = await registro.pushManager.getSubscription();
			// Inscrição feita com outra chave (a chave do site foi trocada) não
			// recebe mais nada: refaz.
			const chaveAntiga = inscricao?.options.applicationServerKey;
			if (inscricao && chaveAntiga && !mesmaChave(chaveAntiga, chave)) {
				await inscricao.unsubscribe();
				inscricao = null;
			}
			inscricao ??= await registro.pushManager.subscribe({
				userVisibleOnly: true,
				applicationServerKey: chave,
			});

			await enviar(inscricao);
			showToast("Avisos ativados neste aparelho", "success");
		} catch {
			showToast("Não foi possível ativar os avisos neste aparelho", "error");
		} finally {
			setOcupado(false);
			await ler();
		}
	}

	async function desligar() {
		setOcupado(true);
		try {
			const registro = await navigator.serviceWorker.getRegistration();
			const inscricao = await registro?.pushManager.getSubscription();
			if (inscricao) {
				await removerAparelho(inscricao.endpoint);
				await inscricao.unsubscribe();
			}
			showToast("Avisos desligados neste aparelho", "success");
		} catch {
			showToast("Não foi possível desligar os avisos neste aparelho", "error");
		} finally {
			setOcupado(false);
			await ler();
		}
	}

	if (situacao === null) return null;

	return (
		<div className="flex flex-col gap-2 border-t border-hairline bg-canvas px-4 py-3">
			{situacao === "ligado" ? (
				<div className="flex items-center justify-between gap-3">
					<p className="flex items-center gap-2 text-xs text-ink-soft">
						<span aria-hidden className="size-1.5 shrink-0 rounded-full bg-success" />
						Este aparelho recebe os avisos, mesmo com o sistema fechado.
					</p>
					<button
						type="button"
						onClick={desligar}
						disabled={ocupado}
						className="shrink-0 cursor-pointer text-xs text-mid-gray hover:text-ink disabled:opacity-50"
					>
						Desligar
					</button>
				</div>
			) : situacao === "desligado" ? (
				<>
					<p className="text-xs text-mid-gray">
						Receba os avisos neste aparelho, mesmo com o sistema fechado.
					</p>
					<Button size="sm" onClick={ativar} disabled={ocupado} className="self-start">
						{ocupado ? "Ativando…" : "Ativar neste aparelho"}
					</Button>
				</>
			) : (
				<p className="text-xs leading-relaxed text-mid-gray">{FRASES[situacao]}</p>
			)}
		</div>
	);
}
