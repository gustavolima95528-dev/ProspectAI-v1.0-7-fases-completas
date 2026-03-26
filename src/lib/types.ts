export type Etapa =
  | 'Pesquisado'
  | 'Abordado'
  | 'Respondeu'
  | 'Em negociação'
  | 'Fechado'
  | 'Sem resposta'
  | 'Descartado'

export type Status = 'pendente' | 'enviado' | 'pulado' | 'atrasado'

export type Canal = 'Instagram' | 'WhatsApp' | 'Ligação' | 'LinkedIn' | 'Email'

export type Prioridade = 'Alto' | 'Médio' | 'Baixo'

export interface Lead {
  id: string
  empresa: string
  decisor_nome: string | null
  decisor_cargo: string | null
  segmento: string | null
  cidade: string | null
  handle_instagram: string | null
  score: number
  prioridade: Prioridade
  canal_principal: Canal | null
  canal_ordem: Canal[]
  dor_principal: string | null
  etapa: Etapa
  fonte: 'interno' | 'manus' | 'manual'
  criado_em: string
}

export interface Interacao {
  id: string
  lead_id: string
  toque_numero: number
  canal: Canal
  mensagem_copy: string | null
  data_programada: string
  data_enviada: string | null
  status: Status
}

export interface IcpConfig {
  id: string
  segmentos: string[]
  regioes: string[]
  porte: string | null
  faturamento: string | null
  tempo_operacao: string | null
  decisores: string[]
  dores: string[]
  gatilhos_dor: string[]
  resultado_entregue: string[]
  canais: Canal[]
  desqualificadores: string[]
  tom_copy: string
  cadencia_dias: number
  ticket_medio: string
}

export interface IntegrationConfig {
  id: string
  n8n_webhook_url: string | null
  claude_api_key: string | null
  atualizado_em: string
}

export interface Job {
  id: string
  tipo: 'enriquecimento' | 'copy' | 'pesquisa_interna' | 'importacao'
  status: 'iniciado' | 'processando' | 'concluido' | 'erro'
  progresso: string | null
  mensagem: string | null
  criado_em: string
}

export interface Pesquisa {
  id: string
  comando: string
  canais_usados: string[]
  total_achados: number
  total_importados: number
  criado_em: string
}
