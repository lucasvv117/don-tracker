import { sql } from '@vercel/postgres';

// Crée la table si elle n'existe pas, et la remplit avec des dons de démo
// au tout premier appel (table vide).
async function ensureTableAndSeed() {
  await sql`
    CREATE TABLE IF NOT EXISTS dons (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      org_id TEXT NOT NULL,
      amount NUMERIC(10,2) NOT NULL,
      date DATE NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('ponctuel', 'mensuel')),
      note TEXT DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `;
  const { rows } = await sql`SELECT count(*)::int AS n FROM dons;`;
  if (rows[0].n === 0) {
    const today = new Date().toISOString().slice(0, 10);
    const prev = new Date();
    prev.setMonth(prev.getMonth() - 1);
    const prevIso = prev.toISOString().slice(0, 10);
    await sql`
      INSERT INTO dons (org_id, amount, date, type, note) VALUES
        ('arc',      30, ${today},  'mensuel',  'Don mensuel'),
        ('restos',   50, ${today},  'ponctuel', ''),
        ('logement', 20, ${today},  'mensuel',  ''),
        ('bloom',    15, ${prevIso}, 'mensuel',  '');
    `;
  }
}

export default async function handler(req, res) {
  try {
    await ensureTableAndSeed();

    if (req.method === 'GET') {
      const { rows } = await sql`
        SELECT id, org_id AS "orgId", amount::float8 AS amount,
               to_char(date, 'YYYY-MM-DD') AS date, type, note
        FROM dons ORDER BY date DESC, created_at DESC;
      `;
      return res.status(200).json({ dons: rows });
    }

    if (req.method === 'POST') {
      const { orgId, amount, date, type, note = '' } = req.body || {};
      const a = parseFloat(amount);
      if (!orgId || !Number.isFinite(a) || a <= 0 || !date || !['ponctuel', 'mensuel'].includes(type)) {
        return res.status(400).json({ error: 'Champs invalides' });
      }
      const { rows } = await sql`
        INSERT INTO dons (org_id, amount, date, type, note)
        VALUES (${orgId}, ${a}, ${date}, ${type}, ${note})
        RETURNING id, org_id AS "orgId", amount::float8 AS amount,
                  to_char(date, 'YYYY-MM-DD') AS date, type, note;
      `;
      return res.status(201).json({ don: rows[0] });
    }

    if (req.method === 'DELETE') {
      const id = new URL(req.url, 'http://x').searchParams.get('id');
      if (!id) return res.status(400).json({ error: 'id manquant' });
      await sql`DELETE FROM dons WHERE id = ${id};`;
      return res.status(200).json({ ok: true });
    }

    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ error: 'Méthode non autorisée' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Erreur serveur' });
  }
}
