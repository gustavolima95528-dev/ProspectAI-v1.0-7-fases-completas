'use client'

import { useState, useRef } from 'react'
import { Upload, ClipboardList, Sparkles, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { PreviewTabela } from '@/components/importar/preview-tabela'
import { JobTracker } from '@/components/importar/job-tracker'
import { parseHandles, parseCsv, parseMd } from '@/lib/parse-import'
import { toast } from '@/hooks/use-toast'
import type { Lead } from '@/lib/types'
import { cn } from '@/lib/utils'

export default function ImportarPage() {
  const [handles, setHandles] = useState<string[]>([])
  const [leadsData, setLeadsData] = useState<Partial<Lead>[]>([])
  const [textoHandles, setTextoHandles] = useState('')
  const [jobId, setJobId] = useState<string | null>(null)
  const [enriquecendo, setEnriquecendo] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [nomeArquivo, setNomeArquivo] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  function resetar() {
    setJobId(null)
    setHandles([])
    setLeadsData([])
    setTextoHandles('')
    setNomeArquivo('')
  }

  function parseTexto() {
    const parsed = parseHandles(textoHandles)
    setHandles(parsed)
    setLeadsData([])
  }

  async function processarArquivo(file: File) {
    setNomeArquivo(file.name)
    const ext = file.name.split('.').pop()?.toLowerCase()
    try {
      if (ext === 'csv') {
        const data = await parseCsv(file)
        setLeadsData(data)
        setHandles([])
      } else if (ext === 'md' || ext === 'txt') {
        const data = await parseMd(file)
        setLeadsData(data)
        setHandles([])
      } else {
        toast({ title: 'Formato não suportado', description: 'Use .csv ou .md', variant: 'destructive' })
      }
    } catch {
      toast({ title: 'Erro ao processar arquivo', variant: 'destructive' })
    }
  }

  async function enriquecer() {
    const total = handles.length + leadsData.length
    if (total === 0) {
      toast({ title: 'Nenhum dado para enriquecer', variant: 'destructive' })
      return
    }

    setEnriquecendo(true)
    try {
      const res = await fetch('/api/importar/enriquecer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ handles, leads_data: leadsData }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast({ title: 'Erro', description: data.error, variant: 'destructive' })
        return
      }
      setJobId(data.job_id)
    } finally {
      setEnriquecendo(false)
    }
  }

  const temDados = handles.length > 0 || leadsData.length > 0
  const totalItens = handles.length + leadsData.length

  if (jobId) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white">Importar</h1>
          <p className="text-sm text-gray-400 mt-0.5">Enriquecimento em andamento</p>
        </div>
        <JobTracker jobId={jobId} onReset={resetar} />
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Importar</h1>
        <p className="text-sm text-gray-400 mt-0.5">Cole @handles ou faça upload de arquivo do Manus IA</p>
      </div>

      <Tabs defaultValue="handles" className="space-y-4">
        <TabsList className="bg-gray-800 border border-gray-700 p-1 h-auto">
          <TabsTrigger
            value="handles"
            className="text-sm data-[state=active]:bg-gray-700 data-[state=active]:text-white text-gray-400"
          >
            <ClipboardList className="w-3.5 h-3.5 mr-1.5" /> Cola handles
          </TabsTrigger>
          <TabsTrigger
            value="arquivo"
            className="text-sm data-[state=active]:bg-gray-700 data-[state=active]:text-white text-gray-400"
          >
            <Upload className="w-3.5 h-3.5 mr-1.5" /> Upload arquivo
          </TabsTrigger>
        </TabsList>

        {/* Aba: Cola handles */}
        <TabsContent value="handles" className="mt-0 space-y-3">
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-4">
            <p className="text-xs text-gray-400 mb-2">Cole os @handles, um por linha:</p>
            <textarea
              value={textoHandles}
              onChange={(e) => {
                setTextoHandles(e.target.value)
                setHandles([])
                setLeadsData([])
              }}
              placeholder={"@clinicasorriso\n@studiobeleza\n@marcenariasilva"}
              rows={8}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-sm text-white placeholder-gray-600 outline-none focus:border-pink-500 transition-colors resize-none font-mono"
            />
            <Button
              size="sm"
              variant="outline"
              className="mt-2 border-gray-600 text-gray-300 hover:text-white"
              onClick={parseTexto}
              disabled={!textoHandles.trim()}
            >
              Pré-visualizar ({parseHandles(textoHandles).length} handles)
            </Button>
          </div>

          {handles.length > 0 && <PreviewTabela leads={[]} handles={handles} />}
        </TabsContent>

        {/* Aba: Upload arquivo */}
        <TabsContent value="arquivo" className="mt-0 space-y-3">
          <div
            className={cn(
              'bg-gray-900 border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors',
              dragging ? 'border-pink-500 bg-pink-950/20' : 'border-gray-700 hover:border-gray-500'
            )}
            onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragging(false)
              const file = e.dataTransfer.files[0]
              if (file) processarArquivo(file)
            }}
            onClick={() => fileRef.current?.click()}
          >
            <Upload className="w-8 h-8 text-gray-500 mx-auto mb-2" />
            <p className="text-sm text-gray-400">
              {nomeArquivo ? (
                <span className="text-white font-medium">{nomeArquivo}</span>
              ) : (
                <>Arraste ou clique para selecionar</>
              )}
            </p>
            <p className="text-xs text-gray-600 mt-1">.csv · .md · .txt</p>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.md,.txt"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) processarArquivo(file)
              }}
            />
          </div>

          {leadsData.length > 0 && <PreviewTabela leads={leadsData} handles={[]} />}
        </TabsContent>
      </Tabs>

      {/* Botão Enriquecer */}
      {temDados && (
        <div className="mt-4">
          <Button
            onClick={enriquecer}
            disabled={enriquecendo}
            className="w-full bg-pink-600 hover:bg-pink-700 text-white"
          >
            {enriquecendo ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 mr-2" />
            )}
            {enriquecendo
              ? 'Iniciando enriquecimento...'
              : `Enriquecer com IA (${totalItens} leads)`}
          </Button>
          <p className="text-xs text-gray-500 text-center mt-2">
            Aciona o workflow n8n: Apify → ReceitaWS → Claude → Supabase
          </p>
        </div>
      )}
    </div>
  )
}
