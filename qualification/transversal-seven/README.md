# Recette commune des sept BLOCKS — 03/12/2026

FORGE #135/#136/#137/#141. Qualification technique, indépendante de STUDIO.
Sept checkouts aux commits exacts de candidates.lock.json (47 fichiers dont
les Git blob SHA ont été vérifiés à la source, puis SHA-256 verrouillés).
Aucun téléchargement ou accès aux PWA LIVE dans la recette.

```sh
export LINK_MAIN_DIR=/path/to/link-main
export LINK_CONTEXT_DIR=/path/to/link-context-candidate
export LINK_CAPTURE_DIR=/path/to/link-capture-candidate
export LINK_STOCK_DIR=/path/to/link-stock-candidate
export RITUELS_STOCK_DIR=/path/to/rituels-stock-candidate
export CORTEX_STOCK_DIR=/path/to/cortex-stock-candidate
export CENTER_CONTEXT_DIR=/path/to/center-context-candidate
node --test qualification/transversal-seven/flow.test.mjs \
 "$LINK_MAIN_DIR/tests/actions-events.test.mjs" \
 "$LINK_MAIN_DIR/tests/automations.test.mjs" \
 "$LINK_MAIN_DIR/tests/relation.test.mjs" \
 "$LINK_MAIN_DIR/tests/transversal-integration.test.mjs" \
 "$LINK_MAIN_DIR/tests/spotlight.test.mjs" \
 "$LINK_MAIN_DIR/tests/spotlight-cortex.test.mjs"
```

Résultat local : 32/32 (27 contrôles historiques aux commits exacts et
5 nouveaux scénarios inter-capacités). Node 24, vraies migrations SQL
en mémoire, adaptateur D1 minimal, authentification injectée avec
identités fictives ; ni workerd complet, ni authentification production,
ni PWA iPhone. Les trois migrations candidates 0027, 0028 et 0029
coexistent avec les tables de leurs pilotes existants.
Le test de contrat ne fusionne pas les patches Worker divergents :
rebaser et vérifier leur composition avant une promotion commune.

| BLOCK | Épreuve |
|---|---|
| ACTIONS/EVENTS | Manifeste exact, actor, refus par défaut, idempotence ; source stock réelle candidate, suggestion bornée |
| AUTOMATIONS | Suggestion sans handler, confirmation/révocation et anti-doublon avec moteur de référence ; aucun moteur distribué général |
| RELATION | Découverte et projection, contrats/droits indépendants, pas d'usage implicite |
| SPOTLIGHT | Permissions séparées et génération, classement/accents, titres CORTEX déjà consentis ; indépendance CONTEXT |
| TIMELINE | Étape réelle allowlistée, anti-doublon, consentement historique conservé ; pas de trace de création pour une suggestion |
| CAPTURE | Migration 0027 et droit distinct fermé malgré autre pilote actif ; les suites E2E CAPTURE restent dans leurs dossiers propres |
| CONTEXT | Route candidate authentifiée, signal voyage, droit séparé de SPOTLIGHT, révocation, aucun déclenchement |

## État d'adoption (pas un avis de publication)

- BLOCKS 0.32.0 : sources communes validées LAB, 127 tests déjà verts.
- ACTIONS/AUTOMATIONS/RELATION : surface passive LINK LIVE, pilote RDV → tenue
  déjà testé par Léo ; nouveau pilote stock → suggestion, modules clients non
  montés ; pas d'activation automatique.
- SPOTLIGHT/TIMELINE : pilotes LIVE existants, pas de nouveau droit ni source
  dans cette recette. La suite teste explicitement qu'une suggestion ne crée
  ni résultat de recherche ni trace de réalisation.
- CAPTURE : LINK #32 / CENTER #1 / CORTEX #16 / FORGE #142 ; route candidat,
  D1 local workerd qualifié, transaction native IndexedDB en navigateur ;
  intégration du vrai formulaire, décision de migration/rollback et essai
  iPhone restent à faire (risque v3 / clients v2).
- CONTEXT : LINK #33, 15/15 tests ciblés, CI complète verte,
  flag fermé, migration 0028 non appliquée. Lecteur CENTER candidat #2 (3/3 tests) intégré à la recette ; écran
  propriétaire et vue CENTER non montés ; workerd qualifié dans LINK #35, cadence de fraîcheur à confirmer.
- RITUELS → CORTEX : LINK #34, RITUELS #16, CORTEX #17. 6/6 tests ciblés,
  CI des trois verte. Flag fermé, migration 0029 non appliquée. Source
  et preset propriétaires isolés : intégration transactionnelle/outbox
  durable, formulaire et recette appareil restent nécessaires.

## Qualification cumulative complémentaire (03/12/2026)

- LINK #35 réunit les trois routes : 208/208 tests standards, 9/9 scénarios
  workerd/D1 verts et audit de dépendances de test corrigé. Les 3 migrations
  ont aussi été rejouées sur un clone local de structure, sans données réelles :
  4/4 scénarios, cinq tables vides et deux index ajoutés, anciennes structures
  et fixtures préservées. Les preuves de schéma restent dans le dépôt LINK privé.
- Les sources et 47 empreintes de **cette** recette restent les mêmes ; les
  checkouts privés ne sont pas téléchargés par la CI publique FORGE.
- PR #143 empilée temporairement sur la correction technique FORGE #144,
  candidat 0.10.4 non déployé. Ce dernier réconcilie les métadonnées et le
  guard de release, sans intégrer de BLOCKS ni changer la DA. Après fusion
  approuvée de #144, retargeter #143 vers main ; aucune fusion pendant STUDIO.

Avant activation : contrôles de migrations/rollback D1 et IDB, consentements
explicites, relecture droits et révocations, tests PWA iPhone. Sur décision de
Léo du 03/12, l'intégration dans les apps est reportée à la fin de STUDIO.

