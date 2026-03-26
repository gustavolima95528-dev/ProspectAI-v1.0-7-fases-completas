'use client'

import { useState } from 'react'
import { Check } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import type { Lead, Interacao, Status } from '@/lib/types'
import { CANAL_CORES } from '@/components/sidebar'
import { cn } from '@/lib/utils'
import { toast } from '@/hooks/use-toast'
import Link from 'next/link'

const TOQUES = [1, 2, 3, 4, 5, 6]
const TOQUE_LABEL: Record<number, string> = {
  1: 'D1', 2: 'D2', 3: 'D3', 4: 'D5', 5: 'D7', 6: 'D10',
}

interface Props {
  leads: Lead[]
  interacoes: Interacao[]
}

function CelulaStatus({
  interacao,
  onMarcar,
}: {
  interacao: Interacao | undefined
  onMarcar: (id: string) => void
}) {
  const hoje = new Date().toISOString().split('T')[0]

  if (!interacao) {
    return <span className="text-gray-700 text-xs">—</span>
  }

  const atrasado = interacao.status === 'pendente' && interacao.data_programada < hoje
  const status: Status = atrasado ? 'atrasado' : interacao.status

  const classes: Record<Status, string> = {
    enviado: 'bg-green-900/40 text-green-400 border-green-800',
    pendente: interacao.data_programada === hoje
      ? 'bg-blue-900/40 text-blue-300 border-blue-800'
      : 'bg-gray-800 text-gray-500 border-gray-700',
    atrasado: 'bg-red-900/40 text-red-400 border-red-800',
    pulado: 'bg-gray-800/50 text-gray-600 border-gray-700 line-through',
  }

  const label: Record<Status, string> = {
    enviado: '✓',
    pendente: interacao.data_programada === hoje ? '●' : interacao.data_programada.slice(5).replace('-', '/'),
    atrasado: '⚠',
    pulado: '–',
  }

  const canMark =
    (status === 'pendente' || status === 'atrasado') &&
    interacao.data_programada <= hoje

  return (
    <div className="flex items-center justify-center gap-1">
      <span
        className={cn(
          'text-xs px-2 py-0.5 rounded border font-medium whitespace-nowrap',
          classes[status]
        )}
      >
        {label[status]}
      </span>
      {canMark && (
        <button
          onClick={() => onMark(interacao.id)}
          className="text-gray-600 hover:text-green-400 transition-colors"
          title="Marcar como enviado"
        >
          <Check className="w-3 h-3" />
        </button>
      )}
    </div>
  )

  function onMark(id: string) {
    onMarcar(id)
  }
}

type FiltroStatus = 'todos' | 'com_pendente' | 'atrasados'

export function GradeCadencia({ leads: initialLeads, interacoes: initialInteracoes }: Props) {
  const [interacoes, setInteracoes] = useState(initialInteracoes)
  const [filtro, setFiltro] = useState<FiltroStatus>('todos')

  const hoje = new Date().toISOString().split('T')[0]

  const intPorLead = interacoes.reduce<Record<string, Record<number, Interacao>>>(
    (acc, i) => {
      if (!acc[i.lead_id]) acc[i.lead_id] = {}
      acc[i.lead_id][i.toque_numero] = i
      return acc
    },
    {}
  )

  async function marcarEnviado(id: string) {
    await supabase
      .from('interacoes')
      .update({ status: 'enviado', data_enviada: new Date().toISOString() })
      .eq('id', id)
    setInteracoes((prev) =>
      prev.map((i) =>
        i.id === id ? { ...i, status: 'enviado', data_enviada: new Date().toISOString() } : i
      )
    )
    toast({ title: 'Toque marcado como enviado!' })
  }

  const leadsExibidos = initialLeads.filter((lead) => {
    const toques = Object.values(intPorLead[lead.id] ?? {})
    if (filtro === 'com_pendente') {
      return toques.some(
        (t) => t.status === 'pendente' && t.data_programada <= hoje
      )
    }
    if (filtro === 'atrasados') {
      return toques.some(
        (t) => t.status === 'pendente' && t.data_programada < hoje
      )
    }
    return toques.length > 0
  })

  return (
    <div>
      {/* Filtros */}
      <div className="flex gap-2 mb-4">
        {(['todos', 'com_pendente', 'atrasados'] as FiltroStatus[]).map((f) => (
          <button
            key={f}
            onClick={() => setFiltro(f)}
            className={cn(
              'text-xs px-3 py-1.5 rounded-md border transition-colors',
              filtro === f
                ? 'bg-gray-700 border-gray-500 text-white'
                : 'border-gray-700 text-gray-500 hover:text-gray-300 hover:border-gray-600'
            )}
          >
            {f === 'todos' ? 'Todos' : f === 'com_pendente' ? 'Pendentes hoje' : 'Atrasados'}
          </button>
        ))}
        <span className="ml-auto text-xs text-gray-500 self-center">
          {leadsExibidos.length} lead{leadsExibidos.length !== 1 ? 's' : ''}
        </span>
      </div>

      {leadsExibidos.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-48 text-center">
          <p className="text-gray-500">Nenhum lead com cadência ativa.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-gray-700">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-700 bg-gray-800/60">
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-400 w-52">
                  Lead
                </th>
                <th className="text-center px-2 py-2.5 text-xs font-semibold text-gray-400">
                  Canal
                </th>
                {TOQUES.map((t) => (
                  <th
                    key={t}
                    className="text-center px-3 py-2.5 text-xs font-semibold text-gray-400 w-24"
                  >
                    {TOQUE_LABEL[t]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {leadsExibidos.map((lead, idx) => {
                const canalCor = lead.canal_principal
                  ? CANAL_CORES[lead.canal_principal]
                  : '#6B7280'
                return (
                  <tr
                    key={lead.id}
                    className={cn(
                      'border-b border-gray-700/50 hover:bg-gray-800/30 transition-colors',
                      idx % 2 === 0 ? '' : 'bg-gray-900/30'
                    )}
                  >
                    <td className="px-4 py-2.5">
                      <Link
                        href={`/leads/${lead.id}`}
                        className="font-medium text-white hover:text-pink-400 transition-colors line-clamp-1 block"
                      >
                        {lead.empresa}
                      </Link>
                      {lead.decisor_nome && (
                        <p className="text-xs text-gray-500 truncate">{lead.decisor_nome}</p>
                      )}
                    </td>
                    <td className="px-2 py-2.5 text-center">
                      {lead.canal_principal ? (
                        <span
                          className="text-xs font-medium px-1.5 py-0.5 rounded"
                          style={{
                            backgroundColor: `${canalCor}22`,
                            color: canalCor,
                          }}
                        >
                          {lead.canal_principal}
                        </span>
                      ) : (
                        <span className="text-gray-700 text-xs">—</span>
                      )}
                    </td>
                    {TOQUES.map((t) => (
                      <td key={t} className="px-3 py-2.5 text-center">
                        <CelulaStatus
                          interacao={intPorLead[lead.id]?.[t]}
                          onMarcar={marcarEnviado}
                        />
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
