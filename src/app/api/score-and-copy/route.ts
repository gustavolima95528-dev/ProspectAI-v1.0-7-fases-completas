import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import Anthropic from '@anthropic-ai/sdk'
import { calcularDatasInteracoes } from '@/lib/cadencia'
import type { Lead, IcpConfig, Canal } from '@/lib/types'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

// ─── Tipos do payload de resposta do Claude ────────────────────────────────────

interface CopyToque {
  toque: number
  canal: Canal
  texto: string
}

interface ScorePayload {
  score: number
  prioridade: 'Alto' | 'Médio' | 'Baixo'
  dor_identificada: string
  copies: CopyToque[]
}

interface RegerarPayload {
  texto: string
}

// ─── Prompts ──────────────────────────────────────────────────────────────────

function buildSystemPrompt(icp: IcpConfig): string {
  return `Você é um especialista em copywriting B2B de prospecção fria para o mercado brasileiro.
Você recebe o perfil ICP da empresa e os dados de um lead, e gera copies personalizadas e um score de aderência.

PERFIL ICP:
- Segmentos-alvo: ${icp.segmentos.join(', ')}
- Regiões: ${icp.regioes.join(', ')}
- Decisores: ${icp.decisores.join(', ')}
- Dores que resolvemos: ${icp.dores.join(', ')}
- Gatilhos de dor (frases que indicam dor): ${icp.gatilhos_dor.join(', ')}
- Resultado entregue: ${icp.resultado_entregue.join(', ')}
- Desqualificadores: ${icp.desqualificadores.join(', ')}
- Tom de copy: ${icp.tom_copy}
- Ticket médio: ${icp.ticket_medio}

REGRAS DE COPY:
- Mensagens curtas e diretas (máx 3 parágrafos)
- Nunca mencione "IA" ou "automação" explicitamente na copy
- Personalize com o nome da empresa ou do decisor quando disponível
- Varie a abordagem entre os toques (não repita o mesmo ângulo)
- D1: apresentação + gatilho de dor
- D2: follow-up rápido, reforça o gancho do D1
- D3: prova social ou resultado concreto
- D5: ângulo diferente ou caso de uso
- D7: urgência leve ou pergunta direta
- D10: tentativa final, breve

Responda SEMPRE com JSON válido, sem markdown.`
}

function buildScorePrompt(lead: Lead, canais: Canal[]): string {
  return `Analise este lead e retorne JSON no formato exato abaixo.

LEAD:
- Empresa: ${lead.empresa}
- Decisor: ${lead.decisor_nome ?? 'desconhecido'} (${lead.decisor_cargo ?? 'cargo desconhecido'})
- Segmento: ${lead.segmento ?? 'desconhecido'}
- Cidade: ${lead.cidade ?? 'desconhecida'}
- Handle Instagram: ${lead.handle_instagram ? '@' + lead.handle_instagram : 'sem instagram'}
- Dor identificada: ${lead.dor_principal ?? 'não identificada'}
- Canal principal: ${lead.canal_principal ?? canais[0]}

Canais em ordem para a cadência (toque 1 a 5): ${canais.slice(0, 5).map((c, i) => `T${i + 1}=${c}`).join(', ')}

Retorne EXATAMENTE este JSON (sem mais nada):
{
  "score": <inteiro 0-100>,
  "prioridade": "<Alto|Médio|Baixo>",
  "dor_identificada": "<dor principal detectada ou confirmada>",
  "copies": [
    { "toque": 1, "canal": "${canais[0] ?? 'Instagram'}", "texto": "<copy D1>" },
    { "toque": 2, "canal": "${canais[1] ?? canais[0] ?? 'WhatsApp'}", "texto": "<copy D2>" },
    { "toque": 3, "canal": "${canais[2] ?? canais[0] ?? 'Instagram'}", "texto": "<copy D3>" },
    { "toque": 4, "canal": "${canais[3] ?? canais[0] ?? 'WhatsApp'}", "texto": "<copy D5>" },
    { "toque": 5, "canal": "${canais[4] ?? canais[0] ?? 'Instagram'}", "texto": "<copy D7>" },
    { "toque": 6, "canal": "${canais[5] ?? canais[0] ?? 'Instagram'}", "texto": "<copy D10>" }
  ]
}`
}

function buildRegerarPrompt(lead: Lead, toque: number, canal: Canal, toqueLabel: string): string {
  return `Gere UMA nova copy para o toque ${toqueLabel} via ${canal} para o seguinte lead.

LEAD:
- Empresa: ${lead.empresa}
- Decisor: ${lead.decisor_nome ?? 'desconhecido'} (${lead.decisor_cargo ?? ''})
- Segmento: ${lead.segmento ?? 'desconhecido'}
- Dor: ${lead.dor_principal ?? 'não identificada'}

Toque ${toque} (${toqueLabel}) — ângulo esperado: ${
    toque === 1 ? 'apresentação + gatilho de dor' :
    toque === 2 ? 'follow-up rápido, reforça a dor' :
    toque === 3 ? 'prova social ou resultado concreto' :
    toque === 4 ? 'caso de uso ou ângulo diferente' :
    toque === 5 ? 'urgência leve ou pergunta direta' :
    'tentativa final, muito breve'
  }

Retorne EXATAMENTE este JSON (sem mais nada):
{ "texto": "<copy aqui>" }`
}

