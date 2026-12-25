# NEXORA AI — Guide complet de configuration & déploiement

Plateforme SaaS professionnelle de montage, transformation, sous-titrage, voix IA et traduction vidéo par intelligence artificielle.

## 1. Structure du projet

```text
/
├── .env.example                 # Variables d'environnement serveur (sans secrets)
├── index.html                   # Point d'entrée HTML (lang="fr", polices, SEO)
├── metadata.json                # Métadonnées de l'application
├── package.json                 # Dépendances et scripts (dev, build, start, lint)
├── server.ts                    # Serveur Express + middleware Vite + API REST sécurisée
├── server/
│   ├── ai.ts                    # Client @google/genai (scripts, analyse, TTS, transcription), FFmpeg API, SSRF guard
│   └── store.ts                 # Stockage persistant JSON, scrypt auth, jetons signés, ledger crédits atomique
├── supabase/
│   └── schema.sql               # Schéma PostgreSQL / Supabase complet (14 tables + index + RLS)
├── src/
│   ├── App.tsx                  # Routage Landing / Auth / Dashboard
│   ├── index.css                # Tailwind v4 Light Mode strict (#FFFFFF, #F5F7FA, #00BFFF)
│   ├── main.tsx                 # Montage React
│   ├── types.ts                 # Interfaces TypeScript partagées
│   ├── lib/
│   │   └── api.ts               # Client API (jeton Bearer en mémoire) + export SRT/download
│   └── components/
│       ├── NexoraLogo.tsx       # Logo SVG géométrique cyan original
│       ├── LandingPage.tsx      # Page d'accueil, avant/après, galerie, tarifs, FAQ, légal
│       ├── AuthView.tsx         # Inscription, connexion, mot de passe oublié, réinitialisation
│       ├── DashboardLayout.tsx  # Shell SaaS, 16 menus + Admin + notifications
│       ├── WorkspaceViews.tsx   # Bibliothèque (+ lecteur vidéo), Projets, Historique, Crédits, Abonnement, Paramètres, Support
│       ├── AdminConsole.tsx     # Utilisateurs, crédits, tarifs, coûts IA, transactions, tâches, tickets, API
│       └── studios/
│           ├── VideoCreatorStudio.tsx  # Assistant 5 étapes + upload réel serveur + FFmpeg API
│           ├── VideoEditorStudio.tsx   # Éditeur timeline multipiste + export WebM local
│           └── AiToolsStudios.tsx      # Scripts, Voix IA (+ upload audio & profils), Sous-titres (+ couleurs/polices), Viral Remix, Inpainting
└── README_DEPLOIEMENT.md        # Ce guide
```

## 2. Variables d'environnement (`.env.example`)

