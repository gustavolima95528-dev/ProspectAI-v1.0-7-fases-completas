'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, CheckCircle2, XCircle, ArrowRight } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { Job } from '@/lib/types'

interface Props {
  jobId: string
  onReset: () => void
}

export function JobTracker({ jobId, onReset }: Props) {
  const [job, setJob] = useState<Job | null>(null)
  const router = useRouter()

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> // eslint-disable-line prefer-const

    async function poll() {
      const { data } = await supabase
        .from('jobs')
        .select('*')
        .eq('id', jobId)
        .single()

      if (data) {
        setJob(data as Job)
        if (data.status === 'concluido' || data.status === 'erro') {
          clearInterval(interval)
        }
      }
    }

    poll()
    interval = setInterval(poll, 2000)
    return () => clearInterval(interval)
  }, [jobId])

  if (!job) {
    return (
      <div className="flex items-center gap-2 text-gray-400 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" /> Iniciando job...
      </div>
    )
  }

  const isRunning = job.status === 'iniciado' || job.status === 'processando'
  const isDone = job.status === 'concluido'
  const isError = job.status === 'erro'

  // Tenta calcular percentual a partir de "X de Y"
  let pct = 0
  if (job.progresso) {
    const m = job.progresso.match(/(\d+)\s*de\s*(\d+)/)
    if (m) pct = Math.round((parseInt(m[1]) / parseInt(m[2])) * 100)
  }
  if (isDone) pct = 100

  return (
    <div className="bg-gray-900 border border-gray-700 rounded-xl p-5 space-y-4">
      <div className="flex items-center gap-3">
        {isRunning && <Loader2 className="w-5 h-5 animate-spin text-pink-400 shrink-0" />}
        {isDone && <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0" />}
        {isError && <XCircle className="w-5 h-5 text-red-400 shrink-0" />}
        <div>
          <p className={cn(
            'text-sm font-medium',
            isDone ? 'text-green-400' : isError ? 'text-red-400' : 'text-white'
          )}>
            {isDone ? 'Enriquecimento concluído!' : isError ? 'Erro no enriquecimento' : 'Enriquecendo leads...'}
          </p>
          {job.mensagem && (
            <p className="text-xs text-gray-400 mt-0.5">{job.mensagem}</p>
          )}
        </div>
      </div>

      {/* Barra de progresso */}
      <div className="w-full bg-gray-800 rounded-full h-2 overflow-hidden">
        <div
          className={cn(
            'h-full rounded-full transition-all duration-500',
            isDone ? 'bg-green-500' : isError ? 'bg-red-500' : 'bg-pink-500'
          )}
          style={{ width: `${pct}%` }}
        />
      </div>

      {job.progresso && (
        <p className="text-xs text-gray-500 text-center">{job.progresso}</p>
      )}

      {/* Ações */}
      {isDone && (
        <div className="flex gap-2">
          <Button
            size="sm"
            className="bg-pink-600 hover:bg-pink-700 text-white"
            onClick={() => router.push('/leads')}
          >
            Ver leads no Kanban <ArrowRight className="w-3 h-3 ml-1" />
          </Button>
          <Button size="sm" variant="outline" className="border-gray-600 text-gray-400" onClick={onReset}>
            Nova importação
          </Button>
        </div>
      )}

      {isError && (
        <Button size="sm" variant="outline" className="border-red-700 text-red-400" onClick={onReset}>
          Tentar novamente
        </Button>
      )}
    </div>
  )
}
