'use client'

import type { Lead } from '@/lib/types'

interface Props {
  leads: Partial<Lead>[]
  handles: string[]
}

export function PreviewTabela({ leads, handles }: Props) {
  if (handles.length > 0) {
    return (
      <div className="border border-gray-700 rounded-xl overflow-hidden">
        <div className="bg-gray-800 px-4 py-2 text-xs text-gray-400 border-b border-gray-700">
          {handles.length} handle(s) detectado(s)
        </div>
        <div className="divide-y divide-gray-800">
          {handles.map((h, i) => (
            <div key={i} className="px-4 py-2 text-sm text-gray-300 flex items-center gap-2">
              <span className="text-pink-400">@</span>
              {h}
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (leads.length === 0) return null

  return (
    <div className="border border-gray-700 rounded-xl overflow-hidden">
      <div className="bg-gray-800 px-4 py-2 text-xs text-gray-400 border-b border-gray-700">
        {leads.length} lead(s) encontrado(s) no arquivo
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-gray-700">
              <th className="text-left px-4 py-2 text-gray-400 font-medium">Empresa</th>
              <th className="text-left px-4 py-2 text-gray-400 font-medium">Instagram</th>
              <th className="text-left px-4 py-2 text-gray-400 font-medium">Cidade</th>
              <th className="text-left px-4 py-2 text-gray-400 font-medium">Segmento</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {leads.map((l, i) => (
              <tr key={i} className="hover:bg-gray-800/50">
                <td className="px-4 py-2 text-white">{l.empresa ?? '—'}</td>
                <td className="px-4 py-2 text-pink-400">{l.handle_instagram ? `@${l.handle_instagram}` : '—'}</td>
                <td className="px-4 py-2 text-gray-400">{l.cidade ?? '—'}</td>
                <td className="px-4 py-2 text-gray-400">{l.segmento ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
