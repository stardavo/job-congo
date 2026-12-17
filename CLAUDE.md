# Job Congo — instructions pour Claude Code

@AGENTS.md

**Avant toute modification, lire `INST-EMPLOI-CG.MD` en entier** (en particulier la section 15). C'est la référence du projet ; en cas de contradiction avec une demande orale, signaler l'écart avant d'agir.

Rappels essentiels :
- Interface et documentation en français ; code et base de données en anglais (correspondance en section 6.0).
- Un connecteur renvoie des `RawOffer` validées par zod (`src/connectors/types.ts`) ; jamais de classement ni de dédoublonnage dans un connecteur.
- Chaque connecteur a des fixtures dans `tests/fixtures/<source>/` et une fiche `docs/sources/<source>.md`.
- Serverless : aucun état entre deux appels, lots bornés sous 300 s, collecte idempotente.
- Budget 0 € : aucune dépendance ni service payant sans accord explicite.
- Vérifications avant de livrer : `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.
