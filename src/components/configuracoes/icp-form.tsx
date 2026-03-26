'use client'

import { useState } from 'react'
import { Save } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import type { IcpConfig, Canal } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { TagInput } from './tag-input'
import { toast } from '@/hooks/use-toast'

const CANAIS_DISPONIVEIS: Canal[] = ['Instagram', 'WhatsApp', 'Ligação', 'LinkedIn', 'Email']

interface Props {
  icp: IcpConfig
}

function Campo({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1.5">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-gray-600 mt-1">{hint}</p>}
    </div>
  )
}

function TextInput({
  value,
  onChange,
  placeholder,
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
}) {
  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full px-3 py-2 rounded-md border border-gray-600 bg-gray-800 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-gray-400 transition-colors"
    />
  )
}

export function IcpForm({ icp: initialIcp }: Props) {
  const [icp, setIcp] = useState(initialIcp)
  const [salvando, setSalvando] = useState(false)

  function set<K extends keyof IcpConfig>(key: K, value: IcpConfig[K]) {
    setIcp((prev) => ({ ...prev, [key]: value }))
  }

  function toggleCanal(canal: Canal) {
    const canais = icp.canais ?? []
    if (canais.includes(canal)) {
      set('canais', canais.filter((c) => c !== canal))
    } else {
      set('canais', [...canais, canal])
    }
  }

  async function salvar() {
    setSalvando(true)
    const { error } = await supabase
      .from('icp_config')
      .update({
        segmentos: icp.segmentos,
        regioes: icp.regioes,
        porte: icp.porte,
        faturamento: icp.faturamento,
        tempo_operacao: icp.tempo_operacao,
        decisores: icp.decisores,
        dores: icp.dores,
        gatilhos_dor: icp.gatilhos_dor,
        resultado_entregue: icp.resultado_entregue,
        canais: icp.canais,
        desqualificadores: icp.desqualificadores,
        tom_copy: icp.tom_copy,
        cadencia_dias: icp.cadencia_dias,
        ticket_medio: icp.ticket_medio,
      })
      .eq('id', icp.id)
    setSalvando(false)
    if (error) {
      toast({ title: 'Erro ao salvar', description: error.message, variant: 'destructive' })
    } else {
      toast({ title: 'ICP salvo com sucesso!' })
    }
  }

  return (
    <div className="space-y-6">
      {/* Mercado */}
      <div>
        <h3 className="text-sm font-semibold text-gray-300 mb-4 pb-2 border-b border-gray-700">
          Mercado-alvo
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo label="Segmentos" hint="Enter ou vírgula para adicionar">
            <TagInput
              value={icp.segmentos ?? []}
              onChange={(v) => set('segmentos', v)}
              placeholder="Ex: Clínicas médicas"
            />
          </Campo>

          <Campo label="Regiões">
            <TagInput
              value={icp.regioes ?? []}
              onChange={(v) => set('regioes', v)}
              placeholder="Ex: São Paulo, Todo o Brasil"
            />
          </Campo>

          <Campo label="Porte">
            <TextInput
              value={icp.porte ?? ''}
              onChange={(v) => set('porte', v)}
              placeholder="Ex: Todos os portes"
            />
          </Campo>

          <Campo label="Faturamento">
            <TextInput
              value={icp.faturamento ?? ''}
              onChange={(v) => set('faturamento', v)}
              placeholder="Ex: R$ 360 mil a R$ 4,8 mi/ano"
            />
          </Campo>

          <Campo label="Tempo de operação">
            <TextInput
              value={icp.tempo_operacao ?? ''}
              onChange={(v) => set('tempo_operacao', v)}
              placeholder="Ex: Pelo menos 3 anos"
            />
          </Campo>

          <Campo label="Ticket médio">
            <TextInput
              value={icp.ticket_medio ?? ''}
              onChange={(v) => set('ticket_medio', v)}
              placeholder="Ex: R$ 2.000 a R$ 5.000/mês"
            />
          </Campo>
        </div>
      </div>

      {/* Decisores e Dores */}
      <div>
        <h3 className="text-sm font-semibold text-gray-300 mb-4 pb-2 border-b border-gray-700">
          Personas e dores
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo label="Decisores">
            <TagInput
              value={icp.decisores ?? []}
              onChange={(v) => set('decisores', v)}
              placeholder="Ex: Dono / Sócio-fundador"
            />
          </Campo>

          <Campo label="Dores principais">
            <TagInput
              value={icp.dores ?? []}
              onChange={(v) => set('dores', v)}
              placeholder="Ex: Agendamento manual e caótico"
            />
          </Campo>

          <Campo label="Gatilhos de dor" hint="Frases que sinalizam dor no perfil">
            <TagInput
              value={icp.gatilhos_dor ?? []}
              onChange={(v) => set('gatilhos_dor', v)}
              placeholder="Ex: agende pelo WhatsApp"
            />
          </Campo>

          <Campo label="Resultado entregue">
            <TagInput
              value={icp.resultado_entregue ?? []}
              onChange={(v) => set('resultado_entregue', v)}
              placeholder="Ex: Reduz 80% do tempo de agendamento"
            />
          </Campo>

          <Campo label="Desqualificadores" hint="Critérios que eliminam um lead">
            <TagInput
              value={icp.desqualificadores ?? []}
              onChange={(v) => set('desqualificadores', v)}
              placeholder="Ex: Sem post há mais de 60 dias"
            />
          </Campo>
        </div>
      </div>

      {/* Copy e Cadência */}
      <div>
        <h3 className="text-sm font-semibold text-gray-300 mb-4 pb-2 border-b border-gray-700">
          Copy e cadência
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo label="Tom de copy">
            <TextInput
              value={icp.tom_copy ?? ''}
              onChange={(v) => set('tom_copy', v)}
              placeholder="Ex: casual, direto, empático"
            />
          </Campo>

          <Campo label="Duração da cadência (dias úteis)">
            <input
              type="number"
              min={1}
              max={30}
              value={icp.cadencia_dias ?? 10}
              onChange={(e) => set('cadencia_dias', parseInt(e.target.value) || 10)}
              className="w-full px-3 py-2 rounded-md border border-gray-600 bg-gray-800 text-sm text-gray-200 focus:outline-none focus:border-gray-400 transition-colors"
            />
          </Campo>

          <Campo label="Canais ativos">
            <div className="flex flex-wrap gap-2 pt-1">
              {CANAIS_DISPONIVEIS.map((canal) => {
                const ativo = (icp.canais ?? []).includes(canal)
                return (
                  <button
                    key={canal}
                    type="button"
                    onClick={() => toggleCanal(canal)}
                    className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                      ativo
                        ? 'bg-pink-900/40 border-pink-700 text-pink-300'
                        : 'border-gray-700 text-gray-500 hover:text-gray-300 hover:border-gray-600'
                    }`}
                  >
                    {canal}
                  </button>
                )
              })}
            </div>
          </Campo>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <Button
          onClick={salvar}
          disabled={salvando}
          className="bg-pink-600 hover:bg-pink-700 text-white"
        >
          <Save className="w-4 h-4 mr-2" />
          {salvando ? 'Salvando...' : 'Salvar ICP'}
        </Button>
      </div>
    </div>
  )
}
