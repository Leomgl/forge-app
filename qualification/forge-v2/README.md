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


## Checkpoint 03 — DA A confirmée et lecteur GitHub candidat
- Léo valide explicitement le **cockpit A** sur STUDIO, avec accès aux modules et section Roadmaps dédiée. Révision officielle `forge-cockpit-r1` (STUDIO V1.1.6, commit `a0c3ee724bf59fff1932c2833e4acc96239b99a2`, registre distinct `public/app-decisions.json`). FORGE reste en attente de déploiement.
- `live-source.mjs` : adaptateur injecté, GET uniquement sur l'API publique de `Leomgl/forge-app/issues`, pagination complète bornée, pas de token ni cookie, pas de persistance ni d'écriture. Archives < #40 et PR exclues ; stand-by explicite conservé dans les fiches mais exclu du backlog actif ; états annulés séparés. Une erreur, réponse partielle, doublon, limite de pagination ou lecture périmée masque les compteurs et la progression au lieu de retomber sur les fixtures. Les issues ne sont jamais modifiées.
- `roadmap-catalog.mjs` : deux descripteurs initiaux humains, #141/#145/#135 et #146. Les références et preuves explicites sont distinctes des tickets d'exécution. 7A première implantation seulement ; 7B validé ; 7C ouvert et finitions bloquées. Cadrage et DA FORGE validés ; intégration lecteur + qualification restent à valider. Le catalogue est un candidat maintenu manuellement, pas un parseur de Markdown, pas encore un registre persistant. Il ne distribue pas de droits LINK.
- Une lecture complète réelle via le connecteur GitHub a collecté 146 éléments (8 pages de 20 en ordre de création, sans chevauchement). Projection contrôlée sur les seules métadonnées nécessaires ; aucun corps de ticket réel ni snapshot réel versionné. Ce contrôle n'est pas un test CORS/Safari du réseau depuis la PWA.
- `node --test engine.test.mjs ui.test.mjs live-source.test.mjs` : suite candidate. La maquette HTML initiale demeure strictement fictive ; l'adaptateur doit encore être raccordé à l'interface et qualifié sur LAB et iPhone. Aucune modification du runtime principal ni des PR techniques #142–#144.

## Checkpoint 04 — logo définitif et cockpit A raccordé en lecture seule
- Logo enclume INFRA fourni par Léo le 03/12/2026, source carrée 1254 × 1254. Déclinaisons WEBP 1024/512/192 redimensionnées sans recadrage, texte ni arrondi ; aucun remplacement des icônes de la PWA FORGE active. Les PNG de déploiement seront générés au moment de la release.
- `candidate.html`, `candidate-ui.mjs`, `candidate.css` et `build-candidate.mjs` produisent un candidat distinct de la fixture historique. Le cockpit A ouvre les modules Tickets/Roadmaps/Apps/Journal. Le lecteur ne fait que des GET sans credentials vers GitHub public, aucun appel aux Workers métier, aucune écriture, aucune persistance. États stand-by/annulé distincts, recherche et filtres, liens explicites vers les discussions originales, catalogue de deux roadmaps maintenu manuellement.
- En cas d'erreur, pagination incomplète ou lecture > 5 minutes : compteurs, tickets et progression masqués ; actualisation explicite. Aucun retour silencieux sur les fixtures. Les références maîtres sont séparées des tickets d'exécution. La progression ne mesure que les critères validés, jamais une estimation de délai.
- Build : `node build-candidate.mjs && node --test engine.test.mjs ui.test.mjs live-source.test.mjs candidate-ui.test.mjs` (29 tests verts). Les 5 nouveaux tests UI VM couvrent lecture, filtres, navigation, échappement, expiration, réseau et pagination partielle. Pas de preuve de rendu Safari réel.
- Le candidat est prévu comme surface isolée derrière la session STUDIO, chemin /forge-candidate/ ; seul ce document peut joindre api.github.com, aucun service worker FORGE ni accès OAuth. Maquettes A/B STUDIO toujours fictives. Les commentaires historiques sont accessibles via liens ; journal structuré et écritures restent à développer. Ne pas fusionner dans FORGE main, ne pas déployer sur FORGE.
