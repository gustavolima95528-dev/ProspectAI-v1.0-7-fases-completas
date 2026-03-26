'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Search,
  Users,
  Upload,
  GitBranch,
  Settings,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export const CANAL_CORES: Record<string, string> = {
  Instagram: '#DB2777',
  LinkedIn: '#2563EB',
  WhatsApp: '#16A34A',
  Email: '#D97706',
  Ligação: '#7C3AED',
}

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard, showBadge: true },
  { href: '/pesquisar', label: 'Pesquisar', icon: Search },
  { href: '/leads', label: 'Leads', icon: Users },
  { href: '/importar', label: 'Importar', icon: Upload },
  { href: '/cadencia', label: 'Cadência', icon: GitBranch },
  { href: '/configuracoes', label: 'Configurações', icon: Settings },
]

export function Sidebar() {
  const pathname = usePathname()
  const [todayCount, setTodayCount] = useState<number>(0)

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0]
    supabase
      .from('interacoes')
      .select('*', { count: 'exact', head: true })
      .eq('data_programada', today)
      .eq('status', 'pendente')
      .then(({ count }) => {
        if (count !== null) setTodayCount(count)
      })
  }, [])

  return (
    <aside className="w-56 shrink-0 border-r border-gray-800 bg-gray-950 flex flex-col">
      <div className="p-4 border-b border-gray-800">
        <h1 className="text-lg font-bold text-white tracking-tight">
          Prospect<span className="text-pink-500">AI</span>
        </h1>
      </div>

      <nav className="flex-1 p-2 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                isActive
                  ? 'bg-gray-800 text-white'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="flex-1">{item.label}</span>
              {item.showBadge && todayCount > 0 && (
                <Badge
                  variant="default"
                  className="bg-pink-600 text-white text-xs px-1.5 py-0 min-w-[1.25rem] justify-center"
                >
                  {todayCount}
                </Badge>
              )}
            </Link>
          )
        })}
      </nav>

      <div className="p-4 border-t border-gray-800">
        <p className="text-xs text-gray-600">ProspectAI v0.1</p>
      </div>
    </aside>
  )
}
