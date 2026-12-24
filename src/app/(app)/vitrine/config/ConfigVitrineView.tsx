"use client";

import { useState, useTransition } from "react";
import { CircleAlert } from "lucide-react";
import { Button, Card, Input, useToast } from "@/components/ui";
import { paraSlug } from "@/modules/vitrine/estrutura";
import type { ConfigVitrine, ResumoVitrine } from "@/lib/queries/vitrine";
import { salvarConfig, type EntradaConfig } from "../actions";
import { mensagemDeErro } from "@/lib/mensagem-erro";

/**
 * A configuração da loja.
 *
 * `publicado` é um interruptor de verdade: desligado, as views públicas não
 * devolvem nada e o site fica vazio, sem precisar mexer em produto nenhum.
 * Por isso ele vem com aviso — e por isso o botão de ligar é o último da
 * tela, não o primeiro.
 */
export default function ConfigVitrineView({
	config,
	resumo,
}: {
	config: ConfigVitrine;
	resumo: ResumoVitrine;
}) {
	const { showToast } = useToast();
	const [pendente, iniciar] = useTransition();
	const [v, setV] = useState<EntradaConfig>({
		config_id: config.config_id,
		loja_slug: config.loja_slug || "imprimimos-3d",
		whatsapp: config.whatsapp ?? "",
		instagram: config.instagram ?? "",
		publicado: config.publicado,
	});

	function salvar(proximo: EntradaConfig) {
		iniciar(async () => {
			try {
				await salvarConfig(proximo);
				setV(proximo);
				showToast("Configuração salva", "success");
			} catch (e) {
				showToast(mensagemDeErro(e, "Deu erro ao salvar"), "error");
			}
		});
	}

	const faltaAlgo = resumo.visiveis === 0 || resumo.semPreco > 0;

	return (
		<div className="grid gap-6 lg:grid-cols-2">
			<Card title="Endereço e contato">
				<div className="flex flex-col gap-4">
					<Input
						label="Endereço da loja"
						required
						value={v.loja_slug}
						onChange={e => setV({ ...v, loja_slug: e.target.value })}
						hint={`Vira ${paraSlug(v.loja_slug) || "…"} na URL. Troque só antes de divulgar: links antigos param de funcionar.`}
						placeholder="imprimimos-3d"
					/>
					<Input
						label="WhatsApp que recebe os pedidos"
						value={v.whatsapp ?? ""}
						onChange={e => setV({ ...v, whatsapp: e.target.value })}
						hint="Com DDI e DDD, só números: 5527999999999."
						placeholder="5527999999999"
						inputMode="numeric"
					/>
					<Input
						label="Instagram"
						value={v.instagram ?? ""}
						onChange={e => setV({ ...v, instagram: e.target.value })}
						hint="O endereço do perfil, sem o @."
						placeholder="imprimimos3d"
					/>
					<div>
						<Button onClick={() => salvar(v)} disabled={pendente || !v.loja_slug.trim()}>
							Salvar
						</Button>
					</div>
				</div>
			</Card>

			<Card title="No ar">
				<p className="text-sm text-mid-gray">
					Enquanto a loja estiver fora do ar, o site não mostra nada — nem para quem
					tiver o link. É o jeito de montar tudo com calma antes de divulgar.
				</p>

				<dl className="mt-4 flex flex-col gap-2 text-sm">
					<div className="flex justify-between gap-4">
						<dt className="text-mid-gray">Produtos no site</dt>
						<dd className="font-medium text-ink tabular-nums">{resumo.visiveis}</dd>
					</div>
					<div className="flex justify-between gap-4">
						<dt className="text-mid-gray">Seções ativas</dt>
						<dd className="font-medium text-ink tabular-nums">{resumo.secoesAtivas}</dd>
					</div>
					<div className="flex justify-between gap-4">
						<dt className="text-mid-gray">Sem preço (sob consulta)</dt>
						<dd className="font-medium text-ink tabular-nums">{resumo.semPreco}</dd>
					</div>
				</dl>

				{faltaAlgo && (
					<p className="mt-4 flex items-start gap-2 rounded-nested bg-warning/10 p-3 text-sm text-ink">
						<CircleAlert className="mt-0.5 size-4 shrink-0 text-warning" />
						{resumo.visiveis === 0
							? "Nenhum produto está marcado para o site. Publicar agora deixaria a loja vazia."
							: `${resumo.semPreco} produto(s) marcado(s) estão sem preço: no site aparecem como sob consulta.`}
					</p>
				)}

				<div className="mt-5">
					{v.publicado ? (
						<Button
							variant="outline"
							disabled={pendente}
							onClick={() => {
								if (!confirm("Tirar a loja do ar? O site fica vazio imediatamente."))
									return;
								salvar({ ...v, publicado: false });
							}}
						>
							Tirar do ar
						</Button>
					) : (
						<Button
							disabled={pendente || !config.config_id}
							onClick={() => salvar({ ...v, publicado: true })}
						>
							Pôr no ar
						</Button>
					)}
					{!config.config_id && (
						<p className="mt-2 text-xs text-mid-gray">
							Salve o endereço primeiro.
						</p>
					)}
				</div>
			</Card>
		</div>
	);
}
