// Couche d'accès données : supporte Vercel Postgres/Neon (POSTGRES_URL)
// et Supabase (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY).
import { sql } from '@vercel/postgres';
import { createClient } from '@supabase/supabase-js';

const useSupabase =
  !process.env.POSTGRES_URL &&
  !!process.env.SUPABASE_URL &&
  !!process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = useSupabase
  ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
  : null;

async function ensureTableAndSeed() {
  if (useSupabase) {
    // Table + seed via le client Supabase (service role = bypass RLS)
    const { count, error: countErr } = await supabase
      .from('dons')
      .select('*', { count: 'exact', head: true });
    if (countErr) {
      if (countErr.code === '42P01') {
        throw new Error("Table 'dons' manquante : exécute supabase/schema.sql dans le SQL Editor Supabase.");
      }
      throw countErr;
    }
    if (count === 0) {
      const today = new Date().toISOString().slice(0, 10);
      const prev = new Date();
      prev.setMonth(prev.getMonth() - 1);
      await supabase.from('dons').insert([
        { org_id: 'arc', amount: 30, date: today, type: 'mensuel', note: 'Don mensuel' },
        { org_id: 'restos', amount: 50, date: today, type: 'ponctuel', note: '' },
        { org_id: 'logement', amount: 20, date: today, type: 'mensuel', note: '' },
        { org_id: 'bloom', amount: 15, date: prev.toISOString().slice(0, 10), type: 'mensuel', note: '' },
      ]);
    }
    return;
  }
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
    await sql`
      INSERT INTO dons (org_id, amount, date, type, note) VALUES
        ('arc',      30, ${today},  'mensuel',  'Don mensuel'),
        ('restos',   50, ${today},  'ponctuel', ''),
        ('logement', 20, ${today},  'mensuel',  ''),
        ('bloom',    15, ${prev.toISOString().slice(0, 10)}, 'mensuel', '');
    `;
  }
}

async function listDons() {
  if (useSupabase) {
    const { data, error } = await supabase
      .from('dons')
      .select('id, org_id, amount, date, type, note')
      .order('date', { ascending: false });
    if (error) throw error;
    return data.map((d) => ({
      id: d.id, orgId: d.org_id, amount: parseFloat(d.amount), date: d.date, type: d.type, note: d.note,
    }));
  }
  const { rows } = await sql`
    SELECT id, org_id AS "orgId", amount::float8 AS amount,
           to_char(date, 'YYYY-MM-DD') AS date, type, note
    FROM dons ORDER BY date DESC, created_at DESC;
  `;
  return rows;
}

async function insertDon({ orgId, amount, date, type, note }) {
  if (useSupabase) {
    const { data, error } = await supabase
      .from('dons')
      .insert({ org_id: orgId, amount, date, type, note })
      .select('id, org_id, amount, date, type, note')
      .single();
    if (error) throw error;
    return { id: data.id, orgId: data.org_id, amount: parseFloat(data.amount), date: data.date, type: data.type, note: data.note };
  }
  const { rows } = await sql`
    INSERT INTO dons (org_id, amount, date, type, note)
    VALUES (${orgId}, ${amount}, ${date}, ${type}, ${note})
    RETURNING id, org_id AS "orgId", amount::float8 AS amount,
              to_char(date, 'YYYY-MM-DD') AS date, type, note;
  `;
  return rows[0];
}

async function deleteDon(id) {
  if (useSupabase) {
    const { error } = await supabase.from('dons').delete().eq('id', id);
    if (error) throw error;
    return;
  }
  await sql`DELETE FROM dons WHERE id = ${id};`;
}

export { ensureTableAndSeed, listDons, insertDon, deleteDon, useSupabase };
