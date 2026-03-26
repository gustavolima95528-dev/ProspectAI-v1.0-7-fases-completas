import { supabase } from '@/lib/supabase'
import type { Lead, Interacao } from '@/lib/types'
import { KanbanBoard } from '@/components/leads/kanban-board'

export const dynamic = 'force-dynamic'

export default async function LeadsPage() {
  const [{ data: leads }, { data: interacoes }] = await Promise.all([
    supabase.from('leads').select('*').order('criado_em', { ascending: false }),
    supabase.from('interacoes').select('*').order('toque_numero'),
  ])

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4 shrink-0">
        <h1 className="text-2xl font-bold text-white">Leads</h1>
        <span className="text-sm text-gray-400">
          {leads?.length ?? 0} lead{(leads?.length ?? 0) !== 1 ? 's' : ''}
        </span>
      </div>

      <div className="flex-1 overflow-hidden">
        <KanbanBoard
          initialLeads={(leads as Lead[]) ?? []}
          initialInteracoes={(interacoes as Interacao[]) ?? []}
        />
      </div>
    </div>
  )
}
