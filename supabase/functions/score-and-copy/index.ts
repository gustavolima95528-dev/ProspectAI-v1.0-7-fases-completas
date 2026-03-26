import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      },
    })
  }

  try {
    const { lead, icp_config } = await req.json()

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Buscar chave Claude do banco se não vier no payload
    const { data: config } = await supabase
      .from('integration_config')
      .select('claude_api_key')
      .single()

    if (!config?.claude_api_key) {
      return new Response(JSON.stringify({ error: 'Claude API key não configurada' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const icpStr = icp_config ? JSON.stringify(icp_config) : 'ICP padrão ProspectAI'

    const prompt = `Você é especialista em prospecção B2B para venda de automações de IA no Brasil.
Tom: casual para Saúde/Estética/Odonto; profissional para Construção/Indústria/Arquitetura.

Lead:
  Empresa:    ${lead.empresa}
  Decisor:    ${lead.decisor_nome ?? 'desconhecido'} (${lead.decisor_cargo ?? 'cargo desconhecido'})
  Segmento:   ${lead.segmento ?? 'desconhecido'}
  Bio IG:     ${lead.bio_instagram ?? 'N/A'}
  Seguidores: ${lead.seguidores ?? 'N/A'}
  Dor:        ${lead.dor_principal ?? 'a identificar'}
  ICP:        ${icpStr}
  Canais:     ${JSON.stringify(lead.canal_ordem ?? ['Instagram', 'WhatsApp', 'Ligação', 'LinkedIn', 'Email'])}

Retorne APENAS JSON válido:
{
  "score": 0-100,
  "prioridade": "Alto|Médio|Baixo",
  "dor_confirmada": "string",
  "canal_ordem": ["canal1","canal2","canal3","canal4","canal5"],
  "copies": [
    {"toque": 1, "canal": "string", "texto": "copy D1 ≤4 linhas"},
    {"toque": 2, "canal": "string", "texto": "copy D2 ≤4 linhas"},
    {"toque": 3, "canal": "string", "texto": "copy D3 ≤4 linhas"},
    {"toque": 4, "canal": "string", "texto": "copy D5 ≤4 linhas"},
    {"toque": 5, "canal": "string", "texto": "copy D7 ≤4 linhas"},
    {"toque": 6, "canal": "string", "texto": "copy D10 ≤3 linhas"}
  ]
}`

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': config.claude_api_key,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 2048,
        messages: [{ role: 'user', content: prompt }],
      }),
    })

    const data = await response.json()
    const text = data.content[0].text
    const result = JSON.parse(text)

    return new Response(JSON.stringify(result), {
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
})
