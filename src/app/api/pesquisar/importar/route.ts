import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import type { PreviewLead } from '@/lib/apify'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export async function POST(req: NextRequest) {
  const { leads, pesquisa_id }: { leads: PreviewLead[]; pesquisa_id?: string } = await req.json()
  if (!leads?.length) return NextResponse.json({ error: 'Nenhum lead selecionado' }, { status: 400 })

  const toInsert = leads.map((l) => ({
    empresa: l.empresa,
    segmento: l.segmento,
    cidade: l.cidade,
    handle_instagram: l.handle_instagram,
    score: l.score_estimado,
    prioridade: l.score_estimado >= 70 ? 'Alto' : l.score_estimado >= 40 ? 'Médio' : 'Baixo',
    etapa: 'Pesquisado',
    fonte: 'interno',
    canal_principal: l.canal_origem === 'Instagram' ? 'Instagram' : null,
  }))

  const { data: criados, error } = await supabaseAdmin.from('leads').insert(toInsert).select('id')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  if (pesquisa_id && criados?.length) {
    await supabaseAdmin.from('pesquisas').update({ total_importados: criados.length }).eq('id', pesquisa_id)
  }

  return NextResponse.json({ ok: true, criados: criados?.length ?? 0 })
}
