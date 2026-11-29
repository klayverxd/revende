"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

type Tema = "claro" | "escuro";

/**
 * Troca entre o tema escuro (padrão) e o claro.
 *
 * A fonte da verdade é o atributo `data-tema` no `<html>`, que o script
 * inline do layout já aplicou antes da primeira pintura. Este componente só
 * lê o atributo depois de montar — ler o `localStorage` durante o render
 * daria HTML diferente no servidor e no cliente, e o React reclamaria de
 * hidratação.
 *
 * Até montar, mostra o ícone do tema padrão. Trocar um ícone depois de um
 * quadro não incomoda; a tela inteira piscar, sim — e é isso que o script
 * inline evita.
 */
export function BotaoTema() {
	const [tema, setTema] = useState<Tema>("escuro");

	useEffect(() => {
		const atual = document.documentElement.dataset.tema;
		if (atual === "claro" || atual === "escuro") setTema(atual);
	}, []);

	function alternar() {
		const novo: Tema = tema === "escuro" ? "claro" : "escuro";
		document.documentElement.dataset.tema = novo;
		setTema(novo);
		try {
			localStorage.setItem("tema", novo);
		} catch {
			// Armazenamento bloqueado: a troca vale só nesta aba, e tudo bem.
		}
	}

	const paraClaro = tema === "escuro";

	return (
		<button
			type="button"
			onClick={alternar}
			title={paraClaro ? "Usar o tema claro" : "Usar o tema escuro"}
			aria-label={paraClaro ? "Usar o tema claro" : "Usar o tema escuro"}
			className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-control text-mid-gray transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
		>
			{paraClaro ? <Sun className="size-4" /> : <Moon className="size-4" />}
		</button>
	);
}