// ─── Handler ──────────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  const { lead_id, interacao_id } = await req.json()

  if (!lead_id) {
    return NextResponse.json({ error: 'lead_id obrigatório' }, { status: 400 })
  }

  // 1. Buscar dados necessários
  const [
    { data: lead, error: leadErr },
    { data: icp, error: icpErr },
    { data: intConfig, error: intErr },
  ] = await Promise.all([
    supabaseAdmin.from('leads').select('*').eq('id', lead_id).single(),
    supabaseAdmin.from('icp_config').select('*').single(),
    supabaseAdmin.from('integration_config').select('claude_api_key').single(),
  ])

  if (leadErr || !lead) return NextResponse.json({ error: 'Lead não encontrado' }, { status: 404 })
  if (icpErr || !icp) return NextResponse.json({ error: 'ICP não configurado' }, { status: 400 })
  if (intErr || !intConfig?.claude_api_key) {
    return NextResponse.json({ error: 'Claude API key não configurada. Acesse Configurações > Integrações.' }, { status: 400 })
  }

  const anthropic = new Anthropic({ apiKey: intConfig.claude_api_key })
  const leadData = lead as Lead
  const icpData = icp as IcpConfig

  // 2. Modo: regerar copy de um toque específico
  if (interacao_id) {
    const { data: interacao } = await supabaseAdmin
      .from('interacoes')
      .select('*')
      .eq('id', interacao_id)
      .single()

    if (!interacao) return NextResponse.json({ error: 'Interação não encontrada' }, { status: 404 })

    const TOQUE_LABEL: Record<number, string> = { 1: 'D1', 2: 'D3', 3: 'D5', 4: 'D7', 5: 'D10' }

    const msg = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 512,
      system: buildSystemPrompt(icpData),
      messages: [{
        role: 'user',
        content: buildRegerarPrompt(leadData, interacao.toque_numero, interacao.canal, TOQUE_LABEL[interacao.toque_numero] ?? `T${interacao.toque_numero}`),
      }],
    })

    const raw = (msg.content[0] as { type: string; text: string }).text.trim()
    const payload = JSON.parse(raw) as RegerarPayload

    await supabaseAdmin
      .from('interacoes')
      .update({ mensagem_copy: payload.texto })
      .eq('id', interacao_id)

    return NextResponse.json({ ok: true, texto: payload.texto })
  }

  // 3. Modo: score + gerar todas as copies
  const canais: Canal[] = (leadData.canal_ordem?.length ? leadData.canal_ordem : icpData.canais) as Canal[]

  const msg = await anthropic.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 2048,
    system: buildSystemPrompt(icpData),
    messages: [{
      role: 'user',
      content: buildScorePrompt(leadData, canais),
    }],
  })

  const raw = (msg.content[0] as { type: string; text: string }).text.trim()
  const payload = JSON.parse(raw) as ScorePayload

  // 4. Atualizar lead com score + dor
  await supabaseAdmin
    .from('leads')
    .update({
      score: payload.score,
      prioridade: payload.prioridade,
      dor_principal: payload.dor_identificada,
    })
    .eq('id', lead_id)

  // 5. Calcular datas e upsert interações
  const datas = calcularDatasInteracoes(new Date())

  for (const copy of payload.copies) {
    const dataISO = datas[copy.toque - 1]?.toISOString().split('T')[0] ?? new Date().toISOString().split('T')[0]

    // Verifica se já existe interação para esse toque
    const { data: existing } = await supabaseAdmin
      .from('interacoes')
      .select('id, status')
      .eq('lead_id', lead_id)
      .eq('toque_numero', copy.toque)
      .single()

    if (existing) {
      // Só atualiza a copy, preserva status e datas
      await supabaseAdmin
        .from('interacoes')
        .update({ mensagem_copy: copy.texto })
        .eq('id', existing.id)
    } else {
      // Cria nova interação
      await supabaseAdmin.from('interacoes').insert({
        lead_id,
        toque_numero: copy.toque,
        canal: copy.canal,
        mensagem_copy: copy.texto,
        data_programada: dataISO,
        status: 'pendente',
      })
    }
  }

  return NextResponse.json({
    ok: true,
    score: payload.score,
    prioridade: payload.prioridade,
    dor_identificada: payload.dor_identificada,
  })
}
