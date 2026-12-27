import { ensureTableAndSeed, listDons, insertDon, deleteDon } from './_db.js';

export default async function handler(req, res) {
  try {
    await ensureTableAndSeed();

    if (req.method === 'GET') {
      return res.status(200).json({ dons: await listDons() });
    }

    if (req.method === 'POST') {
      const { orgId, amount, date, type, note = '' } = req.body || {};
      const a = parseFloat(amount);
      if (!orgId || !Number.isFinite(a) || a <= 0 || !date || !['ponctuel', 'mensuel'].includes(type)) {
        return res.status(400).json({ error: 'Champs invalides' });
      }
      const don = await insertDon({ orgId, amount: a, date, type, note });
      return res.status(201).json({ don });
    }

    if (req.method === 'DELETE') {
      const id = new URL(req.url, 'http://x').searchParams.get('id');
      if (!id) return res.status(400).json({ error: 'id manquant' });
      await deleteDon(id);
      return res.status(200).json({ ok: true });
    }

    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ error: 'Méthode non autorisée' });
  } catch (err) {
    console.error(err);
    const hasDbEnv = !!(process.env.POSTGRES_URL || (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY));
    return res.status(500).json({
      error: 'Erreur serveur',
      detail: err.message,
      dbEnvConfigured: hasDbEnv,
    });
  }
}
