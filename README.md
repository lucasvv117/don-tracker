# 💛 Mes Dons — suivi de dons associatifs

Dashboard personnel pour suivre ses dons : montants par association, par mois,
répartition par thématique, historique ajoutable/supprimable.

## Stack
- Front : HTML/CSS/JS vanilla (statique)
- API : fonction serverless Vercel (`api/dons.js`)
- Base de données : **Vercel Postgres** (Neon)

## Déploiement sur Vercel
1. Importer ce repo sur [vercel.com/new](https://vercel.com/new)
2. Connecter une base dans l'onglet **Storage** du projet :
   - **Supabase** (ou Neon/Postgres) : les variables d'env sont injectées automatiquement
   - Si seule l'intégration Supabase est dispo **sans** `POSTGRES_URL`, exécuter
     `supabase/schema.sql` une fois dans le SQL Editor de Supabase
3. Redéployer le projet

L'API détecte automatiquement la base disponible (`POSTGRES_URL` prioritaire,
sinon `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`). La table `dons` est créée
automatiquement au premier appel (avec Vercel Postgres/Neon), avec quelques dons de démo.

## Développement local
```bash
npm install
npx vercel link   # lie le dossier au projet Vercel (récupère les env vars)
npx vercel dev    # http://localhost:3000
```

## API
- `GET /api/dons` → liste des dons
- `POST /api/dons` → ajoute un don `{ orgId, amount, date, type, note }`
- `DELETE /api/dons?id=<uuid>` → supprime un don
