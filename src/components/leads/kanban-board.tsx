'use client'

import { useState } from 'react'
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type { Lead, Interacao, Etapa } from '@/lib/types'
import { supabase } from '@/lib/supabase'
import { KanbanColumn } from './kanban-column'
import { LeadCard } from './lead-card'

const ETAPAS: Etapa[] = [
  'Pesquisado',
  'Abordado',
  'Respondeu',
  'Em negociação',
  'Fechado',
  'Sem resposta',
  'Descartado',
]

interface KanbanBoardProps {
  initialLeads: Lead[]
  initialInteracoes: Interacao[]
}

export function KanbanBoard({ initialLeads, initialInteracoes }: KanbanBoardProps) {
  const [leads, setLeads] = useState<Lead[]>(initialLeads)
  const [activeId, setActiveId] = useState<string | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  )

  const interacoesPorLead = initialInteracoes.reduce<Record<string, Interacao[]>>(
    (acc, i) => {
      if (!acc[i.lead_id]) acc[i.lead_id] = []
      acc[i.lead_id].push(i)
      return acc
    },
    {}
  )

  const leadsPorEtapa = ETAPAS.reduce<Record<Etapa, Lead[]>>(
    (acc, etapa) => {
      acc[etapa] = leads.filter((l) => (l.etapa ?? 'Pesquisado') === etapa)
      return acc
    },
    {} as Record<Etapa, Lead[]>
  )

  const activeLead = activeId ? leads.find((l) => l.id === activeId) : null

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    setActiveId(null)

    if (!over || active.id === over.id) return

    const novaEtapa = over.id as Etapa
    const leadId = active.id as string

    // Optimistic update
    setLeads((prev) =>
      prev.map((l) => (l.id === leadId ? { ...l, etapa: novaEtapa } : l))
    )

    await supabase
      .from('leads')
      .update({ etapa: novaEtapa })
      .eq('id', leadId)
  }

  return (
    <DndContext
      sensors={sensors}
      onDragStart={({ active }) => setActiveId(active.id as string)}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      <div className="flex gap-4 overflow-x-auto pb-4 h-full">
        {ETAPAS.map((etapa) => (
          <KanbanColumn
            key={etapa}
            etapa={etapa}
            leads={leadsPorEtapa[etapa]}
            interacoesPorLead={interacoesPorLead}
          />
        ))}
      </div>

      <DragOverlay>
        {activeLead && (
          <div className="rotate-2 opacity-90">
            <LeadCard
              lead={activeLead}
              interacoes={interacoesPorLead[activeLead.id] ?? []}
            />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}
