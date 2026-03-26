-- Migration 003: Ampliar cadência para 6 toques (D1, D2, D3, D5, D7, D10)
-- Antes: toque_numero BETWEEN 1 AND 5
-- Depois: toque_numero BETWEEN 1 AND 6

ALTER TABLE interacoes
  DROP CONSTRAINT IF EXISTS interacoes_toque_numero_check;

ALTER TABLE interacoes
  ADD CONSTRAINT interacoes_toque_numero_check
  CHECK (toque_numero BETWEEN 1 AND 6);
