"use client";

import { useState, useActionState } from "react";
import Link from "next/link";
import { Button, Input } from "@/components/ui";
import { registerAction } from "./actions";
import { createClient as createBrowserClient } from "@/lib/supabase/client";

const initialState = { error: "" };

/** Erro do formulário: vermelho só aqui, que é o caso que ele serve. */
function Erro({ children }: { readonly children: React.ReactNode }) {
	return (
		<p role="alert" className="rounded-nested bg-danger/10 px-3 py-2 text-sm text-danger">
			{children}
		</p>
	);
}

/** O logotipo do Google mantém as cores dele — é marca de terceiro. */
function LogoGoogle() {
	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			viewBox="0 0 48 48"
			className="size-4"
			aria-hidden="true"
		>
			<path
				fill="#FFC107"
				d="M43.611 20.083H42V20H24v8h11.303C33.659 32.657 29.24 36 24 36c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.27 4 24 4 12.954 4 4 12.954 4 24s8.954 20 20 20 20-8.954 20-20c0-1.341-.138-2.65-.389-3.917Z"
			/>
			<path
				fill="#FF3D00"
				d="M6.306 14.691 12.88 19.51C14.66 15.108 18.969 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.27 4 24 4c-7.682 0-14.417 4.337-17.694 10.691Z"
			/>
			<path
				fill="#4CAF50"
				d="M24 44c5.168 0 9.86-1.977 13.409-5.193l-6.19-5.238C29.146 35.091 26.715 36 24 36c-5.219 0-9.624-3.33-11.292-7.957l-6.525 5.025C9.418 39.556 16.227 44 24 44Z"
			/>
			<path
				fill="#1976D2"
				d="M43.611 20.083H42V20H24v8h11.303c-.786 2.216-2.213 4.137-4.084 5.569l.003-.001 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917Z"
			/>
		</svg>
	);
}

export default function RegisterPage() {
	const [state, formAction, pending] = useActionState(
		registerAction,
		initialState
	);
	const [oauthPending, setOauthPending] = useState(false);
	const [oauthError, setOauthError] = useState("");

	async function handleGoogleRegister() {
		setOauthPending(true);
		setOauthError("");
		const supabase = createBrowserClient();
		const { error } = await supabase.auth.signInWithOAuth({
			provider: "google",
			options: { redirectTo: `${globalThis.location.origin}/auth/callback` },
		});
		if (error) {
			setOauthError("Não foi possível continuar com Google. Tente novamente.");
			setOauthPending(false);
		}
	}

	return (
		<div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
			<div className="w-full max-w-sm">
				<div className="rounded-card border border-hairline bg-paper p-6 shadow-card sm:p-8">
					<div className="mb-8 text-center">
						<h1 className="text-2xl font-semibold tracking-tight text-ink">Imprimimos 3D</h1>
						<p className="mt-1 text-sm text-mid-gray">Criar nova conta</p>
					</div>

					<Button
						variant="outline"
						size="lg"
						className="w-full"
						onClick={handleGoogleRegister}
						disabled={oauthPending || pending}
					>
						<LogoGoogle />
						{oauthPending ? "Redirecionando…" : "Continuar com Google"}
					</Button>

					<div className="my-5 flex items-center gap-3" aria-hidden>
						<div className="h-px flex-1 bg-hairline" />
						<span className="text-xs text-mid-gray">ou</span>
						<div className="h-px flex-1 bg-hairline" />
					</div>

					{oauthError && (
						<div className="mb-4">
							<Erro>{oauthError}</Erro>
						</div>
					)}

					<form action={formAction} className="flex flex-col gap-4">
						<Input
							id="nome"
							name="nome"
							label="Nome"
							type="text"
							autoComplete="name"
							required
							placeholder="Seu nome"
						/>

						<Input
							id="email"
							name="email"
							label="E-mail"
							type="email"
							autoComplete="email"
							required
							placeholder="seu@email.com"
						/>

						<Input
							id="password"
							name="password"
							label="Senha"
							type="password"
							autoComplete="new-password"
							required
							minLength={6}
							placeholder="Mínimo 6 caracteres"
						/>

						{state.error && <Erro>{state.error}</Erro>}

						<Button type="submit" size="lg" className="mt-1 w-full" loading={pending}>
							{pending ? "Criando conta…" : "Criar conta"}
						</Button>
					</form>

					<p className="mt-6 text-center text-sm text-mid-gray">
						Já tem conta?{" "}
						<Link href="/login" className="font-medium text-accent hover:underline">
							Entrar
						</Link>
					</p>
				</div>
			</div>
		</div>
	);
}
