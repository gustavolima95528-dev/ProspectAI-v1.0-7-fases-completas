'use client'

import { useDroppable } from '@dnd-kit/core'
import type { Lead, Interacao, Etapa } from '@/lib/types'
import { LeadCard } from './lead-card'
import { cn } from '@/lib/utils'

const ETAPA_CORES: Record<Etapa, string> = {
  Pesquisado: 'border-gray-600',
  Abordado: 'border-blue-600',
  Respondeu: 'border-purple-600',
  'Em negociação': 'border-yellow-600',
  Fechado: 'border-green-600',
  'Sem resposta': 'border-orange-600',
  Descartado: 'border-red-800',
}

interface KanbanColumnProps {
  etapa: Etapa
  leads: Lead[]
  interacoesPorLead: Record<string, Interacao[]>
}

export function KanbanColumn({ etapa, leads, interacoesPorLead }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: etapa })

  return (
    <div className="flex flex-col w-64 shrink-0">
      <div className={cn('flex items-center justify-between mb-2 pb-2 border-b', ETAPA_CORES[etapa])}>
        <span className="text-sm font-semibold text-gray-200">{etapa}</span>
        <span className="text-xs text-gray-500 bg-gray-800 px-1.5 py-0.5 rounded">
          {leads.length}
        </span>
      </div>

      <div
        ref={setNodeRef}
        className={cn(
          'flex flex-col gap-2 flex-1 min-h-[120px] rounded-lg p-1 transition-colors',
          isOver && 'bg-gray-800/50 ring-1 ring-blue-500/50'
        )}
      >
        {leads.length === 0 ? (
          <div className="flex items-center justify-center h-20 text-xs text-gray-600 border border-dashed border-gray-700 rounded-lg">
            Vazio
          </div>
        ) : (
          leads.map((lead) => (
            <LeadCard
              key={lead.id}
              lead={lead}
              interacoes={interacoesPorLead[lead.id] ?? []}
            />
          ))
        )}
      </div>
    </div>
  )
}
