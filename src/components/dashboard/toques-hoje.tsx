'use client'

import { useState } from 'react'
import { Check, ChevronDown, ChevronUp } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import type { Lead, Interacao } from '@/lib/types'
import { CANAL_CORES } from '@/components/sidebar'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { toast } from '@/hooks/use-toast'
import Link from 'next/link'

const TOQUE_LABEL: Record<number, string> = {
  1: 'D1', 2: 'D2', 3: 'D3', 4: 'D5', 5: 'D7', 6: 'D10',
}

interface ToqueComLead extends Interacao {
  lead: Lead
}

interface Props {
  hoje: ToqueComLead[]
  atrasados: ToqueComLead[]
}

function ToqueRow({
  toque,
  onMarcarEnviado,
}: {
  toque: ToqueComLead
  onMarcarEnviado: (id: string) => void
}) {
  const [expandido, setExpandido] = useState(false)
  const canalCor = CANAL_CORES[toque.canal] ?? '#6B7280'

  return (
    <div className="border border-gray-700 rounded-lg overflow-hidden">
      <div className="flex items-center gap-3 p-3 bg-gray-800/50">
        <span
          className="w-2 h-2 rounded-full shrink-0"
          style={{ backgroundColor: canalCor }}
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <Link
              href={`/leads/${toque.lead_id}`}
              className="text-sm font-medium text-white hover:text-pink-400 transition-colors truncate"
            >
              {toque.lead.empresa}
            </Link>
            <span
              className="shrink-0 text-xs font-bold px-1.5 py-0.5 rounded"
              style={{ backgroundColor: `${canalCor}22`, color: canalCor }}
            >
              {TOQUE_LABEL[toque.toque_numero] ?? `T${toque.toque_numero}`}
            </span>
            <span className="shrink-0 text-xs text-gray-500">{toque.canal}</span>
          </div>
          {toque.lead.decisor_nome && (
            <p className="text-xs text-gray-500 truncate">{toque.lead.decisor_nome}</p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {toque.mensagem_copy && (
            <button
              onClick={() => setExpandido((v) => !v)}
              className="text-xs text-gray-500 hover:text-gray-300 flex items-center gap-0.5"
            >
              Copy {expandido ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          )}
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs border-green-700 text-green-400 hover:bg-green-900/30"
            onClick={() => onMarcarEnviado(toque.id)}
          >
            <Check className="w-3 h-3 mr-1" /> Enviado
          </Button>
        </div>
      </div>

      {expandido && toque.mensagem_copy && (
        <div
          className="px-4 pb-3 pt-2 bg-gray-900 text-sm text-gray-300 whitespace-pre-wrap leading-relaxed cursor-pointer border-t border-gray-700"
          onClick={async () => {
            await navigator.clipboard.writeText(toque.mensagem_copy!)
            toast({ title: 'Copy copiada!' })
          }}
        >
          {toque.mensagem_copy}
          <p className="text-xs text-gray-600 mt-2">Clique para copiar</p>
        </div>
      )}
    </div>
  )
}

function Secao({
  titulo,
  toques,
  cor,
  onMarcarEnviado,
}: {
  titulo: string
  toques: ToqueComLead[]
  cor: string
  onMarcarEnviado: (id: string) => void
}) {
  if (toques.length === 0) return null
  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <span className={cn('text-sm font-semibold', cor)}>{titulo}</span>
        <span className={cn('text-xs px-1.5 py-0.5 rounded-full font-medium', cor === 'text-blue-400' ? 'bg-blue-900/40 text-blue-300' : 'bg-red-900/40 text-red-300')}>
          {toques.length}
        </span>
      </div>
      <div className="space-y-2">
        {toques.map((t) => (
          <ToqueRow key={t.id} toque={t} onMarcarEnviado={onMarcarEnviado} />
        ))}
      </div>
    </div>
  )
}

export function ToquesHoje({ hoje: initialHoje, atrasados: initialAtrasados }: Props) {
  const [hoje, setHoje] = useState(initialHoje)
  const [atrasados, setAtrasados] = useState(initialAtrasados)

  async function marcarEnviado(id: string) {
    await supabase
      .from('interacoes')
      .update({ status: 'enviado', data_enviada: new Date().toISOString() })
      .eq('id', id)

    setHoje((prev) => prev.filter((t) => t.id !== id))
    setAtrasados((prev) => prev.filter((t) => t.id !== id))
    toast({ title: 'Toque marcado como enviado!' })
  }

  const total = hoje.length + atrasados.length

  if (total === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48 text-center">
        <span className="text-4xl mb-3">🎉</span>
        <p className="text-gray-300 font-medium">Tudo em dia!</p>
        <p className="text-sm text-gray-500 mt-1">Nenhum toque pendente para hoje.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Secao
        titulo="Hoje"
        toques={hoje}
        cor="text-blue-400"
        onMarcarEnviado={marcarEnviado}
      />
      <Secao
        titulo="Atrasados"
        toques={atrasados}
        cor="text-red-400"
        onMarcarEnviado={marcarEnviado}
      />
    </div>
  )
}
