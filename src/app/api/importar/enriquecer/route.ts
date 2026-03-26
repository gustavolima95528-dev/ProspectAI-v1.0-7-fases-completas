import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export async function POST(req: NextRequest) {
  const { handles, leads_data } = await req.json() as {
    handles?: string[]
    leads_data?: Array<{ empresa?: string; handle_instagram?: string; cidade?: string; segmento?: string; decisor_nome?: string }>
  }

  if (!handles?.length && !leads_data?.length) {
    return NextResponse.json({ error: 'Nenhum dado para enriquecer' }, { status: 400 })
  }

  // Buscar webhook URL
  const { data: config } = await supabaseAdmin
    .from('integration_config')
    .select('n8n_webhook_url')
    .single()

  if (!config?.n8n_webhook_url) {
    return NextResponse.json(
      { error: 'Webhook n8n não configurado. Acesse Configurações > Integrações.' },
      { status: 400 }
    )
  }

  // Criar job
  const total = handles?.length ?? leads_data?.length ?? 0
  const { data: job, error } = await supabaseAdmin
    .from('jobs')
    .insert({
      tipo: 'enriquecimento',
      status: 'iniciado',
      progresso: `0 de ${total}`,
      mensagem: 'Aguardando n8n...',
    })
    .select()
    .single()

  if (error || !job) {
    return NextResponse.json({ error: 'Erro ao criar job' }, { status: 500 })
  }

  // Disparar n8n (fire-and-forget)
  fetch(config.n8n_webhook_url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      job_id: job.id,
      handles: handles ?? [],
      leads_data: leads_data ?? [],
      supabase_url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    }),
  }).catch(() => {
    // silencioso — n8n pode responder depois
  })

  return NextResponse.json({ job_id: job.id })
}
