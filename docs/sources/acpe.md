# Fiche source — ACPE (Agence congolaise pour l'emploi)

| Élément | Valeur |
|---|---|
| URL | https://www.acpe.cg/offres-emplois |
| Statut | Active (connecteur `src/connectors/acpe.ts`, groupe de collecte 1) |
| Méthode | HTML public (pas d'API ni de flux RSS connus) |
| `robots.txt` (vérifié le 10/12/2026) | `User-agent: * / Disallow:` → aucune restriction |
| Conditions d'utilisation | Aucune page de CGU trouvée sur le site au 10/12/2026 ; contenu public, usage strictement personnel, jamais republié |
| Authentification | Aucune : seules les pages publiques sont lues (la candidature, elle, se fait sur le compte ACPE de l'utilisateur) |
| Volume | ~12 offres par page, triées de la plus récente à la plus ancienne (environ 340 pages au total) |
| Cadence | 1 fois par jour ; 3 pages de liste + au plus 40 pages de détail par passage ; 2,5 s entre deux requêtes |
| Rubrique | Décidée par l'employeur (la plupart → Autres) |
| Pays | Source nationale : Congo-Brazzaville par défaut, ville vérifiée |

## Structure observée (10/12/2026)
- **Liste** : `.job-card` → employeur (`.company-info h5`), ville (`.company-info small`), étiquettes `li.job-cats` (ville, contrat, salaire), titre (`h4 a`), date limite (`.job-price`, format JJ-MM-AAAA), lien `/details-offre-emplois/<id>`.
- **Détail** : bloc « Informations clés » (`.list-group-item` : Référence, Type de contrat, Expérience, Salaire, Publiée le, Date limite, Ville, Secteur) et description (`.offre-consultation__main .card-body`).

## Fixtures
`tests/fixtures/acpe/list.html` et `detail-4998.html`, capturées le 10/12/2026. À rafraîchir si le site change ; le test échoue si 0 offre est extraite.

## Contact / retrait
En cas de demande de l'ACPE, désactiver la source immédiatement (`sources.enabled = false`) et retirer le connecteur.
