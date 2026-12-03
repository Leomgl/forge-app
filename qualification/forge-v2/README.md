# FORGE 2.0 — Qualification isolée / prototype 01
**Suivi : FORGE #146.** Feu vert Léo du 03/12/2026. Candidat de conception et de projection, pas une release. Le fichier `preview.html` est une démonstration autonome (aucune dépendance externe) ; l'ouvrir dans un navigateur local. Toutes les valeurs et tous les numéros #900x sont fictifs, jamais des tickets GitHub réels. La simulation de checkpoint vit seulement en mémoire, disparaît au rechargement et ne modifie pas les tickets.

## Périmètre de la tranche
- Cockpit, roadmap et détail des phases, dépendances, tickets et filtres, fiches d'apps, réglages et journal ; navigation 5 onglets pensée uniquement pour iPhone.
- Moteur pur de projection : statuts et calcul de progression, preuve des gates et relations ticket-phase ; rejet des dépendances circulaires et références invalides.
- Détail ticket ↔ roadmap ↔ checkpoint, simulation d'ajout append-only et réinitialisation fictive.
- Graphite sombre et signal orange INFRA, d'après le référentiel validé STUDIO `public/logo-families.json` (logos-r4, LOGO-04, FORGE #FF6B28). Le F. en haut est un signe provisoire, pas l'emblème enclume validé. DA de l'interface non validée ; ne pas publier le logo de substitution. Assets définitifs et conception à soumettre à STUDIO.
- Aucun montage dans l'app actuelle. Pas d'appel API, ressource Cloudflare, cookie, OAuth, service worker, stockage local, formulaire d'écriture GitHub, changement de LINK/BLOCKS/STUDIO/LAB. Les icônes de la maquette ne sont pas un nouveau module partagé. Le shell et les Réglages définitifs devront importer les modules BLOCKS versionnés, sans duplication.

## Contrat candidat (à valider avant intégration)
GitHub Issues de Leomgl/forge-app reste l'autorité. Ne jamais réécrire en masse ni renuméroter les anciens tickets. Exclure les PR, archives < #40 et données non récupérées. Lire FORGE_META format 3 avec compatibilité non destructive ; une issue ouverte reste à faire sauf workflow=doing. Une issue fermée "not_planned"/"duplicate" n'est pas une livraison. Une issue absente ou un état non reconnu est à vérifier.

Une roadmap est un objet distinct du ticket, avec ID stable, titre, périmètre, priorité, prochaine action et phases ordonnées. Phase : ID, titre, identifiants de tickets, dépendances par ID et critères de validation typés. Le ticket est conservé dans GitHub, avec références par numéro, jamais recopié comme donnée mutable. Projection : une phase est validée si tous ses tickets sont terminés, toutes ses preuves présentes et dépendances validées ; une fermeture GitHub seule n'atteste pas une recette physique. La vue affiche les critères satisfaits/attendus et le nombre de phases validées/total, pas une estimation du temps ou du coût. Les tickets liés plusieurs fois ne sont comptés qu'une fois dans le récap d'une roadmap. Un blocage, une annulation ou une preuve absente reste visible. Une phase vide ne vaut pas 100 %.

### Persistance à qualifier (non implémentée)
Proposition : descriptor versionné `FORGE_ROADMAP_V1` dans une issue maître par roadmap ; validation de schéma stricte, identifiants stables, références existantes, contrôle d'actualisation et conflit explicite via le Worker existant. Ne pas réécrire le journal existant ; lors du raccordement, examiner la pertinence d'un manifeste séparé en commentaire append-only ou d'un patch borné sur le seul descriptor. Aucun changement de format historique avant recette de compatibilité. La première intégration réelle sera **lecture seule** et tolérante aux données partielles, avec origine et fraîcheur affichées. Ne pas ouvrir de nouvelle base de données.

Un checkpoint est une **entrée additionnelle** : ID stable, date (UTC), numéro de ticket, fait, tests, décision/validation (ou "non applicable" explicite), risques/limites, références commit/PR/version, prochaine action. La chronologie est dérivée des commentaires structurés ; les commentaires libres existants restent visibles et inchangés. Pour la future API, proposer un commentaire contenant un marqueur versionné `FORGE_CHECKPOINT_V1`, plus rendu Markdown normal. Écriture authentifiée, validation du ticket et de la taille, identifiant d'opération stable et relecture après timeout avant retry ; dédupliquer par ID à la lecture, signaler si le même ID a un contenu différent. Ne pas promettre exactement-once sur GitHub si deux écritures concurrentes restent possibles ; aucune mise à jour concurrente du corps du ticket. Les preuves peuvent référencer les tests techniques, la décision explicite de Léo, ou une release observée ; ne jamais déduire une recette iPhone à partir d'une CI verte. Pas de secrets, données métier ni identités privées dans ces issues publiques.

Pour la fiche app, releases et recettes, rattacher GitHub commit/release et preuve de déploiement à l'app, distinguer version documentée/candidate/production et recette en attente/validée. Ne pas inventer l'état d'un Worker à partir d'une version GitHub. Les modules Journal, Décisions et Recettes sont des projections de ces mêmes entrées, pas des copies à maintenir. Les champs prochaine intervention et blocages peuvent venir du dernier checkpoint applicable. Conflits ou fraîcheur inconnue affichés explicitement.

## Reproduire et qualifier
```sh
cd qualification/forge-v2
node build-preview.mjs
node --test engine.test.mjs ui.test.mjs
```
Le build génère `preview.html` autonome. Moteur 11 tests + 4 scénarios UI via VM/DOM simulé (navigation, filtres, dépendances, checkpoint et reset) : 15/15 verts. Ce n'est pas une qualification Safari, ni une validation visuelle ; Chromium local était indisponible (wrapper fourni, binaire absent). Recette tactile iPhone, contrastes/scroll/safe area, DA STUDIO, intégration des modules et tests navigateur réel à faire. La garde de release main a une dérive de version déjà connue ; PR #144 la traite séparément, ne pas la fusionner ou contourner depuis ce candidat.

## Suite
1. Faire valider le cockpit, l'information prioritaire, le parcours roadmap et la famille INFRA dans STUDIO.
2. Qualification LAB (fixtures y compris tickets absents et conflits, layout iPhone) puis vrai lecteur d'issues en lecture seule.
3. Développer persistance des roadmaps et checkpoints, sessions OAuth existantes, reprise d'erreur, cas de concurrence et audit de sécurité.
4. Fiches apps, décisions, releases, recettes et dépendances à partir des sources fiables ; réconcilier #144 avec main avant intégration.
5. Tests historiques, contrôle version PWA/SW, recette iPhone de Léo et plan de retour arrière avant toute fusion/déploiement.

**Ne pas merger ni déployer ce candidat.** Les tickets et branches existants sont hors périmètre. Aucun changement de produit actif ; seule cette qualification isolée.
