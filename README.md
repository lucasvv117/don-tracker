# 💛 Mes Dons — suivi de dons associatifs

Dashboard personnel pour suivre ses dons : montants par association, par mois,
répartition par thématique, historique ajoutable/supprimable.

## Stack
- Front : HTML/CSS/JS vanilla (statique)
- API : fonction serverless Vercel (`api/dons.js`)
- Base de données : **Vercel Postgres** (Neon)

## Déploiement sur Vercel
1. Importer ce repo sur [vercel.com/new](https://vercel.com/new)
2. Dans le projet Vercel → onglet **Storage** → **Create Database** → **Postgres**
   (les variables d'env `POSTGRES_URL`, etc. sont alors injectées automatiquement)
3. Redéployer le projet

La table `dons` est créée automatiquement au premier appel de l'API,
avec quelques dons de démo.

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
