'use client'

import { useDraggable } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { useRouter } from 'next/navigation'
import type { Lead, Interacao } from '@/lib/types'
import { CANAL_CORES } from '@/components/sidebar'
import { cn } from '@/lib/utils'

interface LeadCardProps {
  lead: Lead
  interacoes: Interacao[]
}

function scoreBadgeClass(score: number) {
  if (score >= 80) return 'bg-green-900 text-green-300 border-green-700'
  if (score >= 50) return 'bg-yellow-900 text-yellow-300 border-yellow-700'
  return 'bg-red-900 text-red-300 border-red-700'
}

function toqueAtual(interacoes: Interacao[]): string | null {
  const hoje = new Date().toISOString().split('T')[0]
  const pendentes = interacoes
    .filter((i) => i.status === 'pendente' || i.status === 'atrasado')
    .sort((a, b) => a.data_programada.localeCompare(b.data_programada))

  if (pendentes.length === 0) return null

  const TOQUE_LABEL: Record<number, string> = { 1: 'D1', 2: 'D2', 3: 'D3', 4: 'D5', 5: 'D7', 6: 'D10' }
  const proximo = pendentes[0]
  const label = TOQUE_LABEL[proximo.toque_numero] ?? `T${proximo.toque_numero}`

  if (proximo.data_programada <= hoje) return label
  return label
}

export function LeadCard({ lead, interacoes }: LeadCardProps) {
  const router = useRouter()
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: lead.id })

  const style = { transform: CSS.Translate.toString(transform) }
  const canalCor = lead.canal_principal
    ? CANAL_CORES[lead.canal_principal]
    : '#6B7280'
  const toque = toqueAtual(interacoes)

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={cn(
        'bg-gray-800 border border-gray-700 rounded-lg p-3 cursor-grab active:cursor-grabbing select-none',
        isDragging && 'opacity-50 ring-2 ring-blue-500'
      )}
      onClick={() => router.push(`/leads/${lead.id}`)}
    >
      <div className="flex items-start justify-between gap-2 mb-1">
        <span className="text-sm font-medium text-white leading-tight line-clamp-1">
          {lead.empresa || <span className="text-gray-500 italic">Sem nome</span>}
        </span>
        <span
          className={cn(
            'shrink-0 text-xs font-semibold px-1.5 py-0.5 rounded border',
            scoreBadgeClass(lead.score)
          )}
        >
          {lead.score}
        </span>
      </div>

      {lead.decisor_nome && (
        <p className="text-xs text-gray-400 line-clamp-1 mb-1">
          {lead.decisor_nome}
          {lead.decisor_cargo ? ` · ${lead.decisor_cargo}` : ''}
        </p>
      )}

      {lead.segmento && (
        <p className="text-xs text-gray-500 line-clamp-1 mb-2">{lead.segmento}</p>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: canalCor }}
          />
          <span className="text-xs text-gray-400">
            {lead.canal_principal ?? '—'}
          </span>
        </div>
        {toque && (
          <span className="text-xs font-medium text-blue-400">{toque}</span>
        )}
      </div>
    </div>
  )
}
