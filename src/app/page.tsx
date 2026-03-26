import { supabase } from '@/lib/supabase'
import type { Lead, Interacao } from '@/lib/types'
import { ToquesHoje } from '@/components/dashboard/toques-hoje'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const hoje = new Date().toISOString().split('T')[0]

  const [{ data: leadsData }, { data: interacoesData }] = await Promise.all([
    supabase.from('leads').select('*'),
    supabase
      .from('interacoes')
      .select('*')
      .in('status', ['pendente', 'atrasado'])
      .lte('data_programada', hoje)
      .order('data_programada'),
  ])

  const leads = (leadsData as Lead[]) ?? []
  const interacoes = (interacoesData as Interacao[]) ?? []

  const leadsMap = Object.fromEntries(leads.map((l) => [l.id, l]))

  const toquesComLead = interacoes
    .filter((i) => leadsMap[i.lead_id])
    .map((i) => ({ ...i, lead: leadsMap[i.lead_id] }))

  const toquesHoje = toquesComLead.filter((t) => t.data_programada === hoje)
  const toquesAtrasados = toquesComLead.filter((t) => t.data_programada < hoje)

  const totalPendente = toquesHoje.length + toquesAtrasados.length

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            {new Date().toLocaleDateString('pt-BR', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </p>
        </div>
        {totalPendente > 0 && (
          <div className="text-right">
            <p className="text-2xl font-bold text-white">{totalPendente}</p>
            <p className="text-xs text-gray-400">toque{totalPendente !== 1 ? 's' : ''} pendente{totalPendente !== 1 ? 's' : ''}</p>
          </div>
        )}
      </div>

      <ToquesHoje hoje={toquesHoje} atrasados={toquesAtrasados} />
    </div>
  )
}
