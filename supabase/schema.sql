-- Schéma pour Supabase (à exécuter une fois dans le SQL Editor de Supabase
-- SI aucune variable POSTGRES_URL n'est injectée par Vercel).
CREATE TABLE IF NOT EXISTS dons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id TEXT NOT NULL,
  amount NUMERIC(10,2) NOT NULL,
  date DATE NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('ponctuel', 'mensuel')),
  note TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- L'API utilise la clé service role (bypass RLS), aucune policy nécessaire.
