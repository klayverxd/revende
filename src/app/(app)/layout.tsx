import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/AppShell";
import { ToastProvider } from "@/components/ui";
import { OfflineIndicator } from "@/components/layout/OfflineIndicator";
import { carregarIdentidade } from "@/lib/queries/marca";

export default async function AppLayout({
	children,
}: Readonly<{ children: React.ReactNode }>) {
	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();

	if (!user) redirect("/login");

	// Nunca estoura: sem a migration 027, devolve o nome e o lema padrão.
	const { textos, logos } = await carregarIdentidade();

	return (
		<ToastProvider>
			<AppShell
				user={user}
				logo={logos.HORIZONTAL_ESCURA ?? logos.HORIZONTAL_CLARA ?? null}
				nomeCurto={textos.nome_curto}
				lema={textos.lema}
			>
				{children}
			</AppShell>
			<OfflineIndicator />
		</ToastProvider>
	);
}
