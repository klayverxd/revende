import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

/**
 * O cookie de sessão é HOST-ONLY, e precisa continuar sendo.
 *
 * Repassamos `options` do Supabase como vêm, e nelas não há `domain`. Sem
 * `domain`, o navegador prende o cookie ao host exato que o criou — hoje o
 * endereço da Vercel, amanhã `app.imprimimos3d.com.br`.
 *
 * **Nunca acrescente `domain: '.imprimimos3d.com.br'` aqui.** Parece uma
 * conveniência ("assim o login vale no site todo") e é um vazamento: a
 * Vitrine roda no mesmo domínio-pai, é pública e usa a chave anônima — ela
 * passaria a receber o cookie de sessão de administrador em toda
 * requisição, inclusive em cada imagem e cada arquivo estático. Login
 * compartilhado entre os dois apps, se um dia for preciso, se faz por fluxo
 * de autenticação, não por escopo de cookie.
 */

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Durante render de Server Component — o proxy.ts gerencia o refresh
          }
        },
      },
    }
  )
}
