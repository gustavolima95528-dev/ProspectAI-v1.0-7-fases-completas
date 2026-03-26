const APIFY_TOKEN = process.env.APIFY_TOKEN!
const APIFY_BASE = 'https://api.apify.com/v2/acts'

async function runActorSync<T>(actorId: string, input: object, timeoutSecs = 120): Promise<T[]> {
  const url = `${APIFY_BASE}/${actorId}/run-sync-get-dataset-items?token=${APIFY_TOKEN}&timeout=${timeoutSecs}`
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Apify error ${res.status}: ${text}`)
  }
  return res.json()
}

export interface PreviewLead {
  empresa: string
  handle_instagram: string | null
  segmento: string | null
  cidade: string | null
  bio: string | null
  seguidores: number | null
  website: string | null
  telefone: string | null
  canal_origem: 'Instagram' | 'Google Maps' | 'LinkedIn'
  score_estimado: number
}

export async function buscarGoogleMaps(
  segmento: string,
  cidade: string | null,
  quantidade: number
): Promise<PreviewLead[]> {
  const query = cidade ? `${segmento} em ${cidade}` : `${segmento} no Brasil`
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const items: any[] = await runActorSync('apify~google-maps-scraper', {
    searchStringsArray: [query],
    maxCrawledPlacesPerSearch: quantidade,
    language: 'pt',
    country: 'BR',
    skipClosedPlaces: false,
  })
  return items
    .filter((item) => item.title)
    .map((item) => ({
      empresa: item.title as string,
      handle_instagram: null,
      segmento,
      cidade: (item.city as string | undefined) ?? (item.address as string | undefined)?.split(',').pop()?.trim() ?? cidade,
      bio: (item.description as string | undefined) ?? null,
      seguidores: null,
      website: (item.website as string | undefined) ?? null,
      telefone: (item.phone as string | undefined) ?? null,
      canal_origem: 'Google Maps' as const,
      score_estimado: 50,
    }))
}

export async function buscarInstagram(
  segmento: string,
  cidade: string | null,
  quantidade: number
): Promise<PreviewLead[]> {
  const hashtag = `${segmento}${cidade ?? ''}`.replace(/\s+/g, '').toLowerCase()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const items: any[] = await runActorSync('apify~instagram-scraper', {
    directUrls: [],
    resultsType: 'posts',
    resultsLimit: quantidade,
    searchType: 'hashtag',
    searchQueries: [hashtag],
    addParentData: true,
  })
  const seen = new Set<string>()
  return items
    .filter((item) => {
      const u = item.ownerUsername as string | undefined
      if (!u || seen.has(u)) return false
      seen.add(u)
      return true
    })
    .slice(0, quantidade)
    .map((item) => ({
      empresa: (item.ownerFullName as string | undefined) || (item.ownerUsername as string),
      handle_instagram: item.ownerUsername as string,
      segmento,
      cidade,
      bio: (item.ownerBiography as string | undefined) ?? null,
      seguidores: (item.ownerFollowersCount as number | undefined) ?? null,
      website: (item.ownerExternalUrl as string | undefined) ?? null,
      telefone: null,
      canal_origem: 'Instagram' as const,
      score_estimado: 60,
    }))
}
