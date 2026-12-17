# INST-EMPLOI-CG — « Job Congo » : plateforme privée de veille des opportunités en République du Congo

> **Projet** : Job Congo
> **Version** : 0.5 (cadrage validé, prêt pour le développement) — 10 décembre 2026
> **Statut** : cadrage validé. Toutes les questions sont tranchées, y compris le calendrier (Q-20) et les hypothèses H-01 à H-06 (section 14.3). Les points `[HYPOTHÈSE]` restants sont des choix techniques provisoires, ajustables pendant le développement ; les points `[Q-xx]` renvoient à la section 14.
> **Langue de la documentation** : français.
> **Public cible de ce fichier** : le propriétaire du projet et **Claude Code** (lire la section 15 avant d'écrire du code).

---

## 1. Contexte et objectif

Les opportunités professionnelles en République du Congo (Congo-Brazzaville) sont dispersées : agence nationale pour l'emploi, agrégateurs, presse locale, pages d'employeurs, réseaux sociaux, ONG et organisations internationales. Il n'existe pas de point d'entrée unique, fiable et à jour.

**Objectif** : construire **Job Congo**, une application web **privée** qui **collecte automatiquement, normalise, dédoublonne, classe et résume** les opportunités concernant la République du Congo, afin de ne manquer aucune opportunité pertinente.

**Cadre de décision (validé)** :

| Sujet | Décision |
|---|---|
| Usage | Strictement personnel, **un seul utilisateur** (Q-01, Q-02, Q-18) |
| Contenu | Privé, jamais republié |
| Budget | **0 €** (Q-14, Q-20) |
| Hébergement | **Vercel** (plan Hobby) |
| Stack | **Next.js + TypeScript** (Q-13) |
| Fraîcheur | 24 h suffisent (Q-16) → une collecte quotidienne |
| Notification | **Email hebdomadaire** (Q-09) |
| Interface | **Tableau de bord web** (Q-10) |
| Conservation | **1 mois** (Q-17) |
| Langues des offres | Français et anglais (Q-08) |
| IA | Via **API gratuite** (Q-15) |
| CV | **Un CV de référence par famille de métier, au format PDF** (Q-27) ; anonymisé avant tout envoi à une IA gratuite (Q-28) |

**Résultat attendu (MVP)** : chaque jour, l'application collecte les nouvelles opportunités ; l'utilisateur les consulte dans le tableau de bord, rangées en **quatre rubriques** (ONG, Fonction publique, Autres, Hors Congo), les métiers prioritaires (communication, informatique, coordination de projet) en tête ; chaque semaine, il reçoit un email de synthèse.

---

## 2. Périmètre

### 2.1 Dans le périmètre
- **Toutes les opportunités** (Q-04) : emploi (CDI, CDD, intérim), consultance/freelance, stage, volontariat, appels à manifestation d'intérêt (AMI), appels d'offres, bourses.
- **Tous les niveaux et tous les secteurs** (Q-03), avec priorité aux métiers de la **communication**, de l'**informatique** et de la **coordination de projet** (suivi-évaluation inclus, Q-24).
- **Toutes les villes** de la République du Congo (Q-23) : Brazzaville, Pointe-Noire, Dolisie, Nkayi, Ouesso, Owando, Oyo, Impfondo, etc.
- Une rubrique distincte **Hors Congo** pour les postes situés hors du pays mais ouverts aux candidats congolais, régionaux ou en télétravail (Q-05, critères en 6.4).
- Collecte multi-sources, **sources ajoutables manuellement** par l'utilisateur (Q-06), import manuel (Q-07).
- Suivi de candidatures, mise en correspondance avec un CV, adaptation de CV par IA, détection d'arnaques (Q-11).

### 2.2 Hors périmètre (V1)
- Candidature automatique à la place de l'utilisateur.
- Republication publique du contenu ; comptes multiples ; monétisation.
- Application mobile native (le tableau de bord doit toutefois être **utilisable sur téléphone**).
- Alertes en temps réel (la fraîcheur visée est de 24 h, l'email est hebdomadaire).

### 2.3 ⚠️ Règle critique : Congo-Brazzaville ≠ RDC
Plusieurs sources mélangent les deux pays (offres localisées à Kinshasa classées sous « Congo-Brazzaville », par exemple). Le système doit :
1. Valider le pays à partir de la **ville / localisation**, pas seulement du mot « Congo ».
2. Exclure par défaut : Kinshasa, Lubumbashi, Goma, Kisangani, Mbuji-Mayi, Kolwezi, Bukavu, Matadi, Kananga, etc. (sauf rubrique Hors Congo, 6.4).
3. Mettre en quarantaine (statut `a_verifier`) les offres dont le pays est ambigu, plutôt que de les publier ou de les jeter.
4. Mesurer le taux de faux positifs RDC (section 12).

---

## 3. Sources de données

Chaque source est un **connecteur** ou une **source personnalisée** (3.2). Toute source doit être validée : accessibilité technique, conditions d'utilisation, `robots.txt`, stabilité. L'utilisateur n'a pas de liste de départ (Q-06) : voici une **liste initiale proposée**, à enrichir depuis l'interface.

### 3.1 Sources initiales proposées (à valider)

| Priorité | Source | Rubrique probable | Méthode | Remarques |
|---|---|---|---|---|
| P1 | ACPE — Agence congolaise pour l'emploi (acpe.cg) | Fonction publique / Autres | HTML (listes paginées par secteur) | Source nationale de référence |
| P1 | GoAfrica (goafricaonline.com/cg/emploi) | Autres | HTML | Mélange RC / RDC → filtrage indispensable |
| P1 | ReliefWeb | ONG | API officielle (conditions d'accès à vérifier) | Désambiguïser RC / RDC |
| P2 | Pages carrières des agences ONU et grandes ONG présentes au Congo | ONG | HTML / flux | Liste à constituer |
| P2 | Presse : Les Dépêches de Brazzaville, La Semaine Africaine | Variable | RSS / HTML | Annonces parfois en images ou PDF |
| P2 | Pages carrières d'employeurs majeurs (énergie, télécoms, banques, port, brasseries) | Autres | HTML | À constituer avec l'utilisateur |
| P3 | Jooble (Congo) | Variable | À éviter sauf API partenaire | Doublons et mauvaise localisation fréquents |
| P3 | Réseaux sociaux (Facebook, groupes WhatsApp/Telegram), LinkedIn, Indeed | Variable | **Import manuel uniquement** (3.3) | Les conditions d'utilisation interdisent en général l'extraction automatique |

### 3.2 Sources personnalisées (ajout manuel — Q-06)
Depuis la page **Sources** du tableau de bord, l'utilisateur peut ajouter une source sans écrire de code. Types pris en charge :

| Type | Saisie | Fonctionnement |
|---|---|---|
| **Flux RSS / Atom** | URL du flux | Lecture directe, le plus fiable |
| **Page HTML liste** | URL + sélecteurs CSS (conteneur, titre, lien, date) | Extraction par règles ; bouton **Tester** avec aperçu avant activation |
| **Page « extraction IA »** | URL | Le texte de la page est envoyé au LLM qui renvoie des offres structurées (utile quand les sélecteurs sont trop instables) ; consomme le quota gratuit, donc réservé aux petites sources |

Chaque source a : nom, URL, type, rubrique par défaut (modifiable), fréquence (quotidienne par défaut), statut (active / en panne / désactivée), date de dernier succès, nombre d'offres collectées.

### 3.3 Import manuel (Q-07)
Pour Facebook, WhatsApp, Telegram, emails transférés ou captures : l'utilisateur **colle un texte ou une URL** dans la page **Import** ; le système extrait les champs (règles + IA), classe l'offre et l'ajoute avec la source `import_manuel`. Option V2 : coller une capture d'écran (extraction par modèle capable de lire les images).

### 3.4 Types de contenus
Pages HTML (statiques), flux RSS/Atom, API JSON, PDF à texte extractible, texte collé. **Hors V1** : pages très dynamiques nécessitant un navigateur, OCR lourd (voir 5.2 pour les solutions de repli).

### 3.5 Langues
Français et anglais (Q-08). La langue de chaque offre est détectée ; l'interface est en français.

---

## 4. Besoins fonctionnels

### 4.1 Collecte et qualité
- **F-01** Collecte quotidienne par source ; détection des nouvelles offres, des modifications et des offres disparues/expirées.
- **F-02** Extraction des champs (section 6) ; valeurs absentes laissées vides (**ne jamais inventer**).
- **F-03** Normalisation (villes, dates en Africa/Brazzaville, contrat, niveau, langue).
- **F-04** Validation du pays (règle 2.3) et déduplication (section 7).
- **F-05** Détection d'arnaques et score de fiabilité (section 8).
- **F-06** Expiration automatique à la date limite ; **purge 30 jours** (section 10).

### 4.2 Classification
- **F-07** Rubrique : `ONG`, `FONCTION_PUBLIQUE`, `AUTRES`, `HORS_CONGO` (6.4).
- **F-08** Type d'opportunité (emploi, stage, consultance, volontariat, AMI, appel d'offres, bourse).
- **F-09** Famille de métier et score de priorité (6.5).

### 4.3 Tableau de bord web (Q-10)
- **F-10** **Accueil** : nouveautés du jour, compteurs par rubrique, offres qui expirent bientôt, sources en panne.
- **F-11** **Offres** : quatre onglets (rubriques), filtres (type, métier prioritaire, ville, secteur, contrat, date limite, employeur, langue, fiabilité), recherche plein texte, tri (prioritaires d'abord, puis date limite la plus proche).
- **F-12** **Détail d'une offre** : texte, lien d'origine, score de fiabilité, score de correspondance avec le CV, boutons *Suivre*, *Adapter mon CV*, *Ignorer*.
- **F-13** **Candidatures** : suivi (F-20).
- **F-14** **Mon CV** : import des CV de référence au format PDF, un par famille de métier (F-21).
- **F-15** **Sources** et **Import** (3.2, 3.3).
- **F-16** **Paramètres** : mots-clés prioritaires, liste des employeurs et leur rubrique, destinataire de l'email, fournisseurs IA.

### 4.4 Email hebdomadaire (Q-09)
- **F-17** Un email par semaine (jour et heure configurables) : nouvelles opportunités de la semaine **par rubrique**, prioritaires en tête ; opportunités qui **expirent dans les 7 jours** ; candidatures à relancer ; sources en panne.
- **F-18** Même contenu consultable dans le tableau de bord (page « Résumé de la semaine »).
- **F-19** Export CSV des offres filtrées (optionnel).

### 4.5 Suivi de candidatures (Q-11)
- **F-20** Statuts : `a_postuler`, `postule`, `entretien`, `offre_recue`, `refuse`, `abandonne` ; date de candidature, notes, contact, version de CV utilisée, date de relance. Une offre suivie est **conservée au-delà de 30 jours** (Q-26 ✅).

### 4.6 CV et IA (Q-11)
- **F-21** **CV de référence par famille de métier** (Q-27 ✅) : jusqu'à trois CV — `communication`, `informatique`, `coordination_projet` — importés au **format PDF**. Le texte est extrait du PDF côté serveur puis stocké en texte structuré ; le PDF d'origine est conservé. **Limite connue** : l'extraction ne fonctionne que sur des PDF à texte sélectionnable (pas sur un PDF issu d'un scan) ; dans ce cas, l'application demande un autre fichier ou une saisie du texte.
- **F-22** **Mise en correspondance** offre ↔ CV : score 0–100 avec explication (points forts, compétences manquantes). Le CV utilisé est celui de la **famille de métier de l'offre** (pour une offre `autre`, le CV le plus proche, ou choix manuel). Pré-filtrage par mots-clés/embeddings pour limiter les appels IA.
- **F-23** **Adaptation du CV** à une offre : part du CV de la famille de métier concernée et propose une version reformulée et réordonnée, **exportable en PDF** avec un gabarit simple (la mise en page exacte du PDF d'origine n'est pas reproduite). **Règle impérative** : l'IA ne doit **jamais inventer** une expérience, un diplôme ou une compétence ; elle signale les écarts au lieu de les combler.
- **F-24** **Détection d'arnaques** assistée par IA en complément des règles (section 8).

---

## 5. Architecture technique

### 5.1 Contraintes de l'hébergement gratuit (vérifiées le 10/12/2026)
**Vercel n'est pas un VPS** : c'est une plateforme *serverless* (pas de processus permanent, pas de disque persistant). Cela convient à ce projet à condition de respecter les limites du plan **Hobby** :

| Contrainte | Conséquence pour Job Congo |
|---|---|
| Les tâches planifiées (cron) ne peuvent s'exécuter qu'**une fois par jour**, avec une précision d'environ ±59 min | Collecte quotidienne (cohérent avec Q-16) ; on utilise **plusieurs cron** (jusqu'à 100 par projet), un par groupe de sources |
| Durée maximale d'une fonction : **300 s** | Une exécution traite un **lot** de sources ; jamais « tout en un seul appel » |
| Quotas mensuels (CPU actif, invocations) | Surveiller la consommation ; le projet est très léger |
| Plan réservé à un usage **personnel et non commercial** | Compatible (Q-01) ; à rechiffrer si le projet devient commercial |
| Pas de disque persistant | Tout est stocké en base de données |
| Pas de navigateur sans tête (headless) pratique | Voir 5.2 pour les sites dynamiques |
| Les cron Vercel évoluent (« Schedules ») | Vérifier la syntaxe à jour dans la documentation au moment du développement |

### 5.2 Vue d'ensemble

```
Vercel Cron (quotidien, par groupes de sources)
        │
        ▼
Route Handlers Next.js  /api/cron/collect  ──►  Connecteurs ──► Normalisation ──► Déduplication
        │                                                                             │
        │            (optionnel, V4) GitHub Actions + Playwright ─► /api/ingest       │
        ▼                                                                             ▼
   Couche IA (fournisseurs gratuits, repli)  ◄────────────  Classification / Fiabilité / Matching
                                                                                      │
                                                                         Neon Postgres (gratuit)
                                                                                      │
                        Email hebdomadaire (Resend)  ◄── /api/cron/digest ──  Tableau de bord Next.js
```

**Repli pour les sites dynamiques** (V4, optionnel, 0 €) : un workflow **GitHub Actions** planifié exécute Playwright, puis envoie les offres collectées à l'endpoint `/api/ingest` de l'application, protégé par un secret. À utiliser dans la limite du quota gratuit de GitHub.

### 5.3 Stack retenue `[HYPOTHÈSE]` (Q-13)

| Couche | Choix | Remarque |
|---|---|---|
| Framework | **Next.js** (App Router) + **TypeScript** strict | Un seul projet pour l'interface et l'API ; déploiement natif sur Vercel |
| UI | Tailwind CSS + shadcn/ui | Léger, accessible, responsive |
| Base de données | **Neon Postgres** (offre gratuite permanente) | 1 Go de stockage par projet : très largement suffisant avec une conservation de 30 jours ; extensions `pg_trgm`, `unaccent`, `pgvector` disponibles |
| ORM / migrations | Drizzle ORM + `@neondatabase/serverless` | Léger, compatible serverless |
| Collecte | `fetch` + `cheerio` (HTML), `rss-parser`, extraction PDF (`unpdf` ou équivalent) | Pas de navigateur en V1 |
| Validation | `zod` (schéma strict de chaque `OffreBrute`) | |
| Export PDF du CV adapté | `@react-pdf/renderer` ou `pdf-lib`, gabarit simple sans reproduire la mise en page d'origine (H-06 ✅) | Extraction du texte des CV importés : même bibliothèque que pour les offres PDF |
| Recherche plein texte | Postgres FTS (`french` + `english`, `unaccent`) | |
| Déduplication floue | `pg_trgm` (similarité) | |
| IA | Vercel AI SDK ou client compatible OpenAI, **couche d'abstraction** | Voir 5.5 |
| Email | **Resend** (offre gratuite) | Plafonds gratuits (3 000 emails/mois, 100/jour) très au-dessus d'un email par semaine |
| Authentification | Mot de passe unique (hash) + cookie de session signé, en middleware (H-01 ✅) | Pas de comptes multiples |
| Tests | Vitest ; fixtures HTML par source | |
| Qualité | ESLint, Prettier, `tsc --noEmit`, GitHub Actions (CI) | |

### 5.4 Planification `[HYPOTHÈSE]`
Fuseau Vercel : **UTC** (Brazzaville = UTC+1).

| Tâche | Fréquence (UTC) | Rôle |
|---|---|---|
| `/api/cron/collect?group=1..n` | quotidien, échelonné (ex. 03:00, 03:20, 03:40) | Collecte d'un groupe de sources |
| `/api/cron/classify` | quotidien, après la collecte | Classification IA des offres restantes (file d'attente) |
| `/api/cron/digest` | hebdomadaire (ex. lundi 06:00) | Email de synthèse |
| `/api/cron/purge` | quotidien | Purge des données de plus de 30 jours (section 10) |

Tous les endpoints `cron` et `ingest` exigent un **secret** (en-tête d'autorisation) et refusent toute autre requête.

### 5.5 Stratégie IA gratuite (Q-15)
Le paysage des offres gratuites **change souvent** (quotas, modèles retirés, conditions). Principes :

1. **Règles d'abord, IA ensuite** : la plupart des offres se classent par règles (mots-clés, employeur connu). L'IA n'intervient que pour les cas ambigus, l'extraction difficile, le matching, l'adaptation de CV.
2. **Couche d'abstraction** : un module unique `llm/` expose `extractOffer()`, `classifyOffer()`, `scoreScamRisk()`, `matchCv()`, `adaptCv()` ; les fournisseurs sont interchangeables par configuration.
3. **Chaîne de repli** : plusieurs fournisseurs gratuits en cascade (candidats à valider au moment du développement : **Google AI Studio / Gemini**, **Groq**, **OpenRouter** modèles `:free`, **Mistral**).
4. **Contrôle des quotas** : compteur quotidien par fournisseur, mise en file d'attente, nouvelle tentative le lendemain si le quota est atteint, **cache par empreinte de contenu** (une offre n'est jamais traitée deux fois).
5. **Confidentialité** : les offres sont publiques, mais **le CV est une donnée personnelle**. Plusieurs offres gratuites peuvent utiliser les données envoyées pour améliorer leurs produits (c'est le cas des offres gratuites de Google ; Mistral conditionne son offre gratuite à un accord d'entraînement). Règle **validée** (Q-28 ✅) : **anonymiser le CV avant tout envoi** (retirer nom, email, téléphone, adresse, liens) en les remplaçant par des **jetons** (`{{NOM}}`, `{{EMAIL}}`, `{{TEL}}`…) réinjectés localement dans la réponse de l'IA ; ne jamais envoyer de pièces d'identité ou de documents sensibles. Les noms d'employeurs et de diplômes restant visibles, l'anonymisation réduit le risque sans l'annuler.
6. Les modèles locaux (Ollama) ne sont utilisables que si l'application tourne sur une machine personnelle ; ils ne conviennent pas à un déploiement Vercel.

### 5.6 Sécurité
- Secrets uniquement dans les variables d'environnement Vercel ; fichier `.env.example` sans valeur réelle dans le dépôt.
- Application **non indexée** (balise `noindex`, `robots.txt` restrictif), accès protégé par mot de passe.
- Aucune donnée de CV dans les journaux ; sauvegarde par un bouton **« Exporter » (JSON)** dans le tableau de bord, à utiliser une fois par mois, complété par l'historique de restauration de Neon ; pas de tâche planifiée supplémentaire (H-04 ✅).

---

## 6. Modèle de données

### 6.0 Correspondance des noms (H-03)
Ce document utilise des noms français ; le code et la base utilisent l'anglais. Correspondance de référence (à compléter par Claude Code dans `src/db/` au fil du développement) :

| Document (FR) | Code / base (EN) |
|---|---|
| `offre` | `job_offers` |
| `source` | `sources` |
| `employeur` | `employers` |
| `candidature` | `applications` |
| `cv` | `resumes` |
| `execution_collecte` | `collection_runs` |
| `usage_llm` | `llm_usage` |
| `parametre` | `settings` |
| `titre`, `description`, `ville`, `pays` | `title`, `description`, `city`, `country` |
| `rubrique` (`ONG`, `FONCTION_PUBLIQUE`, `AUTRES`, `HORS_CONGO`) | `category` (`NGO`, `PUBLIC_SECTOR`, `OTHER`, `OUTSIDE_CONGO`) |
| `type_opportunite`, `type_contrat`, `famille_metier` | `opportunity_type`, `contract_type`, `job_family` |
| `date_publication`, `date_limite` | `published_at`, `deadline` |
| `empreinte_contenu`, `doublon_de` | `content_hash`, `duplicate_of` |
| `statut` (`nouvelle`, `a_verifier`, `en_panne`…) | `status` (`new`, `to_review`, `broken`…) |
| `score_fiabilite`, `score_cv`, `score_priorite` | `reliability_score`, `resume_score`, `priority_score` |

Les libellés affichés dans l'interface restent en français.

### 6.1 Entité `offre`

| Champ | Type | Notes |
|---|---|---|
| `id` | UUID | |
| `source_id` | FK | Source d'origine (connecteur, personnalisée ou import manuel) |
| `url` / `url_canonique` | texte | URL nettoyée des paramètres de suivi |
| `reference_source` | texte | Identifiant côté source si disponible |
| `titre` | texte | |
| `employeur_id` | FK | Table `employeur` (rubrique par défaut) |
| `description` | texte | Texte nettoyé (pas de HTML brut conservé) |
| `pays` / `ville` / `region` | texte | Pays validé (2.3) |
| `rubrique` | enum | `ONG`, `FONCTION_PUBLIQUE`, `AUTRES`, `HORS_CONGO` (6.4) |
| `type_opportunite` | enum | emploi, stage, consultance, volontariat, ami, appel_offres, bourse, autre |
| `type_contrat` | enum | CDI, CDD, intérim, autre, inconnu |
| `secteur` | texte | Référentiel interne (6.3) |
| `famille_metier` | enum | communication, informatique, coordination_projet, autre |
| `prioritaire` / `score_priorite` | bool / 0–100 | 6.5 |
| `niveau_etudes` / `experience_requise` | texte | |
| `salaire_texte` | texte | Mention brute, jamais inventée |
| `date_publication` / `date_limite` | date | |
| `mode_candidature` | texte | Email, formulaire, dépôt physique… |
| `langue` | texte | fr / en |
| `empreinte_contenu` | hash | Détection des modifications et cache IA |
| `statut` | enum | `nouvelle`, `active`, `modifiee`, `expiree`, `a_verifier`, `rejetee`, `suspecte`, `ignoree` |
| `score_fiabilite` | 0–100 | Section 8 |
| `score_cv` | 0–100 nullable | Correspondance avec le CV |
| `doublon_de` | FK nullable | Offre « maîtresse » |
| `premiere_vue_le` / `derniere_vue_le` | datetime | |

### 6.2 Autres entités
`source` (type, configuration, rubrique par défaut, santé), `employeur` (nom normalisé, rubrique par défaut, alias), `candidature` (offre, statut, dates, notes, version de CV), `cv` (un CV de référence par famille de métier : PDF d'origine, texte extrait ; versions adaptées liées à une offre), `execution_collecte` (journal par source), `usage_llm` (compteurs par fournisseur et par jour), `parametre`. **Pas d'entité `utilisateur`** : usage mono-utilisateur.

### 6.3 Référentiel de classification
Secteurs adaptés au marché congolais : pétrole/gaz/énergie, BTP/travaux publics, forêt/bois, banque/finance, télécoms/IT, ONG/humanitaire/développement, santé, éducation/formation, commerce/distribution, transport/logistique/port, hôtellerie/restauration, communication/médias, administration publique, agriculture, etc. Tous les secteurs sont collectés (Q-03) : le référentiel sert à **classer**, pas à filtrer.

### 6.4 Rubriques (Q-03, Q-05, Q-22, Q-25 ✅)
Chaque opportunité appartient à **une seule** rubrique :

| Rubrique | Contenu | Exemples |
|---|---|---|
| `ONG` | Organisations internationales, services des Nations unies, ONG (internationales ou nationales) | PNUD, UNICEF, PAM, FAO, OMS, HCR, OIM, CRS, ACTED… |
| `FONCTION_PUBLIQUE` | Administration publique | Ministères, concours de la fonction publique, collectivités locales |
| `AUTRES` | Toutes les autres offres situées au Congo | Entreprises privées, banques, télécoms, énergie, BTP… |
| `HORS_CONGO` | Postes hors du Congo mais ouverts aux candidats congolais, postes régionaux, télétravail | Poste régional Afrique centrale, poste à l'étranger ouvert aux candidats africains |

**Ordre d'affectation** :
1. Poste situé hors du Congo et **éligible** (critères ci-dessous) → `HORS_CONGO`.
2. Employeur répertorié ONG / organisation internationale / agence ONU → `ONG`.
3. Employeur répertorié administration publique → `FONCTION_PUBLIQUE`.
4. Sinon → `AUTRES`.
5. Employeur inconnu ou ambigu → `AUTRES` avec drapeau `rubrique_a_verifier` ; la correction manuelle est mémorisée dans `employeur`.

**Cas limites validés (Q-22 ✅)** :
- Ambassades, délégations, agences de coopération, bailleurs de fonds → `ONG`.
- Établissements publics administratifs (universités publiques, hôpitaux publics, agences nationales comme l'ACPE) → `FONCTION_PUBLIQUE`.
- Sociétés d'État à vocation commerciale (énergie, télécoms, port…) → `AUTRES`.

**Critères d'éligibilité `HORS_CONGO`** (Q-25 ✅) : au moins un des critères suivants doit être explicite dans l'offre : (a) télétravail ouvert depuis le Congo ou l'Afrique ; (b) poste régional ou multi-pays incluant le Congo-Brazzaville ou l'Afrique centrale ; (c) poste dans un autre pays ouvert aux ressortissants congolais ou aux candidats africains/internationaux. Sinon, l'offre est exclue.

### 6.5 Métiers prioritaires (Q-03, Q-24 ✅)
Trois familles reçoivent un **score de priorité**.

| Famille | Mots-clés (français) | Mots-clés (anglais) |
|---|---|---|
| `communication` | communication, chargé(e) de communication, community manager, réseaux sociaux, relations publiques, presse/médias, rédacteur/rédactrice, graphiste, vidéo/montage, plaidoyer, marketing digital | communications officer, media, content, social media, advocacy, digital marketing |
| `informatique` | développeur, ingénieur logiciel, administrateur systèmes/réseaux, data analyst, base de données, cybersécurité, support informatique, DevOps, ERP | software developer, IT officer, system administrator, data analyst, cybersecurity, helpdesk |
| `coordination_projet` | chef de projet, coordinateur/coordinatrice, gestionnaire de projet ou de programme, responsable de programme, **suivi-évaluation (S&E)**, redevabilité | project manager, project coordinator, program officer, programme manager, **MEAL**, MEL, monitoring and evaluation |

**Score** : un mot-clé dans le **titre** pèse plus qu'un mot-clé dans la description (ex. +60 / +20, plafonné à 100) ; seuil `prioritaire` à calibrer sur des offres réelles ; un titre peut relever de plusieurs familles. Les listes sont modifiables dans **Paramètres**.
**Tri** : dans chaque rubrique, `prioritaire` d'abord, puis date limite la plus proche.

---

## 7. Déduplication

1. **URL canonique** : suppression des paramètres de suivi, normalisation.
2. **Empreinte exacte** : hash de (`titre` normalisé + `employeur` normalisé + `ville`).
3. **Similarité approchée** : `pg_trgm` sur titre + employeur (seuil initial ≈ 0,90, à calibrer sur des cas réels).
4. **Fusion** : une offre « maîtresse » (source la plus fiable/complète) ; les autres sont rattachées (`doublon_de`) et leurs sources conservées.
5. Les cas douteux (similarité entre 0,80 et 0,90) sont listés pour revue manuelle.

---

## 8. Fiabilité et détection d'arnaques (Q-11)

Les fausses offres (frais demandés au candidat, contact uniquement par messagerie instantanée, entreprise introuvable, promesses irréalistes) sont un risque réel. Le **score de fiabilité** combine :

- **Règles (prioritaires, sans IA)** : mention de frais de dossier/formation/visa à payer ; demande de virement ou de mobile money ; employeur introuvable ; email gratuit pour une grande entreprise ; contact exclusif WhatsApp/Telegram ; salaire disproportionné ; urgence artificielle.
- **Signaux positifs** : source officielle, employeur répertorié, date limite cohérente, offre vue sur plusieurs sources fiables.
- **Analyse IA** (F-24) pour les cas intermédiaires.

Les offres sous un seuil sont `suspecte` : affichées avec un avertissement visible, **exclues de l'email hebdomadaire** par défaut.

---

## 9. Règles de collecte responsable (non négociables)

1. Respecter `robots.txt` et les conditions d'utilisation ; documenter la décision source par source dans `docs/sources/<source>.md`.
2. Ordre de préférence : API officielle > flux RSS > HTML public.
3. `User-Agent` explicite avec un contact.
4. Cadence limitée par domaine (ex. 1 requête toutes les 2 à 5 s), cache HTTP (`ETag`, `If-Modified-Since`).
5. Jamais de contournement d'authentification, de CAPTCHA ou de blocage.
6. Rien derrière un compte utilisateur.
7. Retrait immédiat d'une source qui en fait la demande.

---

## 10. Données personnelles, conservation et cadre légal (Q-17, Q-18)

- **Conservation de 30 jours** : les offres expirées ou plus vues depuis 30 jours sont **purgées automatiquement** (job `purge`). Exceptions (Q-26 ✅) : offres liées à une **candidature** ou marquées *suivies*, **CV** et paramètres, conservés jusqu'à suppression manuelle.
- **Contenu privé** : aucune republication ; application protégée par mot de passe et non indexée.
- **Données personnelles** : (a) contacts de recruteurs dans les offres : ne conserver que ce qui sert à postuler ; (b) **CV de l'utilisateur** : donnée personnelle sensible pour lui, traitée selon 5.5 (anonymisation avant envoi à une IA).
- Vérifier avec un juriste les obligations de la loi congolaise sur la protection des données personnelles (loi n° 29-2019, **à vérifier**) si le projet évolue. Ce document n'est pas un avis juridique.
- Droit d'auteur : usage strictement personnel → risque réduit. Si le projet s'ouvre un jour à d'autres personnes, tout le volet légal est à réexaminer.

---

## 11. Exigences non fonctionnelles

| Domaine | Exigence initiale `[HYPOTHÈSE]` |
|---|---|
| Coût | **0 €** : aucun service payant obligatoire |
| Fraîcheur | Une nouvelle offre visible sous 24 h |
| Disponibilité | Best effort (usage personnel) |
| Résilience | La panne d'une source n'affecte pas les autres ; alerte dans le tableau de bord et dans l'email |
| Performance | Pages < 2 s ; recherche < 1 s |
| Sobriété | Respect des quotas gratuits ; surveiller le stockage Neon et les invocations Vercel |
| Maintenabilité | Ajouter un connecteur = 1 fichier + 1 fiche source + 1 test |
| Accessibilité | Interface responsive, utilisable sur téléphone avec une connexion lente |
| Sécurité | Section 5.6 |

---

## 12. Indicateurs de succès (Q-19 ✅)

Critères proposés puis **validés par l'utilisateur** (Q-19) :

1. **Couverture** : sur un échantillon de 20 offres trouvées manuellement, au moins 90 % sont déjà dans Job Congo.
2. **Pertinence** : les offres prioritaires (communication, informatique, coordination de projet) sont toutes visibles en tête de leur rubrique.
3. **Bruit** : moins de 3 % de doublons visibles et moins de 2 % d'offres RDC passées à tort.
4. **Utilité de l'email** : l'email hebdomadaire est lu et contient au moins une opportunité intéressante sur la plupart des semaines.
5. **Fiabilité technique** : au moins 95 % des collectes réussies ; aucune source en panne plus de 7 jours sans alerte.

---

## 13. Calendrier (budget 0 €) — validé (Q-20 ✅)

L'utilisateur n'a pas de contrainte de date ; le calendrier ci-dessous est **validé** (10/12/2026). Hypothèses de calcul : environ **6 à 8 heures de travail par semaine** avec Claude Code, période des fêtes (fin décembre) à rythme réduit.

| Phase | Période proposée | Contenu | Jalon |
|---|---|---|---|
| **0 — Cadrage** | 10 – 13 déc. 2026 | Valider ce document ; créer les comptes gratuits (GitHub, Vercel, Neon, Resend, clé d'API IA) ; rédiger les fiches légales des 3 premières sources | Comptes prêts, dépôt créé |
| **1 — MVP** | 14 déc. 2026 – 10 janv. 2027 | **Tranche verticale d'abord** (d'ici le 20 déc. environ) : authentification + base + **un** connecteur (ACPE) + liste dans le tableau de bord, **déployé**. Puis : GoAfrica et ReliefWeb, normalisation, rubriques par règles, métiers prioritaires, déduplication niveaux 1–2, cron quotidien, filtres | **Jalon 1** : Job Congo collecte chaque jour et les offres sont consultables |
| **2 — Confort** | 11 – 31 janv. 2027 | Email hebdomadaire, sources personnalisées, import manuel, validation RC/RDC, déduplication floue, purge à 30 jours, suivi de candidatures | **Jalon 2** : usage hebdomadaire complet, sans IA |
| **3 — IA** | 1er – 28 févr. 2027 | Couche IA gratuite avec repli et quotas, anonymisation, extraction de secours, détection d'arnaques, import des trois CV PDF, mise en correspondance, adaptation du CV et export PDF | **Jalon 3** : matching et adaptation de CV |
| **4 — Finitions** | À partir de mars 2027, selon besoin | Sites dynamiques (GitHub Actions + Playwright), PDF scannés et images, export CSV, supervision | — |

**Règles de pilotage** :
1. Livrer par **tranches verticales** : chaque phase est déployée et utilisable avant de passer à la suivante.
2. Ne démarrer une phase que si le jalon précédent est atteint.
3. En cas de retard de plus de deux semaines, **retirer des fonctions de la phase** plutôt que prolonger. Ordre de sacrifice proposé : export CSV, déduplication floue, analyse IA des arnaques (les règles restent).
4. Les phases 1 et 2 ne dépendent d'aucune API d'IA : le service reste utile même si les quotas gratuits évoluent.

---

## 14. Questions et décisions

### 14.1 Questions résolues ✅

| N° | Sujet | Décision |
|---|---|---|
| Q-01 / Q-02 | Usage | Personnel, un seul utilisateur |
| Q-03 | Périmètre | Tous niveaux et secteurs ; priorité communication, informatique, coordination de projet ; rubriques ONG / Fonction publique / Autres |
| Q-04 | Types | Toutes les opportunités |
| Q-05 | Postes hors Congo | **Rubrique séparée** `HORS_CONGO` |
| Q-06 | Sources | Aucune liste de départ ; **ajout manuel de sources** dans l'interface |
| Q-07 | Réseaux sociaux | Import manuel accepté |
| Q-08 | Langues | Français et anglais |
| Q-09 | Notification | Email, **hebdomadaire** |
| Q-10 | Interface | Tableau de bord web |
| Q-11 | Fonctions | Suivi de candidatures, adaptation de CV par IA, mise en correspondance avec un CV, détection d'arnaques |
| Q-13 | Développement | Le propriétaire, avec Claude Code ; Next.js + TypeScript |
| Q-14 | Hébergement | Vercel, budget 0 € |
| Q-15 | IA | API gratuite, avec repli |
| Q-16 | Fraîcheur | 24 h |
| Q-17 | Conservation | 1 mois |
| Q-18 | Confidentialité | Contenu privé |
| Q-21 | Nom / langue | « Job Congo » ; documentation en français |
| Q-22 | Cas limites de rubriques | Validés |
| Q-23 | Villes | Toutes |
| Q-24 | Mots-clés | Validés ; suivi-évaluation ajouté |
| Q-19 | Critères de succès | Les cinq critères de la section 12 sont validés |
| Q-25 | Rubrique Hors Congo | Critères d'éligibilité validés (6.4) |
| Q-26 | Conservation | Offres suivies ou liées à une candidature, et CV, conservés au-delà de 30 jours |
| Q-27 | CV | Un CV de référence par famille de métier, au format PDF |
| Q-28 | CV et IA gratuite | Anonymisation avant envoi acceptée |
| Q-20 | Calendrier | Proposition de la section 13 validée |

### 14.2 Questions encore ouvertes
Aucune.

### 14.3 Hypothèses validées (10/12/2026) ✅
- **H-01** Authentification par mot de passe unique (hash) et cookie de session signé.
- **H-02** Adresse gratuite en `*.vercel.app` ; un nom de domaine pourra être ajouté plus tard.
- **H-03** **Code et base de données entièrement en anglais** (tables, champs, variables, fonctions) ; interface et documentation en français. La correspondance entre les noms français de ce document et les noms du code est donnée en 6.0.
- **H-04** Sauvegarde : bouton « Exporter » (JSON) dans le tableau de bord, mensuel et manuel, plus l'historique de restauration de Neon.
- **H-05** Les PDF de CV sont stockés directement en base (aucun service de fichiers supplémentaire).
- **H-06** Le CV adapté est exporté en PDF avec un gabarit simple, sans reproduire la mise en page du CV d'origine.

---

## 15. Instructions pour Claude Code et conventions de développement

1. **Lire ce fichier en entier avant de coder.** En cas de contradiction entre une demande orale et ce fichier, signaler l'écart avant d'agir.
2. **Ne rien inventer** : champs absents laissés vides ; hypothèses signalées ; pas de dépendance ni de service payant sans accord explicite.
3. **Un connecteur = un contrat** : retourne des `OffreBrute` validées par `zod` ; aucune logique de déduplication ou de classification dans un connecteur.
4. **Tests** : chaque connecteur a des fixtures HTML sauvegardées ; un test échoue si le nombre d'offres extraites tombe à zéro.
5. **Alerte de rupture** : 0 résultat ou format inattendu → source marquée `en_panne` et signalée dans le tableau de bord et l'email.
6. **Serverless** : pas de fichier persistant, pas d'état en mémoire entre appels, chaque cron traite un lot borné (< 300 s) et est **idempotent** (relancer ne crée pas de doublons).
7. **Quotas IA** : toute fonction IA passe par la couche `llm/` (cache par empreinte, compteur, repli) ; jamais d'appel direct dispersé dans le code.
8. **CV** : anonymisation avant envoi à une IA ; jamais dans les journaux ; jamais d'invention d'expérience dans une adaptation.
9. **Fuseaux** : stockage en UTC, affichage en Africa/Brazzaville.
10. **Secrets** : variables d'environnement uniquement ; `.env.example` à jour ; endpoints `cron` et `ingest` protégés.
11. **Commits** courts et atomiques ; une source ajoutée = une branche + une fiche `docs/sources/`.
12. **Définition de « terminé »** pour une source : fiche légale remplie, connecteur testé, déduplication vérifiée, santé visible dans le tableau de bord.

**Structure de dépôt proposée** `[HYPOTHÈSE]` :
```
job-congo/
├─ INST-EMPLOI-CG.MD
├─ CLAUDE.md                  # renvoie vers INST-EMPLOI-CG.MD
├─ docs/sources/              # une fiche par source
├─ src/
│  ├─ app/                    # pages (dashboard) et route handlers (/api/cron, /api/ingest)
│  ├─ connectors/             # un fichier par source
│  ├─ pipeline/               # normalisation, rubriques, métiers prioritaires, déduplication
│  ├─ llm/                    # couche IA : fournisseurs, quotas, cache, anonymisation
│  ├─ db/                     # schéma Drizzle, migrations
│  ├─ email/                  # gabarit de l'email hebdomadaire
│  └─ lib/
├─ tests/fixtures/
├─ vercel.json                # définition des cron
└─ .env.example
```

---

## 16. Journal des décisions

| Date | Décision | Statut |
|---|---|---|
| 2026-12-10 | Création du cadrage initial (v0.1) | Brouillon |
| 2026-12-10 | Usage personnel, un seul utilisateur ; priorité communication / informatique / coordination de projet ; rubriques ONG / Fonction publique / Autres ; tous types d'opportunités (v0.2) | Décidé |
| 2026-12-10 | Postes hors Congo → rubrique séparée `HORS_CONGO` ; cas limites de rubriques validés ; toutes les villes ; suivi-évaluation ajouté (v0.3) | Décidé |
| 2026-12-10 | Sources personnalisées et import manuel ; français + anglais ; email hebdomadaire ; tableau de bord web | Décidé |
| 2026-12-10 | Stack Next.js + TypeScript sur Vercel (Hobby), Neon, Resend, IA gratuite avec repli ; budget 0 € ; fraîcheur 24 h ; conservation 30 jours ; contenu privé | Décidé |
| 2026-12-10 | Nom du projet : **Job Congo** ; documentation en français | Décidé |
| 2026-12-10 | Critères de succès validés (Q-19) ; critères `HORS_CONGO` validés (Q-25) ; conservation prolongée pour offres suivies et CV (Q-26) | Décidé |
| 2026-12-10 | CV : un PDF par famille de métier (Q-27) ; anonymisation avant IA gratuite acceptée (Q-28) | Décidé |
| 2026-12-10 | Cadrage finalisé (v0.4) | Décidé |
| 2026-12-10 | v0.5 : calendrier validé (Q-20) ; hypothèses H-01 à H-06 validées, dont code et base en anglais (H-03) | Décidé |
| 2026-12-10 | Page **Sources** (RSS et pages HTML de liste, bouton Tester) avancée de la phase 2 à la phase 1 ; l'extraction IA reste en phase 3 | Décidé |

---

## Annexe A — Références vérifiées le 10/12/2026 (à re-vérifier avant le développement)

- Vercel — cron jobs, limites par plan : https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing
- Vercel — plan Hobby (usage non commercial, durée de fonction, quotas) : https://vercel.com/docs/plans/hobby
- Neon — limites du plan gratuit : https://neon.com/faqs/free-plan-limits-and-quotas
- Resend — quotas gratuits : https://resend.com/docs/knowledge-base/account-quotas-and-limits
- Google Gemini API — offre gratuite et utilisation des données : https://ai.google.dev/gemini-api/docs/pricing
- Comparatif d'API LLM gratuites (limites et politique de données) : https://openrouter.ai/blog/tutorials/free-llm-apis-compared/
