"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { ehIOS } from "@/modules/aviso/aparelho";
import { comoInstalar, type ComoInstalar } from "@/modules/aparelho/instalacao";

/**
 * O pedido de instalação do navegador, guardado num lugar só.
 *
 * O Chrome dispara `beforeinstallprompt` UMA vez por página, e o pedido só
 * pode ser usado uma vez. Com a barra lateral e o menu do celular ouvindo
 * cada um por conta própria, quem usasse primeiro deixaria o outro com um
 * pedido morto. E o ouvinte entra quando este arquivo carrega, não quando um
 * componente monta: o evento costuma chegar antes da hidratação.
 */

interface PedidoDeInstalacao extends Event {
	prompt: () => Promise<void>;
	userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let pedido: PedidoDeInstalacao | null = null;
const ouvintes = new Set<() => void>();

function avisar() {
	for (const o of ouvintes) o();
}

if (typeof window !== "undefined") {
	window.addEventListener("beforeinstallprompt", e => {
		e.preventDefault();
		pedido = e as PedidoDeInstalacao;
		avisar();
	});
	window.addEventListener("appinstalled", () => {
		pedido = null;
		avisar();
	});
}

function assinar(o: () => void) {
	ouvintes.add(o);
	return () => ouvintes.delete(o);
}

/**
 * O que oferecer neste aparelho, e a ação do botão. `null` até o navegador
 * ser lido — no servidor não há aparelho nenhum.
 */
export function useInstalarApp(): {
	como: ComoInstalar | null;
	instalar: () => Promise<void>;
} {
	const temPedido = useSyncExternalStore(
		assinar,
		() => pedido !== null,
		() => false,
	);
	const [fatos, setFatos] = useState<{ instalado: boolean; ehIOS: boolean } | null>(null);

	useEffect(() => {
		setFatos({
			instalado:
				globalThis.matchMedia?.("(display-mode: standalone)").matches === true ||
				(navigator as Navigator & { standalone?: boolean }).standalone === true,
			ehIOS: ehIOS(navigator.userAgent, navigator.maxTouchPoints ?? 0),
		});
	}, []);

	async function instalar() {
		if (!pedido) return;
		const atual = pedido;
		await atual.prompt();
		const { outcome } = await atual.userChoice;
		// Usado ou recusado, o pedido não vale de novo.
		pedido = null;
		avisar();
		if (outcome === "accepted") {
			setFatos(f => (f ? { ...f, instalado: true } : f));
		}
	}

	return { como: fatos ? comoInstalar({ ...fatos, temPedido }) : null, instalar };
}
