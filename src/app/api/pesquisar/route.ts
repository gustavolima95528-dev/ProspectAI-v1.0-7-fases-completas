import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import Anthropic from '@anthropic-ai/sdk'
import { buscarGoogleMaps, buscarInstagram, type PreviewLead } from '@/lib/apify'
import type { IcpConfig } from '@/lib/types'

export const maxDuration = 120

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

interface InterpretResult {
  segmento: string
  cidade: string | null
  quantidade: number
  canais: ('Instagram' | 'Google Maps' | 'LinkedIn')[]
}

async function interpretarComando(comando: string, apiKey: string): Promise<InterpretResult> {
  const anthropic = new Anthropic({ apiKey })
  const msg = await anthropic.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 256,
    messages: [{
      role: 'user',
      content: `Você é o interpretador de comandos de busca do ProspectAI.
Extraia os parâmetros de busca e retorne APENAS JSON válido (sem markdown):
{
  "segmento": "string",
  "cidade": "string | null",
  "quantidade": number (padrão 20, max 40),
  "canais": array de "Instagram", "Google Maps" ou ambos
}

Se mencionar Instagram → incluir "Instagram".
Se mencionar Google, Maps, local, endereço → incluir "Google Maps".
Se não mencionar canal → usar ["Google Maps", "Instagram"].

Comando: "${comando}"`,
    }],
  })
  const text = ((msg.content[0] as { type: string; text: string }).text).trim()
  return JSON.parse(text) as InterpretResult
}

async function scorearEmLote(leads: PreviewLead[], icp: IcpConfig, apiKey: string): Promise<PreviewLead[]> {
  if (leads.length === 0) return []
  const anthropic = new Anthropic({ apiKey })
  const msg = await anthropic.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 512,
    messages: [{
      role: 'user',
      content: `Calcule o score ICP (0-100) de cada lead. Retorne APENAS um array JSON de números inteiros na mesma ordem.

ICP: segmentos=${icp.segmentos.slice(0, 5).join(', ')}, desqualificadores=${icp.desqualificadores.join(', ')}

Leads:
${leads.map((l, i) => `${i + 1}. ${l.empresa} | ${l.segmento ?? ''} | ${l.cidade ?? ''} | bio: ${(l.bio ?? '').slice(0, 80)}`).join('\n')}

Retorne APENAS: [score1, score2, ...]`,
    }],
  })
  const text = ((msg.content[0] as { type: string; text: string }).text).trim()
  const scores = JSON.parse(text) as number[]
  return leads.map((l, i) => ({ ...l, score_estimado: scores[i] ?? l.score_estimado }))
}

export async function POST(req: NextRequest) {
  const { comando } = (await req.json()) as { comando?: string }
  if (!comando?.trim()) return NextResponse.json({ error: 'Comando vazio' }, { status: 400 })

  const [{ data: icp }, { data: intConfig }] = await Promise.all([
    supabaseAdmin.from('icp_config').select('*').single(),
    supabaseAdmin.from('integration_config').select('claude_api_key').single(),
  ])

  if (!intConfig?.claude_api_key) {
    return NextResponse.json({ error: 'Claude API key não configurada. Acesse Configurações > Integrações.' }, { status: 400 })
  }

  const apiKey = intConfig.claude_api_key as string

  // 1. Interpretar comando
  const params = await interpretarComando(comando, apiKey)

  // 2. Buscar em paralelo
  const qtdPorCanal = Math.ceil(params.quantidade / Math.max(params.canais.length, 1))
  const buscas: Promise<PreviewLead[]>[] = []
  const canaisUsados: string[] = []

  if (params.canais.includes('Google Maps')) {
    canaisUsados.push('Google Maps')
    buscas.push(buscarGoogleMaps(params.segmento, params.cidade, qtdPorCanal).catch(() => []))
  }
  if (params.canais.includes('Instagram')) {
    canaisUsados.push('Instagram')
    buscas.push(buscarInstagram(params.segmento, params.cidade, qtdPorCanal).catch(() => []))
  }

  let resultados = (await Promise.all(buscas)).flat()

  // 3. Score em lote
  if (icp && resultados.length > 0) {
    resultados = await scorearEmLote(resultados, icp as IcpConfig, apiKey).catch(() => resultados)
  }

  resultados.sort((a, b) => b.score_estimado - a.score_estimado)

  // 4. Salvar pesquisa
  const { data: pesquisa } = await supabaseAdmin
    .from('pesquisas')
    .insert({ comando, canais_usados: canaisUsados, total_achados: resultados.length, total_importados: 0 })
    .select()
    .single()

  return NextResponse.json({ pesquisa_id: pesquisa?.id, params, canais: canaisUsados, resultados })
}
