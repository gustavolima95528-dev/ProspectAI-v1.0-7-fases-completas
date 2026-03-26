'use client'

import { useState } from 'react'
import { Save, CheckCircle } from 'lucide-react'
import type { IntegrationConfig } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { toast } from '@/hooks/use-toast'

interface Props {
  config: IntegrationConfig
}


export function IntegracoesForm({ config: initialConfig }: Props) {
  const [claudeKey, setClaudeKey] = useState('')
  const [n8nUrl, setN8nUrl] = useState(initialConfig.n8n_webhook_url ?? '')
  const [salvandoClaude, setSalvandoClaude] = useState(false)
  const [salvandoN8n, setSalvandoN8n] = useState(false)
  const [claudeSalvo, setClaudeSalvo] = useState(!!initialConfig.claude_api_key)

  async function salvarClaude() {
    if (!claudeKey.trim()) return
    setSalvandoClaude(true)
    const res = await fetch('/api/config/save-key', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: initialConfig.id, claude_api_key: claudeKey.trim() }),
    })
    setSalvandoClaude(false)
    if (res.ok) {
      setClaudeSalvo(true)
      setClaudeKey('')
      toast({ title: 'Claude API key salva com sucesso!' })
    } else {
      const { error } = await res.json()
      toast({ title: 'Erro ao salvar', description: error, variant: 'destructive' })
    }
  }

  async function salvarN8n() {
    setSalvandoN8n(true)
    const res = await fetch('/api/config/save-key', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: initialConfig.id, n8n_webhook_url: n8nUrl.trim() }),
    })
    setSalvandoN8n(false)
    if (res.ok) {
      toast({ title: 'Webhook n8n salvo com sucesso!' })
    } else {
      const { error } = await res.json()
      toast({ title: 'Erro ao salvar', description: error, variant: 'destructive' })
    }
  }

  return (
    <div className="space-y-6">
      {/* Claude API */}
      <div>
        <h3 className="text-sm font-semibold text-gray-300 mb-4 pb-2 border-b border-gray-700">
          Claude (Anthropic)
        </h3>
        <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-sm font-semibold text-gray-200">Claude API Key</p>
              <p className="text-xs text-gray-500 mt-0.5">
                Usada para gerar copies personalizadas e score de leads. Salva de forma segura no servidor.
              </p>
            </div>
            {claudeSalvo && (
              <span className="flex items-center gap-1 text-xs text-green-400 shrink-0">
                <CheckCircle className="w-3.5 h-3.5" /> Configurada
              </span>
            )}
          </div>

          {claudeSalvo ? (
            <div className="flex items-center gap-3">
              <div className="flex-1 px-3 py-2 rounded-md border border-gray-700 bg-gray-900 text-sm text-gray-600">
                sk-ant-••••••••••••••••••••••••
              </div>
              <Button
                size="sm"
                variant="outline"
                className="shrink-0 border-gray-600 text-gray-400 hover:text-white"
                onClick={() => setClaudeSalvo(false)}
              >
                Alterar
              </Button>
            </div>
          ) : (
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type="password"
                  value={claudeKey}
                  onChange={(e) => setClaudeKey(e.target.value)}
                  placeholder="sk-ant-api03-..."
                  className="w-full px-3 py-2 rounded-md border border-gray-600 bg-gray-900 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-gray-400 transition-colors"
                  onKeyDown={(e) => e.key === 'Enter' && salvarClaude()}
                />
              </div>
              <Button
                onClick={salvarClaude}
                disabled={salvandoClaude || !claudeKey.trim()}
                className="shrink-0 bg-pink-600 hover:bg-pink-700 text-white"
              >
                <Save className="w-4 h-4 mr-1" />
                {salvandoClaude ? 'Salvando...' : 'Salvar'}
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* n8n */}
      <div>
        <h3 className="text-sm font-semibold text-gray-300 mb-4 pb-2 border-b border-gray-700">
          n8n (automação)
        </h3>
        <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
          <div className="mb-3">
            <p className="text-sm font-semibold text-gray-200">Webhook URL</p>
            <p className="text-xs text-gray-500 mt-0.5">
              Endpoint do n8n para enriquecimento e pesquisa de leads. Usado nas Fases 5 e 7.
            </p>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={n8nUrl}
              onChange={(e) => setN8nUrl(e.target.value)}
              placeholder="https://seu-n8n.app/webhook/..."
              className="flex-1 px-3 py-2 rounded-md border border-gray-600 bg-gray-900 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-gray-400 transition-colors"
              onKeyDown={(e) => e.key === 'Enter' && salvarN8n()}
            />
            <Button
              onClick={salvarN8n}
              disabled={salvandoN8n}
              className="shrink-0 bg-pink-600 hover:bg-pink-700 text-white"
            >
              <Save className="w-4 h-4 mr-1" />
              {salvandoN8n ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
        </div>
      </div>

      {/* Info */}
      <div className="rounded-lg border border-gray-700 bg-gray-800/30 p-4 text-xs text-gray-500 space-y-1">
        <p className="font-semibold text-gray-400">Segurança</p>
        <p>A Claude API key é enviada diretamente para o servidor e gravada no Supabase. Ela nunca aparece no bundle do cliente.</p>
        <p>A chave anon do Supabase não tem acesso de leitura ao campo <code className="text-gray-400">claude_api_key</code> quando RLS está ativo.</p>
      </div>
    </div>
  )
}
