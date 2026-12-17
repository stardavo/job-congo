# Job Congo — Checklist de création des comptes (phase 0)

> Objectif : avoir tous les comptes gratuits prêts **avant le 13 décembre 2026**. Durée estimée : 30 à 45 minutes.
> Aucune carte bancaire n'est nécessaire. Si un service en demande une, arrêtez-vous et prévenez Claude (règle budget 0 €).

## ⚠️ Règle d'or pour les secrets
Chaque service vous donnera une **clé** ou une **chaîne de connexion**. Ce sont des mots de passe :
- **ne les collez jamais dans le chat**, ni dans un fichier suivi par Git ;
- notez-les dans votre gestionnaire de mots de passe (ou un fichier hors du dossier du projet) ;
- elles iront plus tard dans un fichier `.env.local` (ignoré par Git) et dans les réglages de Vercel.

Utilisez **la même adresse email** pour tous les comptes : c'est elle qui recevra l'email hebdomadaire.

---

## 1. GitHub (si vous n'avez pas encore de compte)
- [ ] Créer un compte sur https://github.com/signup
- [ ] Activer la double authentification (Settings → Password and authentication)
- [ ] Créer un dépôt **privé** nommé `job-congo`, **vide** (sans README ni .gitignore) : https://github.com/new
- [ ] Relier votre dépôt local (dossier `JOB CONGO`) :
  ```
  git remote add origin https://github.com/<votre-identifiant>/job-congo.git
  git branch -M main
  git push -u origin main
  ```
- 📝 À noter (pas secret) : votre identifiant GitHub.

## 2. Vercel (hébergement)
- [ ] S'inscrire sur https://vercel.com/signup en choisissant **« Continue with GitHub »** et le plan **Hobby**
- [ ] Autoriser Vercel à accéder au dépôt `job-congo` uniquement (« Only select repositories »)
- [ ] **Ne pas importer le projet tout de suite** : on le fera quand le code de base existera (étape 3 du plan).
- 📝 Rien à noter.

## 3. Neon (base de données Postgres)
- [ ] S'inscrire sur https://console.neon.tech/signup (« Continue with GitHub » possible), plan **Free**
- [ ] Créer un projet nommé `job-congo`, version de Postgres par défaut, **région Europe (Frankfurt)** (la plus proche de Brazzaville)
- [ ] Dans **Connect**, copier la chaîne de connexion **« pooled »** (elle commence par `postgresql://` et contient `-pooler`)
- 🔒 À garder secret : la chaîne de connexion → future variable `DATABASE_URL`.

## 4. Resend (email hebdomadaire)
- [ ] S'inscrire sur https://resend.com/signup avec **la même adresse email**, plan **Free**
- [ ] Menu **API Keys** → **Create API Key**, nom `job-congo`, permission **Sending access**
- [ ] Copier la clé (commence par `re_`) : elle n'est affichée qu'une fois
- ℹ️ Pas besoin de nom de domaine : sans domaine, Resend envoie depuis `onboarding@resend.dev`, mais **uniquement vers l'adresse de votre compte**. C'est exactement notre cas (un seul destinataire).
- 🔒 À garder secret : la clé → future variable `RESEND_API_KEY`.

## 5. Clés d'IA gratuites (facultatif maintenant, utile en février)
Deux fournisseurs suffisent pour la chaîne de repli. Vous pouvez le faire maintenant ou en février.
- [ ] **Google AI Studio (Gemini)** : https://aistudio.google.com/apikey → **Create API key** → 🔒 `GEMINI_API_KEY`
- [ ] **Groq** : https://console.groq.com/keys → **Create API Key** → 🔒 `GROQ_API_KEY`
- ℹ️ Rappel (section 5.5 du cadrage) : les offres gratuites peuvent réutiliser les données envoyées ; c'est pour cela que le CV sera anonymisé avant tout envoi.

## 6. Sur votre ordinateur
- [ ] Vérifier que **Node.js 20 ou plus** est installé : `node -v` dans un terminal (sinon https://nodejs.org, version LTS)
- [ ] Vérifier que **Git** fonctionne : `git --version`

---

## Quand c'est fini
Dites simplement à Claude « comptes prêts » en précisant :
- votre identifiant GitHub et l'adresse du dépôt ;
- quelles cases sont cochées (sans jamais envoyer les clés elles-mêmes).

Claude préparera alors le fichier `.env.example` et le squelette du projet (étape 3 du plan).

_Liens et offres vérifiés le 10/12/2026 ; les conditions des offres gratuites peuvent changer._