Configurez les variables suivantes **côté serveur uniquement** (panneau **Settings > Secrets** sur AI Studio, ou variables d'environnement sur votre hébergeur) :

| Variable | Rôle | Obligatoire |
|---|---|---|
| `GEMINI_API_KEY` | Scripts IA, analyse vidéo, sous-titres, transcription audio, Viral Remix et synthèse vocale Gemini TTS | Oui (fonctions IA intégrées) |
| `SESSION_SECRET` | Clé secrète HMAC-SHA256 pour signer les jetons de session | Recommandé en production |
| `ADMIN_BOOTSTRAP_PASSCODE` | Mot de passe pour activer le premier compte administrateur | Recommandé en production |
| `FFMPEG_API_KEY` | Clé Basic Auth pour `https://api.ffmpeg-api.com/ai/ffprobe/analyze` | Optionnel |
| `ELEVENLABS_API_KEY` | Clé API ElevenLabs (commence par `sk_...`, jamais une URL `postgresql://`) | Optionnel |
| `INPAINTING_API_KEY` | Clé d'un fournisseur externe d'inpainting vidéo (suppression sous-titres incrustés) | Optionnel |
| `STRIPE_SECRET_KEY` | Clé secrète Stripe pour paiements et abonnements réels | Optionnel |
| `STRIPE_WEBHOOK_SECRET` | Secret de signature webhook Stripe | Optionnel |
| `PAYMENT_API_KEY` | Clé secrète prestataire de paiement (ex. agrégateur Afrique de l'Ouest) | Optionnel |
| `ORANGE_MONEY_API_KEY` | Clé API Orange Money | Optionnel |
| `MOBILE_MONEY_API_KEY` | Clé API Mobile Money (MTN / Wave / Moov via prestataire) | Optionnel |
| `SUPABASE_URL` | URL de votre projet Supabase (déploiement externe) | Optionnel |
| `SUPABASE_ANON_KEY` | Clé publique anon Supabase (déploiement externe) | Optionnel |
| `SUPABASE_SERVICE_ROLE_KEY` | Clé service role Supabase (serveur uniquement !) | Optionnel |
| `DATABASE_URL` | Chaîne PostgreSQL Supabase (serveur uniquement !) | Optionnel |

## 3. Configuration Supabase (déploiement externe)

1. Créez un projet sur [supabase.com](https://supabase.com).
2. Ouvrez **SQL Editor** dans le tableau de bord Supabase.
3. Copiez-collez intégralement le contenu de `supabase/schema.sql` (ou téléchargez-le depuis **Paramètres > Télécharger le SQL Supabase** dans l'application).
4. Exécutez le script : les **14 tables** (`profiles`, `plans`, `projects`, `videos`, `video_jobs`, `generations`, `subscriptions`, `credit_balances`, `credit_transactions`, `payments`, `voice_profiles`, `user_settings`, `notifications`, `support_tickets`), leurs index et les politiques **Row Level Security (RLS)** sont créés automatiquement.
5. Dans **Authentication > Providers**, activez **Email/Password** et (optionnel) **Google**.
6. Dans **Storage**, créez un bucket privé nommé `videos` avec politique d'accès restreinte à `auth.uid()::text = (storage.foldername(name))[1]`.

## 4. Configuration des API externes

- **Gemini API** : configuré via `GEMINI_API_KEY` côté serveur. Alimente directement les scripts, l'analyse vidéo, la transcription audio (`gemini-3.5-transcribe`), les sous-titres synchronisés, Viral Remix multilingue et la synthèse vocale WAV (`gemini-3.8-flash-lite-tts`).
- **FFmpeg API** : obtenez une clé sur `ffmpeg-api.com`, renseignez `FFMPEG_API_KEY`. L'endpoint `/api/services/ffmpeg/analyze` applique un filtre anti-SSRF strict avant de transmettre toute URL publique.
- **ElevenLabs** : récupérez votre clé API depuis votre profil ElevenLabs et enregistrez-la dans `ELEVENLABS_API_KEY`. Le clonage vocal enregistre obligatoirement un consentement daté.
- **Stripe & Mobile Money / Orange Money** : connectez les clés serveur (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `ORANGE_MONEY_API_KEY`, `MOBILE_MONEY_API_KEY`). Ne validez jamais un paiement côté client : les crédits et abonnements doivent être activés exclusivement après vérification cryptographique du webhook serveur.
- **Suppression de sous-titres (Inpainting)** : branchez votre API spécialisée via `INPAINTING_API_KEY`. Tant qu'elle n'est pas configurée, l'application indique honnêtement *« Service non configuré »*.

## 5. Déploiement

### Build de production
```bash
npm install
npm run lint
npm run build
```

### Démarrage serveur Node.js
```bash
NODE_ENV=production PORT=3000 npm run start
```

### Notes sécurité
- Aucun secret ne doit être préfixé par `VITE_`.
- Ne jamais publier une clé de paiement dans un chat, un dépôt Git ou un fichier frontend. Si une clé a été partagée, révoquez-la immédiatement auprès du prestataire.
- Activez le premier compte administrateur via l'onglet **Administration** après connexion (ou définissez `ADMIN_BOOTSTRAP_PASSCODE` côté serveur).

## 6. Comptes de démonstration

Aucun compte administrateur ou utilisateur fictif n'est pré-injecté avec un mot de passe codé en dur. Créez librement votre compte depuis **Commencer gratuitement** : vous recevez immédiatement **30 crédits de bienvenue** et pouvez activer le rôle **Administration** lors de la première configuration.
