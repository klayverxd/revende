'use client'

import type { ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { PageHeaderProvider } from './page-header-context'
import { Sidebar } from './Sidebar'
import { BottomNav } from './BottomNav'
import { Topbar } from './Topbar'

type Props = {
  user: User
  /** Identidade carregada no servidor — a barra lateral mostra a logo. */
  logo?: { url: string; descricao: string | null } | null
  nomeCurto?: string
  lema?: string
  children: ReactNode
}

export function AppShell({ user, logo, nomeCurto, lema, children }: Props) {
  return (
    <PageHeaderProvider>
      <div className="min-h-screen bg-canvas">
        <Sidebar user={user} logo={logo} nomeCurto={nomeCurto} lema={lema} />

        {/* Main area — shifted right on desktop to clear sidebar */}
        <div className="md:pl-[196px] flex flex-col min-h-screen">
          <Topbar />
          <main className="flex-1 p-4 md:p-6 pb-24 md:pb-6">
            {children}
          </main>
        </div>

        <BottomNav />
      </div>
    </PageHeaderProvider>
  )
}
