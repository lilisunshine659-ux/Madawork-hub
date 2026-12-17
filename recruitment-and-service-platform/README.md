# MadaWork Hub

Plateforme web malgache de mise en relation autour du travail virtuel (VA) :
bulletins d'offres vérifiés, agences fiables et alertes arnaque, sites
rémunérateurs, formations, création de CV Pro et espace membre avec paiement
Mobile Money. Espace d'administration complet avec suivi des appareils
connectés (anti-partage).

## Fonctionnalités

- **Visiteurs / membres**
  - Inscription gratuite et connexion (session en base, mot de passe hashé scrypt)
  - Français / Malagasy
  - Offres VA classées par jour et par plateforme (Instagram, Twitter/X, Threads, Telegram)
  - Agences fiables et alertes arnaque visibles de tous ; signalement d'arnaque
  - Sélection de sites pour gagner de l'argent et catalogue de formations
  - Demande de CV Pro avec suivi de statut et messages de l'équipe
  - Compte : abonnement Premium 30/90 jours, paiement MVola / Orange Money / Airtel Money
    par déclaration de référence, historique des paiements, appareils connectés
- **Administrateur (`/admin`)**
  - Publication / modification / suppression : offres, agences, sites, formations
  - Vérification des paiements et activation du Premium (extension cumulée)
  - Traitement des demandes de CV et des signalements
  - Membres : offre/retrait de jours Premium, réinitialisation de mot de passe,
    liste des appareils (navigateur, IP, dernière activité) et déconnexion à distance
  - Réglages : tarifs, numéros Mobile Money, titulaire, tarif CV, lien support

Le contenu Premium (détails, contacts recruteurs, liens rémunérateurs, contenu
des formations) est protégé côté serveur : un membre gratuit ne le reçoit pas.

## Stack

- Next.js 16 (App Router, Server Actions) + React 19 + TypeScript
- PostgreSQL + Drizzle ORM
- Tailwind CSS 4

## Démarrage en local / auto-hébergement

Prérequis : Node.js 20/22+, PostgreSQL.

```bash
npm install
# Créez .env avec votre base, par exemple :
# DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db
npx drizzle-kit push      # crée/met à jour toutes les tables
npm run dev               # développement
npm run build && npm start  # production
```

### Créer le premier administrateur

```bash
node scripts/create-admin.mjs
# -> crée admin@madaworkhub.mg avec un mot de passe fort généré et l'affiche.
# Autre choix :
ADMIN_EMAIL=votre@email.mg ADMIN_PASSWORD='un-mot-de-passe-tres-solide' node scripts/create-admin.mjs
```

Toute nouvelle inscription depuis `/inscription` crée un membre standard ;
le premier compte d'une base vide devient aussi administrateur automatiquement.

## Déploiement Vercel + Neon (ou tout PostgreSQL hébergé)

1. Créez un projet Neon (console.neon.tech) et copiez la chaîne de connexion
   (`postgresql://…?sslmode=require`).
2. Dans Vercel → votre projet → **Settings → Environment Variables**, ajoutez
   `DATABASE_URL` avec cette chaîne (en Production). Redéployez si besoin.
3. Les tables sont créées **automatiquement au premier démarrage**
   (`src/instrumentation.ts`). Pour initialiser/ vérifier manuellement, ouvrez
   une seule fois `https://<votre-projet>.vercel.app/api/setup` :
   la réponse doit être `{"ok":true,"ready":true,"users":0}`.
4. Ouvrez ensuite `/inscription` : **le premier compte devient automatiquement
   administrateur**. Connectez-vous puis renseignez vos vrais numéros Mobile
   Money et tarifs dans `/admin/reglages`.

Sans déploiement Vercel, vous pouvez aussi coller le contenu de `schema.sql`
à la racine du projet dans **Neon Console → SQL Editor → Run**, ou lancer
`npx drizzle-kit push` en local avec `DATABASE_URL` pointant vers Neon.

## Notes

- Les mots de passe ne sont jamais stockés en clair (scrypt + sel unique).
- Les liens externes sont validés (http/https, `t.me`, identifiant `@telegram`).
- Aucun compte ou contenu de démonstration n'est livré avec cette version :
  l'administrateur publie ses premières offres et renseigne ses vrais numéros
  Mobile Money depuis `/admin/reglages`.
- `APP_COOKIE_MODE=embedded|lax` force le comportement du cookie de session
  (par défaut : `embedded` en production pour les aperçus intégrés, `lax` en développement).
