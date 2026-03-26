import { supabase } from '@/lib/supabase'
import type { Lead, Interacao } from '@/lib/types'
import { GradeCadencia } from '@/components/cadencia/grade-cadencia'

export const dynamic = 'force-dynamic'

export default async function CadenciaPage() {
  const [{ data: leadsData }, { data: interacoesData }] = await Promise.all([
    supabase.from('leads').select('*').order('criado_em', { ascending: false }),
    supabase.from('interacoes').select('*').order('toque_numero'),
  ])

  const leads = (leadsData as Lead[]) ?? []
  const interacoes = (interacoesData as Interacao[]) ?? []

  // Só exibir leads que têm interações cadastradas
  const leadsComCadencia = leads.filter((l) =>
    interacoes.some((i) => i.lead_id === l.id)
  )

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4 shrink-0">
        <h1 className="text-2xl font-bold text-white">Cadência</h1>
        <span className="text-sm text-gray-400">
          {leadsComCadencia.length} lead{leadsComCadencia.length !== 1 ? 's' : ''} em cadência
        </span>
      </div>

      <GradeCadencia leads={leadsComCadencia} interacoes={interacoes} />
    </div>
  )
}
