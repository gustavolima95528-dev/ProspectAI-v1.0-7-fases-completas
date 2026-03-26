-- Migration 001: Schema inicial do ProspectAI

-- Tabela: leads
CREATE TABLE IF NOT EXISTS leads (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa         TEXT NOT NULL,
  decisor_nome    TEXT,
  decisor_cargo   TEXT,
  segmento        TEXT,
  cidade          TEXT,
  handle_instagram TEXT,
  score           INTEGER DEFAULT 0,
  prioridade      TEXT DEFAULT 'Médio' CHECK (prioridade IN ('Alto', 'Médio', 'Baixo')),
  canal_principal TEXT,
  canal_ordem     JSONB DEFAULT '["Instagram","WhatsApp","Ligação","LinkedIn","Email"]',
  dor_principal   TEXT,
  etapa           TEXT DEFAULT 'Pesquisado' CHECK (etapa IN (
    'Pesquisado','Abordado','Respondeu','Em negociação','Fechado','Sem resposta','Descartado'
  )),
  fonte           TEXT DEFAULT 'manual' CHECK (fonte IN ('interno','manus','manual')),
  criado_em       TIMESTAMPTZ DEFAULT now()
);

-- Tabela: interacoes
CREATE TABLE IF NOT EXISTS interacoes (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id          UUID REFERENCES leads(id) ON DELETE CASCADE,
  toque_numero     INTEGER NOT NULL CHECK (toque_numero BETWEEN 1 AND 5),
  canal            TEXT NOT NULL,
  mensagem_copy    TEXT,
  data_programada  DATE NOT NULL,
  data_enviada     TIMESTAMPTZ NULL,
  status           TEXT DEFAULT 'pendente' CHECK (status IN ('pendente','enviado','pulado','atrasado'))
);

-- Tabela: icp_config
CREATE TABLE IF NOT EXISTS icp_config (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  segmentos         JSONB DEFAULT '[]',
  regioes           JSONB DEFAULT '[]',
  porte             TEXT,
  faturamento       TEXT,
  tempo_operacao    TEXT,
  decisores         JSONB DEFAULT '[]',
  dores             JSONB DEFAULT '[]',
  gatilhos_dor      JSONB DEFAULT '[]',
  resultado_entregue JSONB DEFAULT '[]',
  canais            JSONB DEFAULT '["Instagram","WhatsApp","Ligação","LinkedIn","Email"]',
  desqualificadores JSONB DEFAULT '[]',
  tom_copy          TEXT DEFAULT 'casual',
  cadencia_dias     INTEGER DEFAULT 10,
  ticket_medio      TEXT DEFAULT 'R$ 2.000 a R$ 5.000/mês'
);

-- Inserir config padrão somente se ainda não existir
INSERT INTO icp_config (
  segmentos, regioes, porte, faturamento, tempo_operacao,
  decisores, dores, gatilhos_dor, resultado_entregue, desqualificadores, ticket_medio
)
SELECT
  '["Saúde / Clínicas médicas","Odontologia","Estética / Spa","Marcenaria / Movelaria","Distribuidora industrial","Arquitetura","Corretores imobiliários","Construtoras"]',
  '["Todo o Brasil"]',
  'Todos os portes',
  'R$ 360 mil a R$ 4,8 mi/ano (Simples Nacional)',
  'Pelo menos 3 anos',
  '["Dono / Sócio-fundador","Médico / Dentista responsável"]',
  '["Agendamento manual e caótico","Processos repetitivos","Controle de estoque falho","Reativação de clientes inativos","Orçamentos demorados","Relatórios e dados manuais","Atendimento lento ou sem resposta","Cobranças e inadimplência"]',
  '["agende pelo WhatsApp","orçamento pelo zap","manda mensagem","fale conosco","visite nosso site"]',
  '["Reduz 80% do tempo de agendamento","Economiza 10h/semana","Diminuição de custo operacional","Aumento de lucratividade e eficiência operacional"]',
  '["Sem post há mais de 60 dias","É franquia ou grande rede","Tem área de TI estruturada"]',
  'R$ 2.000 a R$ 5.000/mês'
WHERE NOT EXISTS (SELECT 1 FROM icp_config);

-- Tabela: jobs
CREATE TABLE IF NOT EXISTS jobs (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo       TEXT CHECK (tipo IN ('enriquecimento','copy','pesquisa_interna','importacao')),
  status     TEXT DEFAULT 'iniciado' CHECK (status IN ('iniciado','processando','concluido','erro')),
  progresso  TEXT,
  mensagem   TEXT,
  criado_em  TIMESTAMPTZ DEFAULT now()
);

-- Tabela: pesquisas
CREATE TABLE IF NOT EXISTS pesquisas (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  comando          TEXT NOT NULL,
  canais_usados    JSONB DEFAULT '[]',
  total_achados    INTEGER DEFAULT 0,
  total_importados INTEGER DEFAULT 0,
  criado_em        TIMESTAMPTZ DEFAULT now()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_leads_etapa ON leads(etapa);
CREATE INDEX IF NOT EXISTS idx_leads_score ON leads(score DESC);
CREATE INDEX IF NOT EXISTS idx_interacoes_lead_id ON interacoes(lead_id);
CREATE INDEX IF NOT EXISTS idx_interacoes_data_programada ON interacoes(data_programada);
CREATE INDEX IF NOT EXISTS idx_interacoes_status ON interacoes(status);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
