# Job Congo

Veille privée des opportunités en République du Congo (Congo-Brazzaville). Le cadrage complet est dans [`INST-EMPLOI-CG.MD`](INST-EMPLOI-CG.MD).

**État actuel : tranche verticale (phase 1)**. Accès par mot de passe, base Neon, connecteur ACPE, tableau de bord avec les quatre rubriques, page **Sources** pour ajouter vos propres sources (flux RSS ou pages web), collecte quotidienne sur Vercel.

---

## Mise en route (Windows, PowerShell)

Toutes les commandes se lancent dans le dossier `JOB CONGO`.

### 1. Installer les dépendances
```powershell
npm install
```

### 2. Créer le fichier de configuration local
```powershell
Copy-Item .env.example .env.local
notepad .env.local
```
Remplissez :
- `DATABASE_URL` : la chaîne de connexion Neon « pooled ».
- `APP_PASSWORD_HASH` : lancez `npm run hash-password`, tapez votre mot de passe (12 caractères minimum, il ne s'affiche pas) deux fois, puis collez la ligne obtenue. En cas de doute, `npm run check-password` vérifie que le mot de passe correspond au fichier.
- `SESSION_SECRET` et `CRON_SECRET` : deux valeurs aléatoires **différentes**, générées chacune avec :
  ```powershell
  -join ((48..57)+(65..90)+(97..122) | Get-Random -Count 48 | % {[char]$_})
  ```
- `CONTACT_EMAIL` : votre adresse (elle apparaît dans la signature du robot de collecte, comme le demande la règle 9.3).

Le fichier `.env.local` n'est jamais envoyé sur GitHub.

### 3. Créer les tables dans Neon
```powershell
npm run db:migrate
```

### 4. Essayer en local
```powershell
npm run dev
```
Ouvrez http://localhost:3000, connectez-vous, puis cliquez sur **« Collecter maintenant »** (comptez environ 1 à 2 minutes la première fois : le robot attend 2,5 s entre deux pages, par politesse).

### 5. Envoyer le code sur GitHub
```powershell
git add .
git commit -m "Tranche verticale : accès, base, connecteur ACPE, tableau de bord"
git push
```

### 6. Déployer sur Vercel
1. Sur https://vercel.com/new, importez le dépôt `job-congo`.
2. Avant de cliquer sur **Deploy**, ouvrez **Environment Variables** et ajoutez `DATABASE_URL`, `APP_PASSWORD_HASH`, `SESSION_SECRET`, `CRON_SECRET` et `CONTACT_EMAIL`, avec les mêmes valeurs que dans `.env.local`.
3. Cliquez sur **Deploy**.
4. Ouvrez l'adresse `https://….vercel.app`, connectez-vous, puis cliquez sur **« Collecter maintenant »**.

La collecte automatique tourne ensuite chaque jour (`vercel.json`) : l'ACPE entre 4 h et 5 h, vos sources personnalisées entre 5 h et 6 h, heure de Brazzaville.

## Ajouter une source
Page **Sources** → choisissez *Flux RSS* (le plus simple : collez l'adresse du flux) ou *Page web de liste* (indiquez le bloc qui contient chaque offre, par exemple `.job-card`). Cliquez sur **Tester** pour voir un aperçu, puis sur **Enregistrer**. Vérifiez d'abord que le site autorise la collecte (règle 9 du cadrage). Les fonctions sont placées à Francfort (`fra1`), comme la base Neon.

---

## Commandes utiles
| Commande | Rôle |
|---|---|
| `npm run dev` | Lancer l'application en local |
| `npm test` | Tests (connecteur ACPE, pipeline, collecte de bout en bout sur une base en mémoire) |
| `npm run typecheck` / `npm run lint` / `npm run build` | Vérifications avant livraison |
| `npm run db:generate` puis `npm run db:migrate` | Après une modification de `src/db/schema.ts` |
| `npm run hash-password` | Générer le hash du mot de passe (saisie masquée) |
| `npm run check-password` | Vérifier qu'un mot de passe correspond à `.env.local` |

## Organisation du code
```
src/
├─ app/            tableau de bord (page.tsx), connexion, /api/cron/collect
├─ connectors/     un fichier par source (acpe.ts) + contrat commun (types.ts)
├─ pipeline/       normalisation, pays (RC ≠ RDC), rubriques, métiers prioritaires, collecte
├─ db/             schéma Drizzle (noms en anglais, voir section 6.0 du cadrage)
├─ lib/            accès par mot de passe, requêtes polies, dates, libellés
└─ proxy.ts        protège toutes les pages par le mot de passe
docs/sources/      une fiche par source
tests/fixtures/    pages HTML de référence par source
drizzle/           migrations SQL
```
