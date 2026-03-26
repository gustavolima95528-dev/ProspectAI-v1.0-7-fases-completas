'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Copy, Check, RefreshCw } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import type { Lead, Interacao, Etapa } from '@/lib/types'
import { CANAL_CORES } from '@/components/sidebar'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { toast } from '@/hooks/use-toast'
import { GerarCopyButton } from '@/components/leads/gerar-copy-button'

const ETAPAS: Etapa[] = [
  'Pesquisado',
  'Abordado',
  'Respondeu',
  'Em negociação',
  'Fechado',
  'Sem resposta',
  'Descartado',
]

const TOQUE_LABEL: Record<number, string> = {
  1: 'D1', 2: 'D2', 3: 'D3', 4: 'D5', 5: 'D7', 6: 'D10',
}

function ScoreBadge({ score }: { score: number }) {
  const cls =
    score >= 80
      ? 'bg-green-900 text-green-300 border-green-700'
      : score >= 50
      ? 'bg-yellow-900 text-yellow-300 border-yellow-700'
      : 'bg-red-900 text-red-300 border-red-700'
  return (
    <span className={cn('text-sm font-bold px-2 py-0.5 rounded border', cls)}>
      {score}
    </span>
  )
}

function InteracaoRow({
  interacao,
  onMarcarEnviado,
  onRegerarCopy,
}: {
  interacao: Interacao
  onMarcarEnviado: (id: string) => void
  onRegerarCopy: (id: string) => void
}) {
  const hoje = new Date().toISOString().split('T')[0]
  const [copied, setCopied] = useState(false)

  const statusCor =
    interacao.status === 'enviado'
      ? 'text-green-500'
      : interacao.status === 'atrasado'
      ? 'text-red-400'
      : interacao.data_programada <= hoje
      ? 'text-blue-400'
      : 'text-gray-500'

  const statusIcon =
    interacao.status === 'enviado' ? '✓' :
    interacao.status === 'atrasado' ? '⚠' :
    interacao.data_programada <= hoje ? '●' : '○'

  async function copiarCopy() {
    if (!interacao.mensagem_copy) return
    await navigator.clipboard.writeText(interacao.mensagem_copy)
    setCopied(true)
    toast({ title: 'Copiado!', description: `Copy ${TOQUE_LABEL[interacao.toque_numero]} copiada.` })
    setTimeout(() => setCopied(false), 2000)
  }

  const canalCor = CANAL_CORES[interacao.canal] ?? '#6B7280'

  return (
    <div className="flex gap-3 pb-5 relative">
      {/* linha vertical */}
      <div className="flex flex-col items-center">
        <span className={cn('text-lg leading-none', statusCor)}>{statusIcon}</span>
        <div className="w-px flex-1 bg-gray-700 mt-1" />
      </div>

      <div className="flex-1 pb-1">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-bold text-gray-300">
            {TOQUE_LABEL[interacao.toque_numero]}
          </span>
          <span
            className="text-xs font-medium px-1.5 py-0.5 rounded"
            style={{ backgroundColor: `${canalCor}22`, color: canalCor }}
          >
            {interacao.canal}
          </span>
          <span className="text-xs text-gray-500">{interacao.data_programada}</span>
          {interacao.data_enviada && (
            <span className="text-xs text-green-600">
              enviado {new Date(interacao.data_enviada).toLocaleDateString('pt-BR')}
            </span>
          )}
        </div>

        {interacao.mensagem_copy ? (
          <div
            className="bg-gray-800 border border-gray-700 rounded-lg p-3 cursor-pointer hover:border-gray-500 transition-colors group"
            onClick={copiarCopy}
          >
            <p className="text-sm text-gray-300 whitespace-pre-wrap leading-relaxed">
              {interacao.mensagem_copy}
            </p>
            <div className="flex items-center gap-1 mt-2 text-xs text-gray-500 group-hover:text-gray-300">
              {copied ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
              {copied ? 'Copiado!' : 'Clique para copiar'}
            </div>
          </div>
        ) : (
          <p className="text-xs text-gray-600 italic">Copy não gerada</p>
        )}

        {interacao.status !== 'enviado' && (
          <div className="flex gap-2 mt-2">
            {interacao.data_programada <= hoje && (
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs border-green-700 text-green-400 hover:bg-green-900/30"
                onClick={() => onMarcarEnviado(interacao.id)}
              >
                <Check className="w-3 h-3 mr-1" /> Marcar enviado
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              className="h-7 text-xs text-gray-500 hover:text-gray-300"
              onClick={() => onRegerarCopy(interacao.id)}
            >
              <RefreshCw className="w-3 h-3 mr-1" /> Regerar copy
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

export default function LeadDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [lead, setLead] = useState<Lead | null>(null)
  const [interacoes, setInteracoes] = useState<Interacao[]>([])
  const [loading, setLoading] = useState(true)
  const savingEtapa = useRef(false)

  const fetchData = useCallback(async () => {
    const [{ data: leadData }, { data: intData }] = await Promise.all([
      supabase.from('leads').select('*').eq('id', id).single(),
      supabase
        .from('interacoes')
        .select('*')
        .eq('lead_id', id)
        .order('toque_numero'),
    ])
    if (!savingEtapa.current) {
      setLead(leadData as Lead)
    } else {
      // só atualiza os campos que não são etapa
      setLead((prev) => prev ? { ...(leadData as Lead), etapa: prev.etapa } : leadData as Lead)
    }
    setInteracoes((intData as Interacao[]) ?? [])
    setLoading(false)
  }, [id])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  async function mudarEtapa(novaEtapa: Etapa) {
    if (!lead) return
    savingEtapa.current = true
    setLead({ ...lead, etapa: novaEtapa })
    await supabase.from('leads').update({ etapa: novaEtapa }).eq('id', id)
    savingEtapa.current = false
    toast({ title: `Etapa salva: ${novaEtapa}` })
  }

  async function marcarEnviado(interacaoId: string) {
    await supabase
      .from('interacoes')
      .update({ status: 'enviado', data_enviada: new Date().toISOString() })
      .eq('id', interacaoId)
    setInteracoes((prev) =>
      prev.map((i) =>
        i.id === interacaoId
          ? { ...i, status: 'enviado', data_enviada: new Date().toISOString() }
          : i
      )
    )
    toast({ title: 'Toque marcado como enviado!' })
  }

  async function regerarCopy(interacaoId: string) {
    const res = await fetch('/api/score-and-copy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lead_id: id, interacao_id: interacaoId }),
    })
    const data = await res.json()
    if (!res.ok) {
      toast({ title: 'Erro ao regerar', description: data.error, variant: 'destructive' })
      return
    }
    setInteracoes((prev) =>
      prev.map((i) => (i.id === interacaoId ? { ...i, mensagem_copy: data.texto } : i))
    )
    toast({ title: 'Copy regerada!' })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500">
        Carregando...
      </div>
    )
  }

  if (!lead) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500">
        Lead não encontrado.
      </div>
    )
  }

  const canalCor = lead.canal_principal ? CANAL_CORES[lead.canal_principal] : '#6B7280'

  return (
    <div className="max-w-2xl mx-auto">
      <button
        onClick={() => router.push('/leads')}
        className="flex items-center gap-1 text-sm text-gray-400 hover:text-white mb-4 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Voltar
      </button>

      {/* Cabeçalho */}
      <div className="bg-gray-900 border border-gray-700 rounded-xl p-5 mb-6">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div>
            <h1 className="text-xl font-bold text-white">{lead.empresa}</h1>
            {lead.decisor_nome && (
              <p className="text-sm text-gray-400 mt-0.5">
                {lead.decisor_nome}
                {lead.decisor_cargo ? ` · ${lead.decisor_cargo}` : ''}
              </p>
            )}
          </div>
          <ScoreBadge score={lead.score} />
        </div>

        <div className="flex flex-wrap gap-3 text-xs text-gray-400 mb-4">
          {lead.cidade && <span>📍 {lead.cidade}</span>}
          {lead.segmento && <span>🏢 {lead.segmento}</span>}
          {lead.canal_principal && (
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: canalCor }} />
              {lead.canal_principal}
            </span>
          )}
          {lead.handle_instagram && (
            <span>@{lead.handle_instagram}</span>
          )}
        </div>

        {lead.dor_principal && (
          <p className="text-xs text-gray-500 mb-4">
            <span className="text-gray-400 font-medium">Dor: </span>
            {lead.dor_principal}
          </p>
        )}

        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-500 shrink-0">Etapa:</span>
          <Select value={lead.etapa} onValueChange={(v) => mudarEtapa(v as Etapa)}>
            <SelectTrigger className="h-8 text-xs bg-gray-800 border-gray-600 w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ETAPAS.map((e) => (
                <SelectItem key={e} value={e} className="text-xs">
                  {e}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="ml-auto flex items-center gap-2">
            <GerarCopyButton leadId={id} onConcluido={fetchData} />
            <Button
              size="sm"
              variant="ghost"
              className="h-8 text-xs text-gray-400 hover:text-white"
              onClick={fetchData}
            >
              <RefreshCw className="w-3 h-3 mr-1" /> Atualizar
            </Button>
          </div>
        </div>
      </div>

      {/* Timeline de cadência */}
      <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
        <h2 className="text-sm font-semibold text-gray-300 mb-4">
          Cadência — {interacoes.length} toques
        </h2>

        {interacoes.length === 0 ? (
          <p className="text-sm text-gray-600 italic">
            Nenhuma interação cadastrada.
          </p>
        ) : (
          <div>
            {interacoes.map((interacao) => (
              <InteracaoRow
                key={interacao.id}
                interacao={interacao}
                onMarcarEnviado={marcarEnviado}
                onRegerarCopy={regerarCopy}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
