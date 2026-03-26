import type { Lead } from './types'

export function parseHandles(texto: string): string[] {
  return texto
    .split('\n')
    .map((line) => line.trim().replace(/^@/, ''))
    .filter(Boolean)
}

export async function parseCsv(file: File): Promise<Partial<Lead>[]> {
  const text = await file.text()
  const lines = text.split('\n').filter(Boolean)
  if (lines.length < 2) return []

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase().replace(/"/g, ''))

  return lines.slice(1).map((line) => {
    const values = line.split(',').map((v) => v.trim().replace(/"/g, ''))
    const row: Record<string, string> = {}
    headers.forEach((h, i) => { row[h] = values[i] ?? '' })

    return {
      empresa: row['empresa'] || row['name'] || row['nome'] || undefined,
      handle_instagram: row['handle_instagram'] || row['handle'] || row['instagram'] || undefined,
      cidade: row['cidade'] || row['city'] || undefined,
      segmento: row['segmento'] || row['segment'] || row['categoria'] || undefined,
      decisor_nome: row['decisor_nome'] || row['decisor'] || row['contato'] || undefined,
      decisor_cargo: row['decisor_cargo'] || row['cargo'] || undefined,
    } as Partial<Lead>
  }).filter((l) => l.empresa || l.handle_instagram)
}

export async function parseMd(file: File): Promise<Partial<Lead>[]> {
  const text = await file.text()
  const leads: Partial<Lead>[] = []

  // Blocos separados por "## Nome da Empresa" ou "# Nome"
  const blocks = text.split(/^#{1,2}\s+/m).filter(Boolean)

  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean)
    if (!lines[0]) continue

    const lead: Partial<Lead> = { empresa: lines[0] }

    for (const line of lines.slice(1)) {
      const lower = line.toLowerCase()
      if (lower.includes('instagram') || lower.includes('@')) {
        const match = line.match(/@([\w.]+)/)
        if (match) lead.handle_instagram = match[1]
      }
      if (lower.includes('cidade') || lower.includes('city') || lower.includes('localiza')) {
        const match = line.match(/:\s*(.+)/)
        if (match) lead.cidade = match[1].trim()
      }
      if (lower.includes('segmento') || lower.includes('setor') || lower.includes('categoria')) {
        const match = line.match(/:\s*(.+)/)
        if (match) lead.segmento = match[1].trim()
      }
      if (lower.includes('decisor') || lower.includes('responsável') || lower.includes('contato')) {
        const match = line.match(/:\s*(.+)/)
        if (match) lead.decisor_nome = match[1].trim()
      }
    }

    leads.push(lead)
  }

  return leads.filter((l) => l.empresa || l.handle_instagram)
}
