'use client'

import { MapPin, Instagram, Globe, Phone, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import { CANAL_CORES } from '@/components/sidebar'
import type { PreviewLead } from '@/lib/apify'

interface Props {
  lead: PreviewLead
  selecionado: boolean
  onToggle: () => void
}

export function ResultadoCard({ lead, selecionado, onToggle }: Props) {
  const scoreCls =
    lead.score_estimado >= 70
      ? 'bg-green-900 text-green-300 border-green-700'
      : lead.score_estimado >= 40
      ? 'bg-yellow-900 text-yellow-300 border-yellow-700'
      : 'bg-red-900 text-red-300 border-red-700'

  const canalCor = CANAL_CORES[lead.canal_origem === 'Google Maps' ? 'WhatsApp' : lead.canal_origem] ?? '#6B7280'

  return (
    <div
      onClick={onToggle}
      className={cn(
        'border rounded-xl p-4 cursor-pointer transition-all select-none',
        selecionado
          ? 'border-pink-500 bg-pink-950/30'
          : 'border-gray-700 bg-gray-900 hover:border-gray-500'
      )}
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white truncate">{lead.empresa}</p>
          {lead.handle_instagram && (
            <p className="text-xs text-pink-400 flex items-center gap-1 mt-0.5">
              <Instagram className="w-3 h-3" /> @{lead.handle_instagram}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className={cn('text-xs font-bold px-1.5 py-0.5 rounded border', scoreCls)}>
            {lead.score_estimado}
          </span>
          <div
            className={cn(
              'w-5 h-5 rounded border-2 flex items-center justify-center shrink-0',
              selecionado ? 'border-pink-500 bg-pink-500' : 'border-gray-600'
            )}
          >
            {selecionado && <span className="text-white text-xs leading-none">✓</span>}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 text-xs text-gray-400">
        {lead.cidade && (
          <span className="flex items-center gap-1">
            <MapPin className="w-3 h-3" /> {lead.cidade}
          </span>
        )}
        {lead.seguidores && (
          <span className="flex items-center gap-1">
            <Users className="w-3 h-3" /> {lead.seguidores.toLocaleString('pt-BR')}
          </span>
        )}
        {lead.website && (
          <span className="flex items-center gap-1">
            <Globe className="w-3 h-3" /> {lead.website.replace(/^https?:\/\//, '').split('/')[0]}
          </span>
        )}
        {lead.telefone && (
          <span className="flex items-center gap-1">
            <Phone className="w-3 h-3" /> {lead.telefone}
          </span>
        )}
        <span
          className="flex items-center gap-1 px-1.5 rounded"
          style={{ backgroundColor: `${canalCor}22`, color: canalCor }}
        >
          {lead.canal_origem}
        </span>
      </div>

      {lead.bio && (
        <p className="text-xs text-gray-500 mt-2 line-clamp-2">{lead.bio}</p>
      )}
    </div>
  )
}
