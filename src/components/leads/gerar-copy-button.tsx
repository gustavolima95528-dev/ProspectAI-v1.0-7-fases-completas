'use client'

import { useState } from 'react'
import { Sparkles, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toast } from '@/hooks/use-toast'

interface Props {
  leadId: string
  onConcluido?: () => void
}

export function GerarCopyButton({ leadId, onConcluido }: Props) {
  const [carregando, setCarregando] = useState(false)

  async function gerar() {
    setCarregando(true)
    try {
      const res = await fetch('/api/score-and-copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lead_id: leadId }),
      })

      const data = await res.json()

      if (!res.ok) {
        toast({ title: 'Erro ao gerar', description: data.error, variant: 'destructive' })
        return
      }

      toast({
        title: `Score: ${data.score} · ${data.prioridade}`,
        description: data.dor_identificada
          ? `Dor: ${data.dor_identificada}`
          : 'Copies geradas com sucesso!',
      })

      onConcluido?.()
    } catch {
      toast({ title: 'Erro de conexão', description: 'Verifique sua internet e tente novamente.', variant: 'destructive' })
    } finally {
      setCarregando(false)
    }
  }

  return (
    <Button
      size="sm"
      onClick={gerar}
      disabled={carregando}
      className="bg-pink-600 hover:bg-pink-700 text-white h-8 text-xs"
    >
      {carregando ? (
        <Loader2 className="w-3 h-3 mr-1 animate-spin" />
      ) : (
        <Sparkles className="w-3 h-3 mr-1" />
      )}
      {carregando ? 'Gerando...' : 'Gerar score + copies'}
    </Button>
  )
}
