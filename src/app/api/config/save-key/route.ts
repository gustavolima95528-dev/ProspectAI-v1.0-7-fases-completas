import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Usa service role key para gravar dado sensível sem expor via cliente
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export async function POST(req: NextRequest) {
  const { claude_api_key, n8n_webhook_url, id } = await req.json()

  const updates: Record<string, string> = { atualizado_em: new Date().toISOString() }
  if (claude_api_key !== undefined) updates.claude_api_key = claude_api_key
  if (n8n_webhook_url !== undefined) updates.n8n_webhook_url = n8n_webhook_url

  const { error } = await supabaseAdmin
    .from('integration_config')
    .update(updates)
    .eq('id', id)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
