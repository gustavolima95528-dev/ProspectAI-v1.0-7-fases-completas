-- Migration 002: Tabela de configurações de integração

CREATE TABLE integration_config (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  n8n_webhook_url TEXT,
  claude_api_key  TEXT,  -- Armazenada no Supabase, nunca exposta via NEXT_PUBLIC_*
  atualizado_em   TIMESTAMPTZ DEFAULT now()
);

-- Inserir registro padrão vazio
INSERT INTO integration_config DEFAULT VALUES;
