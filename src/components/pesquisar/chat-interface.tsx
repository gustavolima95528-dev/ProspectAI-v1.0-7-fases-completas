'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Send, Loader2, Download, MapPin, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ResultadoCard } from './resultado-card'
import { toast } from '@/hooks/use-toast'
import type { PreviewLead } from '@/lib/apify'

interface MensagemResultados {
  tipo: 'resultados'
  canais: string[]
  resultados: PreviewLead[]
  pesquisa_id?: string
}

interface MensagemTexto {
  tipo: 'user' | 'status' | 'erro'
  texto: string
}

type Mensagem = MensagemTexto | MensagemResultados

function leadKey(l: PreviewLead): string {
  return l.handle_instagram ?? `${l.empresa}|${l.cidade ?? ''}`
}

export function ChatInterface() {
  const [mensagens, setMensagens] = useState<Mensagem[]>([])
  const [input, setInput] = useState('')
  const [carregando, setCarregando] = useState('')
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set())
  const [importando, setImportando] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [mensagens])

  const todosResultados = mensagens
    .filter((m): m is MensagemResultados => m.tipo === 'resultados')
    .flatMap((m) => m.resultados)

  const selecionadosLeads = todosResultados.filter((l) => selecionados.has(leadKey(l)))
  const ultimaPesquisaId = [...mensagens]
    .reverse()
    .find((m): m is MensagemResultados => m.tipo === 'resultados')?.pesquisa_id

  const toggleLead = useCallback((lead: PreviewLead) => {
    const key = leadKey(lead)
    setSelecionados((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }, [])

  async function pesquisar(e: React.FormEvent) {
    e.preventDefault()
    const cmd = input.trim()
    if (!cmd || carregando) return

    setInput('')
    setMensagens((prev) => [...prev, { tipo: 'user', texto: cmd }])
    setCarregando('Interpretando comando...')

    try {
      const res = await fetch('/api/pesquisar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ comando: cmd }),
      })

      if (!res.ok) {
        const err = await res.json()
        setMensagens((prev) => [...prev, { tipo: 'erro', texto: err.error ?? 'Erro na busca' }])
        return
      }

      const data = await res.json()

      if (!data.resultados?.length) {
        setMensagens((prev) => [
          ...prev,
          { tipo: 'status', texto: 'Nenhum resultado encontrado para este comando.' },
        ])
        return
      }

      setMensagens((prev) => [
        ...prev,
        {
          tipo: 'resultados',
          canais: data.canais,
          resultados: data.resultados,
          pesquisa_id: data.pesquisa_id,
        },
      ])
    } catch {
      setMensagens((prev) => [
        ...prev,
        { tipo: 'erro', texto: 'Erro de conexão. Verifique sua internet.' },
      ])
    } finally {
      setCarregando('')
      inputRef.current?.focus()
    }
  }

  async function importarSelecionados() {
    if (!selecionadosLeads.length || importando) return
    setImportando(true)
    try {
      const res = await fetch('/api/pesquisar/importar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leads: selecionadosLeads, pesquisa_id: ultimaPesquisaId }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast({ title: 'Erro ao importar', description: data.error, variant: 'destructive' })
        return
      }
      toast({ title: `${data.criados} lead(s) importado(s)!`, description: 'Acesse /leads para ver no Kanban.' })
      setSelecionados(new Set())
    } finally {
      setImportando(false)
    }
  }

  const sugestoes = [
    'Clínicas odontológicas em São Paulo',
    'Marcenarias no Rio de Janeiro',
    'Clínicas de estética em Curitiba',
    'Distribuidoras industriais em Minas Gerais',
  ]

  return (
    <div className="flex flex-col h-full relative">
      {/* Área de mensagens */}
      <div className="flex-1 overflow-y-auto pb-4 space-y-4">
        {mensagens.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center py-12">
            <Search className="w-10 h-10 text-gray-600 mb-3" />
            <p className="text-gray-400 text-sm mb-4">
              Digite um comando para buscar leads com IA
            </p>
            <div className="flex flex-wrap gap-2 justify-center max-w-lg">
              {sugestoes.map((s) => (
                <button
                  key={s}
                  onClick={() => setInput(s)}
                  className="text-xs bg-gray-800 border border-gray-700 rounded-full px-3 py-1.5 text-gray-300 hover:border-gray-500 transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {mensagens.map((msg, i) => {
          if (msg.tipo === 'user') {
            return (
              <div key={i} className="flex justify-end">
                <div className="bg-pink-600 text-white text-sm rounded-2xl rounded-tr-sm px-4 py-2 max-w-sm">
                  {msg.texto}
                </div>
              </div>
            )
          }
          if (msg.tipo === 'erro') {
            return (
              <div key={i} className="flex">
                <div className="bg-red-900/40 border border-red-700 text-red-300 text-sm rounded-2xl rounded-tl-sm px-4 py-2 max-w-sm">
                  {msg.texto}
                </div>
              </div>
            )
          }
          if (msg.tipo === 'status') {
            return (
              <div key={i} className="flex">
                <div className="bg-gray-800 border border-gray-700 text-gray-400 text-sm rounded-2xl rounded-tl-sm px-4 py-2 max-w-sm">
                  {msg.texto}
                </div>
              </div>
            )
          }
          if (msg.tipo === 'resultados') {
            return (
              <div key={i} className="space-y-2">
                <p className="text-xs text-gray-500 flex items-center gap-1.5">
                  <MapPin className="w-3 h-3" />
                  {msg.resultados.length} resultado(s) em {msg.canais.join(', ')}
                  <span className="ml-1 text-gray-600">· clique para selecionar</span>
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {msg.resultados.map((lead, j) => (
                    <ResultadoCard
                      key={j}
                      lead={lead}
                      selecionado={selecionados.has(leadKey(lead))}
                      onToggle={() => toggleLead(lead)}
                    />
                  ))}
                </div>
              </div>
            )
          }
          return null
        })}

        {carregando && (
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <Loader2 className="w-4 h-4 animate-spin text-pink-500" />
            {carregando}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Barra de importar flutuante */}
      {selecionados.size > 0 && (
        <div className="sticky bottom-16 left-0 right-0 flex justify-center mb-2 pointer-events-none">
          <Button
            onClick={importarSelecionados}
            disabled={importando}
            className="pointer-events-auto bg-pink-600 hover:bg-pink-700 text-white shadow-lg shadow-pink-900/50"
          >
            {importando ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Download className="w-4 h-4 mr-2" />
            )}
            Importar {selecionados.size} selecionado(s)
          </Button>
        </div>
      )}

      {/* Input */}
      <form onSubmit={pesquisar} className="flex gap-2 pt-2 border-t border-gray-800 shrink-0">
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ex: Clínicas de estética em BH via Instagram..."
          disabled={!!carregando}
          className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-pink-500 transition-colors disabled:opacity-50"
        />
        <Button
          type="submit"
          disabled={!!carregando || !input.trim()}
          className="bg-pink-600 hover:bg-pink-700 text-white px-4 rounded-xl"
        >
          <Send className="w-4 h-4" />
        </Button>
      </form>
    </div>
  )
}
