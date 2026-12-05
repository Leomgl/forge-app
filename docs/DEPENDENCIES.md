## 05/12/2026 — ACHATS V0.2.0 · EXP-05 (FORGE #165)

- ACHATS → BLOCKS 0.33.1 épinglé à `541870a170399128b8b406af6132684b17adfc6b`, neuf fichiers avec vérification SHA-256/blob Git, aucune duplication source. Runtime frontend autonome et stockage local.
- ACHATS → hébergement [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) : actif à 100 % (`c6cc77fa-4bf7-4057-bfc4-70fc572a8693`), 20 assets, aucun script serveur ni binding/cron/D1, coût de publication statique 0 €. Ne pas activer l'exécution serveur sans vérification de l'offre gratuite effective.
- ACHATS → La Poste Suivi v2 / Ship24 : **intégrations candidates non activées** ; contrat Okapi, identifiants, quotas réels et garanties sans dépassement restent à valider. Aucun appel fournisseur. Connexion LINK, notifications, propositions de liens FLUX/ARCHIVES/CORTEX/CENTER/TRAJET et apps métier = intention seulement, permissions fermées, aucun autre Worker modifié. [FORGE #165](https://github.com/Leomgl/forge-app/issues/165), [PR #1](https://github.com/Leomgl/achat-app/pull/1).

## Livraison V0.27.5 — 05/12/2026 · ECO-12 (FORGE #172)
- Demande urgente de Léo : Valise → Ajouter des vêtements, également Inventaire → Préparer une valise. Grille avec coches directes, croix, recherche, familles, sélection multiple et validation groupée ; annulation avant écriture. Associations initiales précochées, marques de rangement conservées pour les pièces maintenues, aucune duplication, sélection distincte du rangement. Progression existante ECO-06 publiée après écriture durable, aucun changement de permission, schema, cache photo ni locks.
- 165/165 tests locaux et [CI #47532369252 verte (Chromium/WebKit)](https://github.com/Leomgl/vestiaire-app/actions/runs/47532369252). [PR #30](https://github.com/Leomgl/vestiaire-app/pull/30) fusionnée, main `8982c1b3b89c5957eaec3756f687a87274f91fd9`. Worker `allure-app` V0.27.5 actif à 100 % : `b571a51e-c5f7-4219-bd2b-f6050d8beea0`, déploiement `aecc4032-48f2-4691-9398-ed4213d5da43` ; SHA-256 du script actif vérifié `f3a98ca1b1d7f59b4701f9f41481bf60214d285971920cbdf3e6b98c2f333627`, 66 assets, delta 5 routes, 0 binding, compatibilité inchangée. Backup `backup/before-eco12-v0.27.5-2026-12-05` ; rollback `232939fe-39ad-436d-af30-0449a5f851cf` (0.27.4). Aucun coût supplémentaire.
- Validation utilisateur reçue le 05/12/2026 : Léo confirme que la version lui convient et demande la clôture. FORGE #172 clôturé, aucun nouveau déploiement.

## 01/12/2026 — ALLURE V0.23.0 : aperçu CORTEX automatique (FORGE #129)

- Tenues validées, complètes et disponibles : métadonnées puis miniatures JPEG synchronisées automatiquement après écriture durable, ouverture/reprise/retour réseau et restauration photo. Signature de composition en mémoire et révision serveur, abandon des snapshots devenus obsolètes, aucun polling ; Forcer la synchronisation en secours. Deux droits LINK inchangés, vérifiés avant lecture des photos, CAS existant ; aucun original/URL/ID de pièce ni RDV transmis. Aucun changement de CORTEX, LINK, stockage, droits, infrastructure ou locks ; seul ALLURE est redéployé. Le libellé historique du droit Aperçus dans LINK mentionne encore l'ancien clic ; le propriétaire a demandé explicitement l'automatisation.
- ALLURE 143/143 tests locaux et [CI verte](https://github.com/Leomgl/vestiaire-app/actions/runs/46690713899), 56 assets. Commit `2f783aab53c450677d6469e4e6aa19c7529729c3`, backup `backup/before-auto-outfit-previews-2026-12-01`. Worker actif à 100 % `25a2f9c3-f209-4c80-a6cb-406cdd50097e`, déploiement `b3efc911-0c9b-44d7-a030-dc5902b85ebc`, rollback `915ac2d7-59e3-4e96-9d1b-a6ff47655875`. SHA-256 du script actif vérifié identique au build `1143569a9b75d4ae29ed8c4a6394a517352a8770b5708a5488d4917e5412b229`, 0 binding, compatibilité identique. Recette réelle iPhone attendue.

## 01/12/2026 — ALLURE V0.22.1 : nettoyage des archives (FORGE #128)

- Tenues → Archives → Vider les archives : confirmation et décompte local, contrôle des IDs encore archivés au moment de la persistance. Refus conservés par défaut pour la mémoire du styliste ; action explicite distincte. Tenues actives, propositions pending, dressing, photos et checklists intacts ; seules les références de looks supprimés retirées des listes/valises. Réimport Fits peut ramener ces archives. Aucun nouveau droit/contrat, aucune écriture à distance, mise à jour normale de l'instantané LINK.
- Basé sur V0.22.0 COMPOSER ; verrous, bindings (0), stockage et dépendances inchangés. 136/136 tests locaux, 55 assets. Commit `1dcb862021ee15d04f1c5680dc75f36aeaa806ce`, backup `backup/before-archive-cleanup-2026-12-01`. Worker actif à 100 % `915ac2d7-59e3-4e96-9d1b-a6ff47655875`, version précédente `83f8cea3-aa22-4ad6-b967-0532213cc9ec`. Aucun effacement exécuté à distance ; confirmation locale de Léo attendue.

## 01/12/2026 — FORGE #127 : mémoire du styliste ALLURE

- LINK V0.21.0 : consentement propriétaire indépendant, fermé par défaut ; une table D1 additive dédiée, sans nouvelle ressource Cloudflare. Contrats `/api/v2/owner/allure-stylist-memory` et `/api/v2/allure/stylist-memory/{status,publish}`, contrôle origine/app, révision et génération, effacement à révocation. Snapshot privé en clair : pièces (IDs), ID opaque de tenue, statut, nom, style, occasion, saison, température, disponibilité ; aucun agenda, photo, note ou inventaire complet. 500 tenues / 400 kio maximum (limite effective 400 000 octets), anciens dossiers non comparables comptabilisés.
- ALLURE V0.21.0 : publication après mutation durable, retour actif/en ligne ou actualisation manuelle, sans polling ni écriture de snapshot inchangé. Le téléphone reste source de vérité. Les propositions entrantes restent indépendantes. Skill Styliste ALLURE mis à jour : lecture fraîche, comparaison exacte, noyau et proximité, réutilisation pertinente et absence de doublons ; repli explicite si mémoire indisponible.
- 238 tests applicatifs OK (LINK 104, ALLURE 134), CI vertes ; commits LINK `46f2ada2bdd1c69e9f6a89faf69544abadf441e0`, ALLURE `b37b8a1fb666144cd76f5d5f597a7eea73aac610`. Versions Worker actives à 100 % : LINK `a0afcfb1-db4c-444c-82ad-1bdabc52a2b5`, ALLURE `3eb883c9-e0f6-4a65-9a3c-8f349b81676b`. Backups `backup/before-stylist-memory-2026-12-01` ; versions antérieures `d2153885-8ca2-4763-b585-80e0be913666` (LINK), `09fdbcdf-3349-45d7-b6c5-484ba232eab2` (ALLURE).
- 25 bindings LINK inchangés, ALLURE sans binding ; table vide, droit entrant existant inchangé, aucun nouveau droit activé. Recette iPhone en attente : autoriser via Face ID dans LINK, actualiser la mémoire dans ALLURE et vérifier depuis un nouveau thread.

## 01/12/2026 — FORGE #125 : CORTEX → ALLURE, agenda du journal de style

- LINK V0.20.0 : contrat `cortex-allure-agenda` (`style_agenda`), droit indépendant fermé par défaut, préparé/autorisé par le propriétaire dans Relations. Maximum trois événements à venir sous 7 jours (titre, horaires, occasion estimée, ID opaque tenue associée). Titres potentiellement personnels ; aucun contact, lieu, note, photo ou ID de rendez-vous. Résumé en clair dans la table existante `link_center_snapshots`, masqué après 24 h et supprimé à révocation. Authentification app/origine, révision exacte. Ne réutilise aucun grant CENTER ni ALLURE → CORTEX.
- CORTEX V0.11.1 : publication après mutation/activation selon grant, fingerprint révision/jour, lien #agenda ; composer préservé. ALLURE V0.20.0 : carte réelle du prochain RDV, aperçu de tenue associée disponible ou suggestion distincte, effacement à la mise en arrière-plan, absence de stockage local. Aucun polling ni nouvelle ressource ; les 25 bindings LINK et le tag de migration DO sont identiques.
- 413 tests OK et SHA de tous les modules déployés vérifiés. Backups `backup/before-cortex-allure-agenda-2026-12-01`. Recette iPhone après consentement ; aucun grant changé par l'agent.

## 01/12/2026 — ALLURE V0.19.0 : Journal de style enrichi

- FORGE #124. Accueil : héro paysage 16:9 utilisant les pièces réelles, météo actuelle de Lille (Open-Meteo avec cache mémoire 20 min ; réglage manuel prioritaire ; aucune géolocalisation), widgets Inspiration et Entretien, raccourci agenda CORTEX ; alternatives et contexte repliés après les widgets. Propositions et valises conditionnelles. Les RDV entrants attendent leur propre relation CORTEX → ALLURE, aucun réemploi du consentement CENTER ni nouveau droit activé.
- 130 tests OK, 49 assets, verrous et cache photos inchangés. Commit `aa450f5180c1816f81fdd770fe444a16d231e248`, backup `backup/before-editorial-widgets-2026-12-01`. Worker existant 100 % `7a84a128-076d-4cf6-b280-0b1f554dbf11`, rollback `9503b558-3eb8-4c26-b9d9-193cb20bda45`, vérification SHA exacte. Recette iPhone à effectuer.

## 01/12/2026 — ALLURE V0.18.0 : Journal de style

- FORGE #124. Accueil éditorial : salutation locale, silhouette complète et disponible mise en avant, occasion modifiable selon le jour/heure, température manuelle facultative, deux alternatives et critères repliés. Propositions en attente, soins proches/séance en cours et valises incomplètes uniquement ; liens directs. Les deux commandes CORTEX sont désormais dans Tenues → Collection → Partage avec CORTEX. Six onglets et données locales inchangés.
- Aucun nouveau droit ni flux entrant : pas de météo automatique ni de rendez-vous CORTEX présentés comme réels. BLOCKS 0.21.1 `ee2ebcaf56c7a11cd58559e8d91e1bfbecca747a`, SDK LINK `221eac90471cb8d7f7da32406b993c01e168329c`, CARE et contrats outfits/previews épinglés inchangés ; hashes vérifiés au build. Aucun Worker/D1/cron/binding supplémentaire, aucun changement autres apps.
- Git `vestiaire-app@3ca3dacfd699fd960a44fc078f401c4499386026` ; backup `backup/before-editorial-home-2026-12-01`. Worker `allure-app` version `9503b558-3eb8-4c26-b9d9-193cb20bda45`, déploiement `7d517b63-3b6c-4cc0-a578-978dfc3d8edb` à 100 %, rollback `cdee75f0-8bb4-4a44-a64c-97ddfef096f0`. Version publique V0.18.0 et script actif vérifié SHA-256 `d35e44b5dc1919400191e81ca59ab4101d140054c3b7b2931d0d7db3189f3d0f`. 48 assets, 127/127 tests en local. Chromium absent, contrôle visuel physique iPhone à effectuer ; ticket ouvert jusqu'à validation Léo.

## 01/12/2026 — ALLURE V0.17.1 × CORTEX V0.10.1 × LINK V0.19.1 — Miniatures Agenda

- FORGE #123 : Léo valide l'association de tenue et demande une carte visuelle dans la fiche événement. Carte CORTEX compacte, montage JPEG, nom/style, date de publication, accès ALLURE et dissociation. Repli texte si hors ligne, consentement refusé ou aperçu absent. Aucun stockage local de miniature et aucun envoi de RDV.
- ALLURE génère localement des JPEG 160×224 des seules tenues complètes et disponibles, avec le layout de silhouette existant et photos lisibles du cache. Publication explicite « Publier les aperçus pour CORTEX », rapport des manquantes, mise à jour manuelle lors de modification. Aucun original, URL ou ID de pièce transmis. Taille ≤16 000 caractères base64 par miniature et ≤900 000 par instantané ; aucun partage à l'ouverture.
- LINK : nouveau consentement propriétaire indépendant `allure-cortex-outfit-previews / outfit_previews`, fermé par défaut. Les deux grants sont requis. Lecture authentifiée par ID opaque de tenue, vérification du catalogue actif et CAS ; migration additive 0018 dans HUB_DB existante, déclencheur de suppression des miniatures au changement de l'un des grants. Zéro grant et zéro miniature au déploiement, trigger vérifié ; bookmark préalable `000001cd-00000000-00005134-66006f516174e09c87fd1466cefd9865`. Aucun changement autres permissions/notifications/ressources, 25 bindings LINK et runtime identiques. Locks anciens préservés, nouveaux modules de contrat vendored SHA-256 vérifiés.
- 397 tests automatisés réussis (99 LINK / 125 ALLURE / 173 CORTEX) ; 57/57 modules LINK et 2 scripts apps vérifiés SHA-256, versions publiques vérifiées, endpoint sans authentification 401. Navigateur Chromium local indisponible : recette visuelle réelle iPhone attendue. Backups `backup/before-outfit-previews-2026-12-01`, rollback versions précédentes sans restaurer globalement D1.

| Application | Commit | Worker actif 100 % | Rollback |
|---|---|---|---|
| LINK V0.19.1 | `b850f5302c98073c6779ac901e686ddcf1baef18` | `74dcb448-fa46-45eb-b589-f29c43b9f00b` | `15882c33-983d-4d32-bbbf-aa0af0d948a8` |
| ALLURE V0.17.1 | `99a7e54e272ac4bcc56cbce848c857bd0294fca5` | `cdee75f0-8bb4-4a44-a64c-97ddfef096f0` | `a6739df2-d554-46fe-9a23-0a6686dedba7` |
| CORTEX V0.10.1 | `f454fe24d861ef2fb7c5bc9c82bd7c12c4528fe1` | `c4e6ff3c-e619-43f1-b2c1-74bc82d9eaec` | `bfc9590b-32a7-4ed0-97ae-b44736ccd832` |

- Recette : mettre à jour les 3 apps, autoriser « Aperçus des tenues ALLURE » dans LINK avec Face ID, depuis ALLURE Accueil publier les aperçus, ouvrir en CORTEX un RDV associé, vérifier la carte, le montage et le lien ; pause/révocation et absence de miniature. Conserver #123 ouvert jusqu'à validation Léo.

---

## 01/12/2026 — ALLURE V0.17.0 × CORTEX V0.10.0 × LINK V0.19.0 — Tenues & agenda

- FORGE #123 : ALLURE Accueil → suggestions de silhouettes validées, complètes et disponibles, occasion modifiable, saison et température manuelle facultative. Photos existantes, trois résultats, raisons visibles. CORTEX Agenda → fiche RDV → Choisir une tenue, occasion détectée localement et modifiable, saison et cache météo horaire frais si disponible ; associer, changer, dissocier et ouvrir ALLURE. Association locale uniquement, préserve révision, notifications et files de partage. Aucun RDV, photo, note ou ID de pièce transmis.
- LINK : relation ALLURE → CORTEX `allure-cortex-outfits / outfit_catalog`, grant **fermé par défaut**, autorisation Face ID dans Applications → ALLURE → Tenues ALLURE. Métadonnées minimales en clair dans HUB_DB existante (nom, ID opaque, style, occasion, saison et températures), révision CAS, révocation et réautorisation vérifiées. Migration additive `0017_allure_outfit_catalog.sql` appliquée, zéro grant et zéro catalogue ; bookmark préalable `000001ca-00000000-00005134-a7715a5c1f2af8ad98b95a42a3ad3459`. Aucune autre relation, ressource ou clé modifiée. Locks BLOCKS/LINK/CARE/migration préservés ; contrat vendored indépendant avec SHA-256 vérifié au build.
- Trois versions actives à 100 %, scripts effectifs vérifiés par SHA-256, versions publiques vérifiées ; LINK 54/54 modules, 25 bindings/runtime/handlers identiques ; apps stateless 0 binding. Tests : 96 LINK, 122 ALLURE, 171 CORTEX = 389/389 ; appel non authentifié 401. Sauvegardes Git `backup/before-outfit-agenda-2026-12-01` sur les trois repos. Rollback par versions Worker ci-dessous, laisser table additive inerte ; ne pas restaurer globalement D1.

| App | Commit | Worker actif | Worker rollback |
|---|---|---|---|
| LINK V0.19.0 | `abcc9669c1da0569928f5201dc10df39d7fa3617` | `15882c33-983d-4d32-bbbf-aa0af0d948a8` | `98a93713-e1e8-4e53-a6cc-2b547f54a999` |
| ALLURE V0.17.0 | `e4771aa26d14e7407fe2e9ce3b4b4625fecf2e50` | `a6739df2-d554-46fe-9a23-0a6686dedba7` | `0b4b898d-5e1a-44fa-8578-d593949b53cc` |
| CORTEX V0.10.0 | `f4d5e5bf0cbeb2e7fdd67ec3776788a37ba215d6` | `bfc9590b-32a7-4ed0-97ae-b44736ccd832` | `31c40eb0-c459-49c5-add5-f31a0194507d` |

- Recette iPhone attendue : mettre à jour, consentir à la relation dédiée dans LINK, actualiser ALLURE, choisir depuis RDV CORTEX, rouvrir, voir ALLURE, modifier/dissocier. Tester le refus et la révocation. FORGE #119/#122 clôturés par validation Léo. #123 en cours (recette).

---

## 01/12/2026 — ALLURE V0.16.0 × LINK V0.18.0 : réception directe du styliste

- FORGE #122. LINK → Réglages → Accès propriétaire (Face ID) → Styliste ALLURE. Canal entrant fermé par défaut, activable/révocable uniquement par le propriétaire. Aucun client fictif, photo, inventaire, nouvelle clé, Push, polling, Worker ou D1 supplémentaire. Métadonnées de tenue en clair dans la base privée existante pendant le transit ; expiration 7 jours et suppression au prochain dépôt/changement de permission. Envoi par connecteur Cloudflare autorisé, requête D1 paramétrée strictement conditionnée au consentement et à sa révision. Ne jamais activer par SQL. Protocole opérateur : [docs/ALLURE-STYLIST.md](https://github.com/Leomgl/link-app/blob/main/docs/ALLURE-STYLIST.md). ALLURE vérifie les ID, enregistre localement en attente puis acquitte (contenu effacé), import manuel préservé ; aucun retour de décision à ce stade.
- LINK main `ef64839a9473d4779904d797c06a5ff036fec68e`, version Worker `98a93713-e1e8-4e53-a6cc-2b547f54a999`, déploiement `fed6537e-cd2f-4f67-b8b7-2fd5faf90915` à 100 %, 51/51 modules comparés aux sources et 25/25 bindings/runtime/DO identiques ; migration additive `0016_allure_stylist_inbox.sql` appliquée à HUB_DB, nouvelles tables vides, bookmark précédent `000001c5-00000000-00005134-2a19164fb9ddb90abd01b2ff194c2327`. 93/93 tests + bundle UI. Backup `backup/before-stylist-inbox-2026-12-01`, rollback Worker `56ee22b9-b076-4c39-8ae8-5ff374c6925a` (ne pas restaurer globalement D1, les tables additives peuvent rester inertes).
- ALLURE main `42d822e174dcc2e465b302172deaebad9fdd580d`, Worker `0b4b898d-5e1a-44fa-8578-d593949b53cc`, déploiement `2b3c2619-b39f-4b0e-a651-9a057b97c4f0` à 100 %, 42 assets construits et Worker identique, 0 binding, 120/120 tests. Backup `backup/before-stylist-link-2026-12-01`, rollback `6892dfca-d8ed-4e0b-bea1-444609bf8fac`. Aucun changement autres apps, photos, états locaux, permissions et notification LINK existantes. Recette réelle après activation Face ID attendue.

## 01/12/2026 — ALLURE V0.15.0 : propositions styliste et silhouette montée

- Tenues → Collection / Propositions / Archives. Import JSON en attente, validation individuelle, refus archivé, demande de variante exportable localement. Deux vues natives Pièces / Silhouette avec photos existantes et option avec/sans veste ou manteau ; montage indicatif, non essayage. Aucune publication de données privées, nouvelle infrastructure ni changement des locks, du cache photo, des valises, des données Atelier ou de la reprise LINK V0.14.5.
- Main `b947cc650715c693586d1ea661fb7b2a7ec54c06` ; Worker `6892dfca-d8ed-4e0b-bea1-444609bf8fac` déployé à 100 % (`577e4bd7-2a67-419c-83f1-a6ce4e8f66a7`, 0 binding). 116/116 tests, 41 assets construits, blob SHA `2b66c26f81a617d42271604671ce640b815114e5` vérifié dans GitHub, script effectif Cloudflare identique au bundle testé, endpoint version public V0.15.0. Chromium local indisponible ; recette physique iPhone attendue. Backup `backup/before-allure-stylist-inbox-2026-12-01`, rollback précédent Worker V0.14.5 `9affb5b6-e82a-4a27-a1c5-55232123243b`. FORGE #119 reste en recette.


## 01/12/2026 — LINK V0.17.3 : correctif de sauvegarde sur l'installation historique

- Recette utilisateur : export bloqué par une clé locale hors liste. L'export est limité aux trois préférences et au marqueur, sans lire, énumérer, copier ou effacer les autres clés. Restauration toujours strictement réservée à une cible vide, sans session ni Push. Schéma de sauvegarde inchangé. Aucun grant, secret, donnée serveur ou ressource modifié.
- 88/88 tests et bundle BLOCKS vérifié. Commit `bdea2a9b7c37738c28734c3a4d916b71b10bc4df`, Worker `56ee22b9-b076-4c39-8ae8-5ff374c6925a` actif à 100 %, 50 modules SHA-256 vérifiés, 25 bindings et runtime identiques. Sauvegarde Git `backup/pre-link-v0.17.3-2026-12-01`, rollback `28a62961-fc00-46ac-aa8f-c0d4c89dab8d`. Recette iPhone à poursuivre ; FORGE #121 ouvert.

## 01/12/2026 — CORTEX validé · LINK V0.17.2 et réassociation des cinq apps

Léo valide CORTEX V0.9.3 et demande LINK avant RACK. LINK + les cinq clients sont publiés à 100 % ; recette réelle iPhone attendue pour LINK et les réassociations. RACK reste inchangé et reporté ; CENTER et HOME/Foyer ne sont pas modifiés.

| Application | Commit main | Worker actif 100 % | Rollback | Tests |
|---|---|---|---|---|
| LINK V0.17.2 | `3c38629dfa46999f3229652cbb9e1381a8f273e3` | `28a62961-fc00-46ac-aa8f-c0d4c89dab8d` | `e1db3cff-a80c-404f-99c5-28a95402cedd` | 87/87 |
| VAULT V0.6.4 | `a32ce80bb7befb84fd6d37c74c1a6d57ecd7c129` | `4ac9ec55-a405-42fe-8be2-0c2bc8bd0cf7` | `99c32b10-91bd-4c20-bec7-8dad3a04db29` | 31/31 |
| RITUELS V0.4.15 | `fde8e9ec2bac165ceaee0a1242863b9570813ae5` | `a3113ba8-fe02-4f5c-8901-e70181e6f0de` | `3b4dc0ce-6a93-46d5-9afc-b9781cfc0ebe` | 76/76 |
| REPÈRE V0.7.4 | `0b6e41cf9ce9e297fe1dbe022daeb5e964a88a62` | `38ec61ea-02ff-4e71-96e0-fce6896977a5` | `69b4f1dc-0b95-44f1-8a09-855fc628f32c` | 50/50 |
| ALLURE V0.14.5 | `c3313529abd2abef9d464aa47529ae2119be6438` | `9affb5b6-e82a-4a27-a1c5-55232123243b` | `9d7e5119-bce3-40ac-9964-8c9b950ea1cb` | 113/113 |
| CORTEX V0.9.4 | `63001c306da6efc08646cc3e65a0d74235884889` | `31c40eb0-c459-49c5-add5-f31a0194507d` | `f5649214-014c-479d-9c17-1eff92d2744a` | 167/167 |

- Sauvegardes Git `backup/pre-link-migration-2026-12-01` sur les six repos. 524 tests automatisés réussis ; 50 modules LINK vérifiés par SHA-256 et cinq Workers stateless vérifiés octet pour octet ; caches versionnés. 25 bindings LINK et runtime (migration DO `link-live-notifications-v1`) identiques ; zéro migration D1, nouveau service, secret exporté, rotation, grant modifié ou révocation automatique.
- LINK : trois réglages locaux seulement dans la sauvegarde chiffrée BLOCKS ; cible vierge sans session ni abonnement Push. Face ID avec passkey existante, réinscription Push distincte, identification « Cette installation », test ciblé et désactivation de l'ancienne uniquement après réception. Pairing code neuf et grants inchangés ; retrait explicite d'une ancienne identité conditionné à une plus récente active.
- Clients : Réglages → Connexion LINK → Réassocier cette installation. Maintien du marqueur de restauration et des protections d'écriture. RITUELS récupère les identifiants opaques, révisions et échéances du registre serveur par sa nouvelle identité autorisée, sans écriture ni doublon ; reprise des rappels suspendue si registre ambigu ou grant absent. Pas de rejeu des files locales exclues des sauvegardes. Une seule installation active par app après recette ; anciennes installations conservées jusqu'alors.
- Validation utilisateur : vérifier sauvegarde, restaurer sur nouvelle icône, Face ID, Push réel, associations une à une, droits et flux, puis éventuel retrait ciblé. [FORGE #121](https://github.com/Leomgl/forge-app/issues/121) reste ouvert pour validation et RACK.

## 01/12/2026 — ALLURE V0.14.4 : restauration locale des photos
- Recette V0.14.3 sur iPhone : aucune image lisible (absence d'en-tête CORS côté Fits). Le catalogue visuel privé complet de 99 photos a été vérifié séparément par ID ; aucun octet privé ni lien signé dans le dépôt ou le Worker.
- Tenues → Échanger → Restaurer les photos du ZIP : validation intégrale du ZIP STORED (CRC, répertoire central, formats image, IDs), aperçu des correspondances et confirmation explicite, copie lisible dans le cache photo déjà existant, bilan. Seules les références Fits du dressing sont concernées ; aucun changement métier, réseau, stockage distant, nouveau binding ou dépendance. Conserver l'archive pour une éventuelle éviction du cache Safari. Export et migration bénéficient du cache désormais lisible.
- Git `vestiaire-app@59a1805b3dfcbdea2dcda32d9fe630856be44991`, backup `backup/before-allure-visual-photo-restore-2026-12-01`. Worker `allure-app` version `9d7e5119-bce3-40ac-9964-8c9b950ea1cb`, déploiement `f3c79844-38de-4d77-bab7-c841006c9fd0` à 100 %, 0 binding ; rollback `af4e0e82-ae71-4419-889d-1f617219b7ec`.
- 113/113 tests locaux, import du vrai ZIP et réexport 99/99 avec cache simulé sans réseau, 41/41 ressources de production identiques. Locks inchangés. Recette physique iPhone de restauration et réexport attendue — [FORGE #119](https://github.com/Leomgl/forge-app/issues/119).

## 01/12/2026 — ALLURE V0.14.3 : catalogue visuel styliste
- [ALLURE](https://allure-app.q9pfwtztsc.workers.dev/) — Tenues → Échanger → Préparer le catalogue visuel → Télécharger le ZIP. Catalogue v1 avec `imagePath` et état par pièce, photos réelles lisibles (restauration/cache/CORS), progression et bilan explicite des absences ; JSON léger et import des propositions par IDs conservés. ZIP local et volontaire, sans URL signée, notes, prix, identité LINK ni upload. Aucun changement de schéma/stockage, cache photos, autres apps ou dépendances.
- Git `vestiaire-app@79fcf6fda3eda1df4a0c8621894ab57991e49324`, backup `backup/before-allure-visual-catalog-2026-12-01`. Worker `allure-app` version `af4e0e82-ae71-4419-889d-1f617219b7ec`, déploiement `d40f5406-93e6-48ad-aa9d-4bbee7de8a09` à 100 %, 0 binding ; rollback `363c6f84-76b8-4155-b082-aec23822c209`.
- 110/110 tests locaux, ZIP standard testé avec les 99 IDs et images de test, 41/41 ressources de production identiques, `/version.json` V0.14.3. Locks BLOCKS/LINK/CARE inchangés et empreintes vérifiées. Recette réelle du ZIP et des photos sur l'iPhone de Léo attendue — [FORGE #119](https://github.com/Leomgl/forge-app/issues/119).

## 01/12/2026 — HOME validée · CORTEX V0.9.3 : sauvegarde & migration

- Léo confirme HOME V0.3.10. CORTEX appId `cortex`, PWA https://cortex-app.q9pfwtztsc.workers.dev/, Worker `cortex-app`, source `Cortex-app@31e890d9413f910826c7ecd1f87cd7ffb70b89f9`. RACK ensuite, LINK toujours dernier.
- Migration BLOCKS 0.1.0 / UI 0.1.1, lock indépendant sur `ee2ebcaf56c7a11cd58559e8d91e1bfbecca747a`. BLOCKS 0.18.0, LINK 0.16.0, CARE et icônes Glass historiques inchangés.
- Snapshot : 13 kinds (Agenda, Rappels, Notes, Contacts/photos, Budget/mouvements/plans/raccourcis/soldes, Voyages/documents, Catégories/types, PHARMA), archives, corbeille, IDs/révisions/relations et 8 préférences. Champs optionnels conservés sans perte ; 25 Mio de données claires max, refus sans tronquer. Exclut identités/codes/droits LINK, queues et empreintes techniques, tests et cache météo ; les queues source restent intactes. Les collections distantes restent chez leur propriétaire.
- Cible indépendante vierge uniquement (données, files, réglages, identité). Transaction IDB add-only et relecture intégrale avant commit, annulation sur incident. Marqueur réservé dans la base v2 existante : pas d'upgrade du schéma source. Après restauration, LINK/CENTER/Gaming/notifications suspendus jusqu'à la réassociation coordonnée ; ancien JSON non chiffré distinct et import interdit sur cible restaurée.
- Worker `f5649214-014c-479d-9c17-1eff92d2744a` actif à 100 %, rollback `0360b848-7523-4a6f-a2ce-f4d7b37d1e5c`. SHA256 déployé `d054ad59e6d3e8c39f1c97c7bca1d0f49fa1d1a5f61bc83dcea91b9c95274eca`, 58 routes, 8 modifiées / 4 ajoutées / 0 retirée ; autres routes identiques et aucun binding ni nouvelle ressource. Branche `backup/pre-migration-v0.9.3-2026-12-01`.
- 166/166 tests CORTEX (dont tests cryptographiques et IDB transactionnel simulé, refus écrasement, rollback quota/relecture et isolement LINK), 57 routes précachées valides. Recette tactile iPhone réelle en attente : garder la source, exporter/vérifier puis restaurer et contrôler modules, documents, PHARMA, réglages. FORGE #121.

---

## 01/12/2026 — ALLURE validée · HOME V0.3.10 : sauvegarde & migration

- Léo confirme ALLURE V0.14.2 ; ordre : HOME, puis CORTEX, RACK avant LINK (LINK reste le dernier). HOME appId `home`, PWA https://home-concept.q9pfwtztsc.workers.dev/, Worker `home-concept`, release source `releases/home-center/0.3.10/home/` au commit `ad32bdbe82b66d07afdcc787907b39cff88075e1`.
- BLOCKS migration@0.1.0 / migration-ui@0.1.1, commit `ee2ebcaf56c7a11cd58559e8d91e1bfbecca747a` ; intégrité des trois nouvelles ressources vérifiée par lock. Les routes BLOCKS historiques de base (0.18.0), le contrôleur CENTER, les icônes et le proxy sont inchangés.
- HOME : quatre réglages et données locales réelles uniquement, archive chiffrée et vérifiable, restauration par marqueur local unique avec relecture exacte, cible sans stockage HOME ni session active. Vérification du statut de session en lecture seule lors de la restauration ; aucune écriture du foyer, aucun nouveau polling. Aucun export de cookie, code personnel, invitation, identifiant du foyer ni accès CENTER. Les données communes restent dans LINK Foyer. Récupération du profil par le code personnel existant (renouvelle le code et révoque les anciennes sessions du même membre, pas celles de l’autre). Pas de création de foyer. Ancien JSON conservé.
- Worker `9c4c0793-d6c4-453c-b362-f1b011f23cd0` actif à 100 %, rollback `0c6cf0e8-3c97-423a-ac8c-c74e86374a5d`. SHA256 déployé `8ee6b24ad6d783be03bb3271cedf518e96ae2fbc898f6799623cf57b98b8f88a`, 25 routes, 10 delta, binding existant unique `HOUSEHOLD_LINK → link-households (production)`, aucune nouvelle ressource ni frais ajoutés. Sauvegarde Git `backup/before-home-migration-2026-12-01`.
- 13 tests HOME (incluant bootstrap réel dans un DOM simulé, chiffrement, reprise, refus d'écrasement et contrôleur CENTER) et 111 tests BLOCKS déjà revalidés. Recette réelle iPhone indispensable : conserver le code personnel et l'app originale, exporter/vérifier, restaurer sur nouvelle installation vierge, récupérer le profil et vérifier le foyer partagé avant retrait de l'ancienne icône. [FORGE #121](https://github.com/Leomgl/forge-app/issues/121) en recette.

---

## 30/11/2026 — Identité visuelle : collection Glass (8 PWA)

- Les 8 logos validés ont été intégrés et publiés à 100 % : CORTEX argent, VAULT façade PS5, RITUELS champagne, REPÈRE émeraude, ALLURE bordeaux, RACK olive, HOME maison ivoire et CENTER améthyste.
- PNG 180/192/512, manifeste, Apple Touch Icon, cache shell versionné ; données, droits, liens, photos, BLOCKS/LINK et infrastructure inchangés. HOME conserve le binding service HOUSEHOLD_LINK.
- 8/8 candidats vérifiés localement (syntaxe et routes icônes) ; 8/8 bundles de production SHA-256 exacts, versions 100 %. CI complète non attestée. Recette réelle écran d'accueil iPhone attendue ; ne pas désinstaller les PWA sans export des données locales.
- Sauvegardes `backup/before-glass-icons-2026-11-30`. [FORGE #120](https://github.com/Leomgl/forge-app/issues/120) en recette.

| App | Version | Source | Worker actif (100 %) | Rollback Worker |
|---|---|---|---|---|
| CORTEX | V0.9.2 | `Cortex-app@21c77c6dfee752dc8dc136f326d6acf5f6dc7270` | `0360b848-7523-4a6f-a2ce-f4d7b37d1e5c` | `bd81d551-c0fa-4219-95b7-7cefdcb6960b` |
| VAULT | V0.6.2 | `games-app@4871d564bde2c5091373b06104517e9e64c97a53` | `33b03b9f-b847-4e3a-83de-e03e888c7636` | `d6f0ec29-6789-4fda-bc32-164dab20153f` |
| RITUELS | V0.4.13 | `rituels-app@9a71345449e0f881a29337a8c1cc23251667e48c` | `e3d859d2-05bb-4443-a213-d99c57e40474` | `ccb4e254-6548-4a15-9e1e-5df9db422c1a` |
| REPÈRE | V0.7.2 | `stocker-app@54fadd840f2f4b25a491087cef44aacbc9b06362` | `76d79fbb-c9a6-42c6-9720-a9eb6bd047d8` | `c280c3fe-140c-48d5-b670-e30d8f8a06d5` |
| ALLURE | V0.14.1 | `vestiaire-app@d4bf6d929cc9a956f39210c5980931c838389807` | `5868cd9f-1aa6-4cc8-8e76-3e56bc187078` | `181c05e7-000f-451c-bf3e-3a6ff80e9081` |
| RACK | V0.5.6 | `airsoft-app@35bb1a3180b9003f30a947e22c6100aa49df6795` | `62d74499-18f3-4a38-9d61-e67caabd548e` | `6096375a-727a-45dc-bc65-56bcc1d89937` |
| HOME | V0.3.9 | `forge-app@f82da79f96f76d24dfbb106c5ed158616991b3e2` | `0c6cf0e8-3c97-423a-ac8c-c74e86374a5d` | `80ce51cc-dfb9-4b47-8700-6df9cf25d163` |
| CENTER | V0.1.7 | `center-app@f1c3440ed8fad36a0606e331b47e75dee5b7ddad` | `5dc50c12-4d5e-4bf8-9f84-a65b86acdceb` | `9821bb0a-c106-425b-a617-18152bd89eb4` |

---

## 30/11/2026 — CENTER : VAULT publié
- HOME : Léo confirme l'association après le correctif V0.3.8 / V0.1.5. RITUELS et CORTEX déjà validés ; vérification détaillée des compteurs HOME et révocation indépendante reste à faire.
- CENTER V0.1.6 / VAULT V0.6.1 / LINK V0.17.1 : deux flux unidirectionnels indépendants, `vault-center-passes / center_passes` (maximum trois passes achetés non terminés sous J+7 : jeu, saison et date de fin) et `vault-center-gaming / center_gaming` (maximum trois événements en cours ou à J+7 : titre et dates). Résumé du jour local conservé en clair dans LINK après opt-in ; aucun identifiant, progression, lieu, note, prix, bibliothèque ni alerte. Les événements réels ne dupliquent pas les fins de saison générées par l'accueil VAULT.
- Dynamique : journée/soir ; urgence à 24 h, modes permanent/désactivé, lien vers VAULT avec avertissement iOS. Publication VAULT à l'ouverture, reprise, modification pertinente ou retour réseau ; empreintes dédupliquées en mémoire, droit relu, instantané borné au jour courant. CENTER sans stockage métier ni nouvelle notification. Révocation par scope, réautorisation attend une publication. Aucun nouveau Worker, D1, binding, migration ni polling. DA VAULT préservée ; intégrations LINK ALLURE/REPÈRE/Gaming existantes intactes.
- Tests Node : LINK 80/80, VAULT 24/24, CENTER 8/8. Production vérifiée à 100 %, mêmes bindings/runtime (LINK 25, VAULT et CENTER 0), 50 modules LINK exacts, bundles VAULT/CENTER exacts. Lecture sans identité : HTTP 401.
- Recette : actualiser LINK/VAULT/CENTER, LINK → Relations → VAULT, préparer puis autoriser les deux flux avec Face ID ; ouvrir VAULT puis CENTER. Aucun nouveau jumelage si identités présentes. Aucun droit activé au déploiement. [FORGE #112](https://github.com/Leomgl/forge-app/issues/112).

- LINK main `5730a83f32493ad78b973c5b990b64bcb8cc12f4`, Worker `e1db3cff-a80c-404f-99c5-28a95402cedd`, déploiement `9e3e0478-c9dc-4293-be61-7c6ff6ae360f` à 100 %, rollback `39295bb9-c85a-4f6c-adf6-3841995a1792`.
- VAULT main `fdf33a17314c5de6b65e07d1dae231dd35b0b50e`, Worker `d6f0ec29-6789-4fda-bc32-164dab20153f`, déploiement `2bee918b-0713-4cae-9ecd-4b3fbd35cc05` à 100 %, rollback `a63069c9-fcfb-4d70-890c-c5be21dd2f40`.
- CENTER main `a2e383876565fc05bfb05caf337cef3750575036`, Worker `9821bb0a-c106-425b-a617-18152bd89eb4`, déploiement `b763f125-0ceb-4312-9b7a-6d463531a540` à 100 %, rollback `b440b586-303e-4419-87a3-5bdfcfff1a5c`.
- Branches `backup/before-center-vault-2026-11-30` et `feat/center-vault-2026-11-30` sur chaque repo. LINK repart bien de V0.17.0 actuelle (ALLURE/REPÈRE intégrées). Rebaser toute ancienne branche LINK avant diffusion.

## 30/11/2026 — ALLURE V0.14.0 : lookbook natif
- [ALLURE](https://allure-app.q9pfwtztsc.workers.dev/) : collection privée, archives réversibles des anciennes tenues, composition automatique à partir de 1–12 pièces réelles, édition et variantes, style/occasions/saisons/températures, filtres et échange local avec le styliste (catalogue allowlisté, propositions par ID, aperçu et choix avant import). STUDIO non réintroduit. Identifiants, valises et données Atelier conservés ; aucune nouvelle permission, infrastructure ni API payante.
- [PR #19](https://github.com/Leomgl/vestiaire-app/pull/19) fusionnée ; main `9b511e4b4b3d7bc675df1db9e2144fbaeda5dee9`. Worker `allure-app` version `181c05e7-000f-451c-bf3e-3a6ff80e9081`, déploiement `998d48e7-d90e-402f-a1f0-0144a0beba45` à 100 %, 33/33 ressources de production identiques et V0.14.0 confirmée. 93/93 tests locaux (recette DOM incluse), CI #46491006465 sans étapes (incident #100). Chromium local absent ; recette réelle iPhone attendue.
- Base cumulative V0.13.0 (raccords Atelier #117) : BLOCKS commit `674f877e4f3d71870a98bf5646a02adc25dd9cf5`, LINK SDK `221eac90471cb8d7f7da32406b993c01e168329c`, CARE LINK `4a10edd2f4285b83fdd55f46423ea9c2369abe7a`, empreintes vérifiées, 0 binding. Le Worker ALLURE précédemment préparé V0.13.0 `2b309bbb-a509-4ab9-a5aa-a94b3a109012` est supersédé par V0.14.0 ; ne pas le réactiver lors de la diffusion #117. Autres apps/relations inchangées. Backup `backup/allure-before-native-lookbook-v0130-2026-11-30` ; rollback précédent actif V0.12.0 `04ba45d5-ecad-40e7-977c-ca79ecd858bb` (export préalable des nouveaux looks si retour arrière).
- [FORGE #119](https://github.com/Leomgl/forge-app/issues/119) — en recette utilisateur.

## 30/11/2026 — HOME V0.3.8 / CENTER V0.1.5 : correction du code d’association

- Léo signale les boutons inactifs dans HOME. Cause confirmée : les boutons CENTER de la V0.3.7 n'étaient pas reliés au gestionnaire de clics. La vérification de statut pouvait aussi bloquer ou écraser une action.
- HOME V0.3.8 branche les six actions via le gestionnaire réel ; état indépendant de la synchronisation du foyer, confirmation intégrée, erreurs visibles, champ de code sélectionnable et copie de secours. CENTER V0.1.5 ajoute Coller, normalise le code, conserve la saisie lors d'une erreur et permet de sauvegarder un jeton déjà revendiqué sans consommer à nouveau le code. Aucune réassociation LINK principale ou changement de données requis.
- 12/12 tests (HOME et service : 5 ; CENTER : 7), dont clics du gestionnaire livré pendant une vérification, retour tardif ignoré, récupération d'une écriture IDB échouée. Workers HOME/CENTER publiés et vérifiés à 100 %, mêmes bindings/runtime. LINK Foyer, données, permissions et DB inchangés. Recette sur iPhone attendue. [FORGE #112](https://github.com/Leomgl/forge-app/issues/112).

- CENTER main `6a9b5558637e2fabf1ebcd61a7aa5875f14a17ba`. Sources HOME exactes et test du clic sous `releases/home-center/0.3.8/home/`.
- home-concept : `80ce51cc-dfb9-4b47-8700-6df9cf25d163`, déploiement `9c095349-7e87-4299-a97e-cdb430e993bc`, version précédente `7632209d-7357-4019-9099-2c16bdd8c497`.
- center-app : `b440b586-303e-4419-87a3-5bdfcfff1a5c`, déploiement `aa029636-fe8e-4371-b941-402be447089d`, version précédente `29a0ad5e-b62d-4162-b2f2-bf5911fd05b3`.

---

## 30/11/2026 — CENTER : CORTEX validé, flux HOME publié

- Léo confirme CORTEX sur CENTER (pilote V0.1.3). HOME V0.3.7 → LINK Foyer → CENTER V0.1.4 publié en recette iPhone. LINK principal V0.16.8, RITUELS et CORTEX inchangés.
- HOME suit un chemin distinct du Hub LINK : son service `link-households` possède l’authentification membre et les données du foyer. Appairage explicite depuis HOME → profil → CENTER · Aperçu, code aléatoire 192 bits à usage unique, 10 min. CENTER → Réglages → Connexion HOME ; credential lecture seule séparé en IndexedDB, jamais dans l’URL. Un accès par membre, révocation indépendante ; expiration/fin de session HOME invalide l’accès. Aucun droit ouvert à la publication.
- Agrégats uniquement : nombre de tâches restantes, dues aujourd'hui, en retard ; projets en cours et à prévoir. Pas de titres, noms, identifiants, notes, stocks, courses, budget, pièces, liens ou propositions. Projection de répétitions sans mutation. Lecture de la source D1 au premier plan/reprise/actualisation ; pas de polling, copie, cache de données ou écriture métier, pas de nouveau Worker/binding/DO/D1. Table additive `household_center_access` dans la base foyer existante. Résumé masqué hors ligne et après révocation.
- Recette : actualiser HOME et CENTER, générer/copier un code depuis le profil HOME installé, le coller dans CENTER → Réglages → Connexion HOME, ouvrir l’accueil. Vérifier changement des comptes après action de l'autre membre, expiration/révocation indépendante et maintien des autres flux. [FORGE #112](https://github.com/Leomgl/forge-app/issues/112).

- Tests : 10/10 (7 CENTER, 3 HOME/LINK Foyer, dont SQLite et DOM/IndexedDB simulés). Version et bundles exacts, CORS limité à CENTER, preflight 204, lecture sans token 401, pair/status sans session 401. Bindings et runtime/migration DO à l'identique. Aucun accès aux données personnelles pendant la publication.
- CENTER main `b06bcc0509e8f94b0c635b2dc60f2fce60aec7c7`. Sources HOME et LINK Foyer archivées dans `releases/home-center/0.3.7` (HOME ne dispose pas d’un dépôt dédié accessible).
- home-concept: version Worker `7632209d-7357-4019-9099-2c16bdd8c497`, déploiement `00df7523-8863-4f7c-822e-d03d3323bca5` (100 %), version précédente `e512e507-8de9-473f-8111-7b5a776ff2aa`.
- link-households: version Worker `2e725a19-cd23-450f-84ab-8723bb306a7b`, déploiement `6a8a6b7f-4e84-438f-b59b-2b19baf6a300` (100 %), version précédente `6de7d2de-eec7-43e0-a380-c25487d382a0`.
- center-app: version Worker `29a0ad5e-b62d-4162-b2f2-bf5911fd05b3`, déploiement `ee29dcbb-323a-4387-a7e7-c9e2c4c12466` (100 %), version précédente `08f1069e-bdd3-4050-b9ba-9760ae3746ec`.

---

## 30/11/2026 — ALLURE V0.7.1 : identité « Vestiaire privé »

- Refonte visuelle V0.7.0 puis finition V0.7.1 (flèches CSS et monogramme stable). Signature ALLURE, accueil compact avec compteurs réels cliquables, sélection parmi les tenues enregistrées, familles, inventaire trois colonnes, tenues, valises, entretien, fiches et réglages harmonisés. Navigation à cinq onglets. 11 thèmes, mode clair/sombre et densités préservés. Aucune modification du stockage, photos, import Fits, anciennes compositions ni droits LINK ; STUDIO reste retiré.
- [PR #11](https://github.com/Leomgl/vestiaire-app/pull/11) et [PR #12](https://github.com/Leomgl/vestiaire-app/pull/12) fusionnées ; main `89aabb153439948ec64fb91accc66cb558f0bb89`. Worker `allure-app` version `b6cb6a07-9faa-4484-b7cb-fcdbf47f6c6a`, déploiement `82a427fe-1564-4bcd-a5d9-9f2c7ffe1fbd` à 100 %. 73/73 tests locaux, 24/24 ressources prod identiques après propagation, ancienne route STUDIO 404. Parcours des cinq écrans vérifiés en Chrome avec inventaire vide ; finitions confirmées en V0.7.1. Validation utilisateur reçue le 30/11/2026. GitHub CI #46456351401 et #46457068439 échouées avant toute étape (FORGE #100) ; diffusion manuelle.
- BLOCKS 0.18.0 et LINK SDK inchangés, intégrité des fichiers épinglés vérifiée. Aucun nouveau binding (0), aucune infrastructure ni donnée privée publiée. Backups `backup/allure-before-private-wardrobe-da-2026-11-30` et `backup/allure-before-da-render-finish-2026-11-30` ; rollback V0.6.0 Worker `af80c724-d254-4c05-a260-e7c59d732e38`. [FORGE #116](https://github.com/Leomgl/forge-app/issues/116) — validée par Léo et clôturée.

---

## 30/11/2026 — ALLURE V0.6.0 : retrait de STUDIO, première étape refonte DA

- Éditeur STUDIO supprimé de la navigation, actions de création/édition et bundle JavaScript. Cinq onglets (Accueil, Tenues, Inventaire, Valise, Réglages), CTA Accueil vers garde-robe. Tenues existantes (calques et fonds inclus), données Fits, valises, entretien et export local conservés ; lecture des anciennes compositions sans éditeur.
- [PR #10](https://github.com/Leomgl/vestiaire-app/pull/10) fusionnée, main `3cc32ab6eff408e6f95adf4f299f36b9dc432b15`. Worker `allure-app` version `af80c724-d254-4c05-a260-e7c59d732e38`, déploiement `e96e6359-7af5-4b94-b383-8b1d4c5fc8e6` à 100 %, bundle propre, 24/24 ressources production identiques, ancienne route `/blocks/studio.mjs` répond 404. 70/70 tests locaux, CI #46454796464 en échec avant exécution (incident #100), validation utilisateur reçue avec V0.7.1.
- BLOCKS 0.18.0 et LINK SDK inchangés ; retrait de la dépendance JS STUDIO, CSS canonique des anciens aperçus conservé en compatibilité (preview_only_routes). Aucune modification RACK/BLOCKS source, LINK, schéma IndexedDB, photos, bindings (0) ou infrastructure. Backup `backup/allure-before-studio-removal-2026-11-30`, rollback V0.5.0 Worker `136e94cd-6c94-4b3f-ba3d-696078ed8a65`. [FORGE #115](https://github.com/Leomgl/forge-app/issues/115) ; intégrée à la refonte V0.7.1 validée.

---

## 30/11/2026 — ALLURE V0.5.0 : garde-robe par familles

- [ALLURE](https://allure-app.q9pfwtztsc.workers.dev/) : six familles visuelles, autres pièces si besoin, compteurs et miniatures de pièces locales ; sous-catégories existantes, grille 3 colonnes, accès toutes pièces et recherche globale FR/EN. Réinitialisation de la navigation par l'onglet Inventaire ; valises et entretien conservés.
- [PR #9](https://github.com/Leomgl/vestiaire-app/pull/9) fusionnée, main `252cb35256404c3968486a61f53d047a5068839e`. Worker `allure-app`, version `136e94cd-6c94-4b3f-ba3d-696078ed8a65`, déploiement `f9d9d902-9764-42c7-83b3-e973414e0b21` à 100 %, bundle distant identique, `/version.json` V0.5.0 confirmé. 70/70 tests locaux, dont parcours DOM simulé ; CI #46449563401 en échec avant toute étape (incident #100). Navigateur local non exécutable ; 25/25 ressources de production identiques. Validation utilisateur du 30/11/2026 : Léo confirme que la refonte de la garde-robe est « carrément mieux » et demande la clôture. Recette utilisateur acceptée ; aucun autre changement demandé.
- BLOCKS 0.18.0 (`f49408c373b9715b177e4ba606bcc678f0774c08`) et LINK SDK (`221eac90471cb8d7f7da32406b993c01e168329c`) inchangés, hashes vérifiés. Aucun changement de schéma IndexedDB, références Fits/STUDIO, cache photos, bindings (0), ou nouvelle infrastructure. Backup `backup/allure-before-wardrobe-families-2026-11-30`, rollback Worker V0.4.0 `5c534ae3-d42e-4828-a4a0-4866fd4a9888`. Rebaser les candidats relations ALLURE avant leur prochaine diffusion. [FORGE #114](https://github.com/Leomgl/forge-app/issues/114).

---

## 30/11/2026 — CENTER : pilote CORTEX publié, recette iPhone attendue

- CENTER V0.1.3 / CORTEX V0.8.14 / LINK V0.16.8. Trois flux unidirectionnels, propriétaires CORTEX : `cortex-center-agenda` / `center_agenda` (trois prochains événements locaux, titres/dates), `cortex-center-reminders` / `center_reminders` (trois rappels haute priorité non terminés, titres/échéances), `cortex-center-trips` / `center_trips` (trois voyages en cours/à J+7, type et dates seulement). Pas de gaming importé, détails de voyage, contacts, budget, notes ni PHARMA. Titres d'agenda/rappels explicitement consentis et conservés en clair dans LINK.
- Droits indépendants fermés par défaut ; aucune autorisation ou donnée personnelle manipulée pendant le déploiement. Résumé borné au jour local ; empreintes de publication uniquement dans CORTEX ; actualisation à l'ouverture, retour au premier plan, modification pertinente ou retour réseau, sans polling. Révocation invalide la révision du grant ; réautorisation attend une nouvelle publication. CENTER lecture seule, affichage dynamique ; accès web de secours explicite sur iOS. Les flux RITUELS existants restent inchangés.
- Recette : actualiser LINK/CORTEX/CENTER, ouvrir LINK installé → Relations → CORTEX, préparer puis autoriser chaque flux souhaité avec Face ID, ouvrir CORTEX puis CENTER. Vérifier visibilité, données réelles, révocation indépendante et retour après édition. [FORGE #112](https://github.com/Leomgl/forge-app/issues/112).

- Qualification : 230/230 tests Node (CORTEX 155, LINK 70, CENTER 5) ; bundles exacts vérifiés en production à 100 %. Réutilisation de `link_center_snapshots`, zéro migration ou binding ajouté. 25 bindings LINK identiques à l'ancienne version, DO inchangé. Les anciens déploiements et branches backup sont disponibles. Branche ALLURE LINK 0.17.0 en attente : devra être rebasée sur cette base, sans écraser le pilote.
- cortex-app V0.8.14 : main `26fb418d3a6d03ba5fb3fff33f942380925067b3`, Worker `a99ca3df-5fcb-4f61-8ced-7bb11498bdc1`, déploiement `8b78fbaf-3070-4d97-b933-fa2fd659e21c`.
- link-app V0.16.8 : main `a922bc616c62b2318e24c98ef500687bdbda50bf`, Worker `4fa16720-ebd6-413b-b99c-1b41605d56e3`, déploiement `a7fe7658-80bc-4cb8-9d8e-5cf300f2ba64`.
- center-app V0.1.3 : main `06ea8921e73f718e8ec958433f3f3b9d0f47fe96`, Worker `08f1069e-bdd3-4050-b9ba-9760ae3746ec`, déploiement `511ee916-4493-4458-84e3-074a1d7d9890`.

---

## 30/11/2026 — CENTER : pilote RITUELS validé sur iPhone

- **CENTER V0.1.2 / LINK V0.16.7 / RITUELS V0.4.12** : Léo confirme le jumelage et le fonctionnement réel du premier résumé RITUELS. Correctif de reprise d'association validé. Autres flux non activés ; recette physique complémentaire de révocation et bascule horaire à réaliser. [FORGE #112](https://github.com/Leomgl/forge-app/issues/112).

---

## 30/11/2026 — CENTER V0.1.2, correctif d'association LINK

- CENTER main `75297114d0c51d11d241796c2bf2342f538a5824` ; version `006b6ef3-c2cb-41a8-928c-68856a22ad72`, déploiement `928e75bf-7ad9-4b0d-8f9d-cf9019dc234c` 100 %, Worker exact, SHA-256 `cf208d7ae0f435891c20cc5725545dc94fe338d82d71abeb5e09b5f1da1c37cf`. 4/4 tests Node, including reprise d'identité avec DOM/IDB simulés. Rattrapage au premier plan, délais bornés, transaction atomique, aucune modification LINK/RITUELS/permissions. Recette iPhone attendue. [FORGE #112](https://github.com/Leomgl/forge-app/issues/112).

---

## 30/11/2026 — CENTER V0.1.1 / LINK V0.16.7 / RITUELS V0.4.12

- LINK main `8d94c98860dde489f3e777cebdbd26aeba18e3bc`, version `f1fb814e-8718-43f4-8452-b515b4cb7a64` à 100 % (déploiement `5e4dc271-ceaf-49df-b16b-3ce0ca460fa5`), 43 modules vérifiés exacts, 69 tests/69 et contrôles UI/syntaxe OK, 25 bindings identiques à V0.16.6, migration DO existante inchangée. Migration additive D1 0013 dans HUB_DB, aucune ligne/grant actif, sauvegarde Time Travel. Contrat `rituels-center-routine / routine_summary` opt-in, indépendant de Cortex. Pas de nouveau cron/DB, pas de polling, pas de transfert sans consentement. Rollback version `9b0b49b7-2edb-4254-83e8-664171246d6a`.
- RITUELS main `8cd00a422e23b912c752d63a729b10ebe4d26e53`, version `ccb4e254-6548-4a15-9e1e-5df9db422c1a`, déploiement `5b533696-da49-4a00-8689-f5c59180b26a` 100 %, 66/66 tests, 26 routes (13 dépendances exactes), SHA-256 `bb449da713e6873edbb0ce2172345b3d2813e0dd93bf21e4565ccaca5ef19131`, zéro binding. Rollback `2c80f352-7855-493f-8857-bcfe172db3a4`.
- CENTER main `f3085858532453089302b787887b6ae150afe8c8`, version `4e806406-8dbe-4a6f-bb58-a25368d59d36` déploiement `8d159d7e-79fc-486f-a8fe-eae6fcc38ddd` 100 %, 25 assets, SHA-256 `456b9c520f7e5b8b57da03d09850075da10588ec766ba546765c56ed5aedd27a`, zéro binding. 3 tests Node + navigateur mobile d'intégration simulée (consentement, refus, révocation, navigation) OK ; recette réelle sur iPhone à faire. BLOCKS 0.19.1 pin inchangé ; LINK SDK pin V0.16.7, empreintes identiques. Aucun résumé durable. Rollback `0791ecb1-97bb-41f0-b7e0-857345a3c10f`.
- Sauvegardes `backup/before-center-pilot-2026-11-30` sur les trois repos. Toute autre branche LINK doit être rebasée avant déploiement pour ne pas perdre les relations CENTER. [FORGE #112](https://github.com/Leomgl/forge-app/issues/112). Observabilité : configuration et quotas existants préservés (LINK observability non configurée, pas de changement/logs supplémentaires dans ce lot).

---

## 30/11/2026 — CENTER V0.1.0 / GLANCE validé / pilote LINK isolé

- **BLOCKS** 0.19.1 / GLANCE 0.1.1 validé : `fe1a7cfc122dca09e0e2296017f7fb9b547e687b`. LABO V0.12.5 `2c883437d8a29fd3038409e8b67264b74e0abe71` ; version Worker `b19b3128-8dee-42d2-a678-cf4e444f7fb3` à 100 %.
- **CENTER V0.1.0** `a2763fa97ff0a7bdfd1528d458e0f82190d142e7` : canonical BLOCKS pin ci-dessus, LINK SDK pin `70eadb176e59120270a1eab4ee663d4b262fab16`. Contrôles SHA-256/graphes d'import et de cache, 25 assets, 3 tests Node, Chromium mobile 393px navigation et clair/sombre OK. Worker `center-app` version `0791ecb1-97bb-41f0-b7e0-857345a3c10f`, déploiement `6fbb480a-fe99-4f76-b96f-6fb514cf1fb8` à 100 %, bundle distant exact SHA-256 `4e5579fd668979a5ab94e86823c3d89bf01979322a0fed0c8c060133bc10ee9f`, zéro binding. Pas de données fictives ni de persistance métier côté CENTER. Le pilote est désactivé en production (`PILOT_READY=false`).
- **LINK V0.16.7 candidat** : `feature/center-pilot-2026-11-30`, `70eadb176e59120270a1eab4ee663d4b262fab16`. Contrat `rituels-center-routine/routine_summary` distinct, routes `/api/v2/center/routine/{permission,snapshot,current}`, identité, droit/révision, révocation atomique. SQL 0013 (HUB_DB existante) non appliqué. Tests ciblés SQLite/SDK OK. **RITUELS V0.4.12 candidat** : même branche, `b44e4185620f271dad5d13f10754de48603640d0` ; agrégat existant et publication événementielle opt-in. Aucun autre changement de production. Recette physique et qualification pilotée avant migration et activation. [FORGE #112](https://github.com/Leomgl/forge-app/issues/112).

---

## 30/11/2026 — GLANCE 0.1.1 / LABO V0.12.4 (CENTER)

- **BLOCKS 0.19.1 / GLANCE 0.1.1**, `dd93d36b9ba78fdd58099c5f543a4a8d4c7b3df6`, `blocks.glance.v1`, depends icons/styles. Réutilisation canonique, routes clés mappées par l'hôte, validation date et origine, modes dynamic/always/off, disponibilité, urgence et tri ; aucun stockage/réseau. Registre en testing, LABO seul consommateur. Backup `backup/before-glance-2026-11-30`.
- **LABO V0.12.4**, `9450236b52d18b90a688e5ad70d659c1756e1de4`, 39 assets épinglés et comparés ; smoke complet et test ALLURE existant OK, 9 tests moteur GLANCE et montage DOM compilé/interaction OK. Vérification navigateur Chromium impossible dans l'environnement (binaire absent) ; recette iPhone non effectuée.
- Worker `laboratoire-app`, version `1d2ef972-fafb-4a04-b9ec-fe0ad17d263d`, déploiement `bb444f33-93bf-4429-9f9e-490f6f73504a` à 100 %, bundle distant exact (SHA-256 local `985396a58d8057d8b4da973d4e575f950223a51cceecdfc0e479743aae7a0c66`), zéro binding, rollback Worker `048929ba-33e2-4b16-936a-167369e5e978`, branche `backup/before-glance-2026-11-30`.
- Aucun changement à LINK ou aux apps sources. CENTER n'a pas encore de repo/PWA indépendante. Prochain lot après qualification physique : identité CENTER, contrats de résumés opt-in séparés, adaptateurs source et deep links validés. [FORGE #112](https://github.com/Leomgl/forge-app/issues/112).

---

## 28/11/2026 — ALLURE V0.4.0 : carnet d'entretien

- **ALLURE V0.4.0** ([PR #8](https://github.com/Leomgl/vestiaire-app/pull/8), main `330fd348769aa3c77ba551ece27647690e86e742`) : tableau des soins depuis accueil/inventaire, soins indépendants par pièce, fréquence libre, échéances, historique, conseils selon matière et guide fabricant.
- BLOCKS 0.18.0 / Me notifier canonique : préférences locales uniquement, sans Push ; LINK serveur et SDK inchangés, aucun nouveau binding, D1, cron ou coût. Données de soins locales dans IndexedDB et export existant, import Fits non destructif.
- Worker `allure-app` version `5c534ae3-d42e-4828-a4a0-4866fd4a9888`, déploiement `d6e2f6aa-bcbd-42d7-856a-a8e6964bbb3a` à 100 %, SHA-256 distant identique, 25 assets vérifiés. 64/64 tests locaux réussis. CI #46163314917 en échec avant étapes (#100) ; publication manuelle explicitement autorisée par Léo.
- Backup `backup/allure-before-care-2026-11-28`, rollback V0.3.0 (exporter le carnet avant retour arrière après utilisation). Recette visuelle iPhone attendue : [FORGE #108](https://github.com/Leomgl/forge-app/issues/108). Pour #88, rebaser le candidat relations ALLURE sur V0.4.0 avant toute future publication afin de conserver le carnet.

---

## 27/11/2026 — ALLURE × LINK : candidats + recette LABO 07

- **LABO V0.12.3** déployée : [feuille 07 — ALLURE × LINK](https://laboratoire-app.q9pfwtztsc.workers.dev/), commit `3e569b9e6a16d30eb2ef03165174d8809966b93c`, Worker `048929ba-33e2-4b16-936a-167369e5e978`, déploiement `cca2b222-2f36-4dda-a58b-60cb1c7e16f1` à 100 %, 36 assets vérifiés, zéro binding, sauvegarde `backup/labo-before-allure-link-2026-11-27`. Contrats/SDK/UI canoniques candidats, transport fictif local sans accès au LINK de production.
- Candidats sur `feature/allure-relations-2026-11-27` (non déployés) : LINK V0.17.0 `c77058ee8e673b74502bd3c84827156a9b25b416`, ALLURE V0.3.1 `df3d4ecc4896c0508fe0e22bb66d2054269e9fb4`, CORTEX V0.8.11 `289eea47a2c79085fcd4a7d10371486587d7ec74`, REPÈRE V0.4.10 `5e3cef42174a3100127fdd82b16cf1ed23c0fb0b` (conserve V0.4.9).
- Trois permissions séparées : `allure-cortex-outfits` / `allure-cortex-packing` / `allure-stocker-packing` ; partage des collections autorisées sous Face ID. Noms, identifiants, pièces et état de préparation strictement nécessaires ; pas de photos, URL privées, prix, notes ou marques. Les cases restent modifiables dans ALLURE uniquement. Consommateurs : références ID locales, aucune duplication des collections, aucune notification. Publication à l'activité de la source, pas de cron/polling/Push.
- Tests locaux : LINK 72/72 (dont D1 simulé SQLite et authentification HMAC), ALLURE 57/57, REPÈRE 15/15, LABO smoke et scénarios fonctionnels OK ; CORTEX 136/142, les six échecs statiques sont déjà identiques sur la base (134/140), nouveaux tests OK. Recette physique iPhone non effectuée.
- **En attente de validation LABO iPhone** ([FORGE #88](https://github.com/Leomgl/forge-app/issues/88)) : vérifier permissions indépendantes, rattachements, progression, révocation/réautorisation et hors ligne. Ensuite sauvegarde puis migration additive `0012_allure_collections.sql` dans HUB_DB existant et déploiement des quatre candidats. Aucune migration, permission ou donnée de production modifiée à ce stade.

---

## 27/11/2026 — ALLURE V0.3.0 : identité LINK uniquement

- **ALLURE V0.3.0** (`Leomgl/vestiaire-app@84fe601d084ea35e08672db9fa758df7c84e36a4`) : réglages de jumelage par code temporaire, approbation Face ID dans LINK, stockage IndexedDB dédié. SDK LINK canonique épinglé à `221eac90471cb8d7f7da32406b993c01e168329c` et deux empreintes SHA-256 dans link.lock.json. Aucun partage de dressing, silhouette, valise ou photo, aucune activation Push, aucun changement à CORTEX/REPÈRE/LINK serveur. Statut local = identité, pas autorisation de relation.
- Worker `allure-app` version `eda42e4d-bd07-4d9a-a656-f2a5330e97f2`, déploiement `9953c341-aad6-41f1-b7e7-e1268f9b2561` à 100 %, bundle exact, zéro binding. 56 tests locaux réussis ; CI 46054074236 échouée avant les étapes (incident #100).
- Sauvegarde `backup/allure-before-link-pairing-2026-11-27`. Recette iPhone + association explicite attendues, relations `allure.outfits` et `allure.packing` à valider dans LABO puis consentir ; [FORGE #88](https://github.com/Leomgl/forge-app/issues/88) ouvert. Le correctif de MAJ V0.2.2 est conservé pour recette sur cette version (#106).

---

## 27/11/2026 — ALLURE V0.2.2 : bouton de mise à jour

- **ALLURE V0.2.2** (`Leomgl/vestiaire-app@3f21a94250e1578f180ca3981e92c140b6535dd6`) : manifeste de version réseau/no-store (hors précache), shell réseau-first avec repli hors ligne, updateViaCache none. Correction du SW hôte, BLOCKS 0.18.0 inchangé. Données IndexedDB et cache privé préservés.
- Worker `allure-app`, version `8eb43e43-35a7-4ed7-a12c-0d5b850695dc`, déploiement `a6e64794-02c2-457c-958f-cafafe34f991` à 100 %, bundle identique. 50 tests locaux réussis. GitHub Actions : failure. Aucun step exécuté (incident #100).
- Backup `backup/allure-before-pwa-update-fix-2026-11-27` ; V0.2.1 validée, une dernière relance possible avec l'ancien SW, recette de la prochaine mise à jour iPhone attendue. [FORGE #106](https://github.com/Leomgl/forge-app/issues/106), LINK séparé [#88](https://github.com/Leomgl/forge-app/issues/88).

---

## 27/11/2026 — ALLURE V0.2.1 : finitions vestiaire/valises

- **ALLURE V0.2.1** (`Leomgl/vestiaire-app@d201506bfdf0b921f489445c9f66ff9021576cd5`) : couleurs FR/EN, recherche combinée, catégories repliables, désélection par valise/toutes, retrait direct de pièces, édition/suppression valises, aperçu Fits à détourage local réversible si accès image autorisé.
- Worker `allure-app`, version `034ddd32-7495-4b01-93c6-d365fdfca0a8`, déploiement `58c68d1e-be89-4755-9341-090dd9488812` à 100 %, bundle identique. 46 tests locaux passés, CI GitHub toujours en échec avant les étapes (#100).
- BLOCKS 0.18.0 pin inchangé, 20 assets ; données locales, schéma et cache privé conservés (champ optionnel deletedTripIds pour suppressions Fits, préférence par tenue). Aucun partage LINK ni ressource supplémentaire, images originales non modifiées.
- Backup `backup/allure-before-packing-finish-2026-11-27` ; V0.2.0 validée, recette V0.2.1 iPhone et détourage réel à confirmer. [FORGE #106](https://github.com/Leomgl/forge-app/issues/106).

---

## 27/11/2026 — ALLURE V0.2.0 : vestiaire et valises

- **ALLURE V0.2.0** (`Leomgl/vestiaire-app@03103238b020facd98cb3bc6b7b1c63a27476a74`) : inventaire par catégories dépliables, recherche globale, fiche de consultation/édition, affectation multi-valises ; cartes photo/nom à cocher et progression de rangement.
- Worker `allure-app`, version `d83e011c-8ef2-46f0-b68b-567bf8309c80`, déploiement `b2ee5e5d-073c-4278-a283-f949fdda79f1` à 100 %. Bundle distant identique ; 38 tests locaux réussis, CI GitHub en échec avant les étapes (#100).
- BLOCKS 0.18.0 (`f49408c373b9715b177e4ba606bcc678f0774c08`), empreintes vérifiées, 19 routes. Pas de nouvelle dépendance ni de changement LINK ; stockage local IndexedDB, schéma `allure.state.v1`, images Fits privées, tenues et cache conservés. Séparation `itemIds` (prévu) / `packedIds` (rangé) sans migration.
- Sauvegarde `backup/allure-before-wardrobe-packing-2026-11-27` ; recette visuelle iPhone attendue, [FORGE #106](https://github.com/Leomgl/forge-app/issues/106) en cours.

---

## 27/11/2026 — ALLURE V0.1.9 : barre de navigation corrigée

- **ALLURE V0.1.9** (`Leomgl/vestiaire-app@380fa6a24d45d1234aa45ff9a8dbcdeeecdbe3d4`) : suppression des anciens glyphes CSS redondants ; six icônes SVG canoniques, onglet actif accentué, navigation responsive conservée.
- **BLOCKS 0.18.0 / icons@1.0.0**, commit `f49408c373b9715b177e4ba606bcc678f0774c08` : dépendance et hashes inchangés. STUDIO 0.3.0, données locales et photos Fits préservés.
- Worker existant `allure-app`, version `41947af6-0caf-475c-bb7a-a8e9e5ff7e71` à 100 %, bundle identique au build GitHub, 32 tests locaux réussis. Aucun nouveau binding, stockage ou frais. Backup `backup/allure-before-nav-icons-fix-2026-11-27`.
- Statut : validé par Léo le 27/11/2026, correctif clôturé. [FORGE #105](https://github.com/Leomgl/forge-app/issues/105).

---

## 18/11/2026 — STUDIO 0.3.0 validé et diffusé dans ALLURE / RACK

Validation explicite utilisateur de la refonte compacte sur LABO : canevas 3:4 prioritaire et quatre onglets **Pièces · Élément · Calques · Fonds** (un panneau à la fois, sélection d'un élément → inspecteur). Transparence alpha par défaut, neuf fonds, `blocks.studio.v1`, annuler/rétablir, calques et compositions préexistantes conservés.

- **BLOCKS** bibliothèque 0.17.0 / STUDIO 0.3.0, promotion validée au commit `961d6ad7bf5821228337e936a00e6e5f7d153ae0` sans modification du moteur.
- **LABO** utilise déjà les mêmes sources STUDIO 0.3.0 via commit BLOCKS `f870b0296524d17bc05f5bad1ab299a0ebf2440f` ; la promotion metadata ne nécessite pas un redéploiement.
- **ALLURE V0.1.7** : `Leomgl/vestiaire-app@e0875010dbb0e607ccd1a5ed17768925d96f6ac4` ; `blocks.lock.json` versionné, recompilation Worker, aucun changement aux données Fits ni aux miniatures. Backup `backup/allure-before-studio-compact-ui-2026-11-18`.
- **RACK V0.5.4** : `Leomgl/airsoft-app@bb43d2b33f80cb11f37f3f763456937d6994799b` ; `studio.lock.json` versionné, uniquement les deux assets STUDIO remplacés, autres BLOCKS / variantes / classes / images inchangés. Backup `backup/rack-before-studio-compact-ui-2026-11-18`.
- Workers Cloudflare `allure-app` et `rack-airsoft-concept` mis à jour ; leur contenu de production a été comparé et correspond exactement aux commits GitHub. Versions publiées V0.1.7 / V0.5.4 et caches SW incrémentés.
- **Recette :** contrôles de source, contrat, assemblage et contenu Cloudflare satisfaisants ; vérification tactile post-publication sur iPhone encore à faire. GitHub Actions échoue sur ces repos avec des jobs sans étapes rapportées ; ne pas déclarer de CI verte (incident distinct de la promotion STUDIO).

Suivi [FORGE #99](https://github.com/Leomgl/forge-app/issues/99). Pas de D1, permission LINK, Push, migration destructive ni nouveau service.

---

## SYNAPSE officiellement VALIDÉ — 16/11/2026

L'utilisateur confirme l'approbation définitive de **SYNAPSE** déjà intégré dans **CORTEX**. Capture compacte AUTO / RDV / RAPPEL / NOTE / DÉPENSE, confirmation obligatoire, parser local et contrat `blocks.capture.v1` conservés. **BLOCKS 0.12.0 / SYNAPSE 1.0.0**, commit `f6ca7eb09c5a8d2490777ce491c987dce8071947` ; qualification de stabilité sans modification du code de capture. Cortex utilise déjà la même fonctionnalité via le module `synapse@0.5.0` épinglé dans son ancien lock : **pas de redéploiement Cortex nécessaire ni effectué**. **LABORATOIRE V0.9.4** commit `0c9e01accb18e1ae0212848dcb26c9de7b663211`, cinq feuilles **01 / 02 / 03 / 04 / 05 ✓ VALIDÉES**, plus de prototype en attente. Worker LABO existant `laboratoire-app` à **100 %**, version `f4a3d90e-4bd9-4479-a949-6aa235ea1b3d`, zéro binding supplémentaire. [FORGE #58 clôturé](https://github.com/Leomgl/forge-app/issues/58). Aucun changement des données Cortex, de LINK, ni du moteur Push.

---

## VALIDATION OFFICIELLE — PHARMA BLOCKS 1.0.0 (16/11/2026)

**PHARMA** est désormais **VALIDÉ** comme module réutilisable suite à l'approbation explicite de l'utilisateur. UI compacte (semaine 7 jours, cases de prise, Traitements avec stock/recharge intégrés, Historique), schéma compatible `blocks.ordo.v1`, import `@leo/blocks-app/pharma` / `pharma-styles`, `mountPharma`. **BLOCKS 0.11.0**, module `ordo@1.0.0`, commit `fee33da9d474eb99995e15aa58f5355d5f3d8cdb`, CI verte. **LABORATOIRE V0.9.3**, feuille **05 ✓ VALIDÉ**, avec 01/02/04 validées, 03 SYNAPSE en essai. Worker `laboratoire-app` version `f9162cd9-26a4-4d12-8460-c6012dcc7014` déployée à **100 %** ; 0 binding, aucune modification LINK/Cortex. [FORGE #76 terminée](https://github.com/Leomgl/forge-app/issues/76). Suite [FORGE #77](https://github.com/Leomgl/forge-app/issues/77) : intégration métier Cortex et notifications LINK **non réalisées** ; sécurité et rappels à qualifier avant usage réel.

---

## MISE À JOUR 16/11/2026 — PHARMA 0.2.1 stocks intégrés

PHARMA (feuille 05 LABORATOIRE) réunit maintenant **traitements et stocks dans une seule fiche** : solde, seuil bas et réapprovisionnement. Plus de volet Stocks indépendant. BLOCKS `0.10.2` / `ordo@0.2.1` commit `4263e7905d1ee857a844524f1b39e4d9cab7f4c7` ; LABO `V0.9.2` commit `08e460530ee0193ef99d942f4cc8b3bac80c47ca` déployé à 100 % sur le Worker existant `laboratoire-app` (version `80efcc87-62e3-448d-9ce3-c4d858bfec06`). Aucune nouvelle base, Worker, autorisation LINK ou notification. Recette iPhone en attente, [FORGE #76](https://github.com/Leomgl/forge-app/issues/76).

---

## ACTUEL — PHARMA / LABO 16/11/2026

- **BLOCKS** V0.10.1, source commit `f571ad11b4dc471f29e5b0b51c4b124857282f46`. Module public **PHARMA V0.2.0** (`mountPharma`), encore enregistré en interne comme `ordo@0.2.0` et stocké dans `src/ordo.mjs` / `src/ordo.css` pour la compatibilité des premiers tests. Contrat des données `blocks.ordo.v1` inchangé.
- **LABO** V0.9.1, repo `Leomgl/laboratoire-app` commit `bc8c53c41f23cdbb0b96f1760fb9e6a148fee1b7`, version BLOCKS verrouillée dans `blocks.lock.json`. 25 assets en bundle, aucun stockage/Push distant.
- **Cloudflare** : Worker existant `laboratoire-app` version `485f01a9-46d6-4075-9316-82cbdb73e62c`, déploiement `ac0f0d26-4a20-4551-834b-e941e2a1a5ba` à 100 %, 0 binding, date compatibilité inchangée. Tests CI [BLOCKS](https://github.com/Leomgl/blocks-app/actions/runs/43924347603) et [LABO](https://github.com/Leomgl/laboratoire-app/actions/runs/43924494594) verts.
- **LINK et CORTEX : non modifiés.** Aucune permission médicale ou notification PHARMA encore programmée. Tests physiques sur iPhone attendus avant de déclarer le module stable, [FORGE #76](https://github.com/Leomgl/forge-app/issues/76).

---

## Architecture actuelle — deux relations Rituels → Cortex via LINK (16/11/2026)

Les applications ne s'appellent jamais directement. **LINK V0.14.0** centralise pairing, grants owner Face ID et agrégats autorisés. Routes source Rituels : `travel_kits` (collection de trousses vers Voyages Cortex) et `routine_summary` (compteurs du jour vers Accueil Cortex). Droits séparés et fermés par défaut. Le second contrat n'existait pas en D1 à la publication : l'utilisateur devra le préparer et autoriser lui-même. Rituels V0.4.0 et Cortex V0.5.4 consomment exclusivement les endpoints LINK existants/nouveaux ; pas de dépendance directe Rituels ↔ Cortex. BLOCKS et moteur Push non modifiés ; table `link_routine_snapshots` ajoutée à la même D1, pas d'infrastructure additionnelle.

**Versions de référence de production** : LINK `2a67b323-aca6-46cd-807d-fc531ff8b99f`, Rituels `b73e65a2-dae5-40d8-87f2-615fce77bef6`, Cortex `3611b3c6-d015-4a00-a254-e3aca4208a02`, tous à 100 %. [FORGE #67](https://github.com/Leomgl/forge-app/issues/67). Les sections plus anciennes ci-dessous documentent les étapes précédentes, **pas** le statut présent.

## RITUELS V0.3.3 — cause racine écran Produits vide corrigée (16/11/2026)

- **Incident constaté par capture iPhone** : l'app V0.3.1 affichait « Mes produits » et « Nouveau produit », mais aucune section ; icônes de la navigation basse également absentes. Le catalogue local n'était pas nécessairement vide.
- **Diagnostic reproduit** sur navigateur avec IndexedDB préalablement peuplé : `Cannot access 'eventDescriptions' before initialization` puis `Cannot access 'CATALOGUE_GROUPS' before initialization`. Le shell était monté et la navigation initiale déclenchée **avant** l'initialisation des constantes top-level. La V0.3.2 (fallback des anciennes catégories) était une protection utile mais **ne réparait pas cette panne**.
- **Vrai fix V0.3.3** : déplacement du montage `mountAppShell` et de la décoration des pictogrammes **après** toutes les constantes de l'app ; conservation du fallback des groupes hérités et de l'isolement des fiches malformées.
- **Tests de régression réels** : [Chromium/WebKit 320/390px](https://github.com/Leomgl/rituels-app/actions/runs/43818039846) PASS, chargement avec journal et trousse préexistants, 12 produits dans des groupes locaux obsolètes, 12 fiches rendues après rechargement, stock Sport ajusté à 14 ml préservé, aucune erreur JavaScript, Trousse sans débordement. **33/33 tests métier** et [smoke public](https://github.com/Leomgl/rituels-app/actions/runs/43818102689) verts.
- **Routine approuvée et appliquée** : matin Thirst Quencher → crème visage 24h → Beard Hydrator → anti-transpirant ; soir Thirst Quencher → crème visage. Huile barbe occasionnelle, non forcée dans le suivi quotidien. Une fiche Beard Hydrator éditée manuellement conserve ses choix.
- **Publication** : [Rituels V0.3.3](https://rituels-app.q9pfwtztsc.workers.dev/), Cloudflare Worker `rituels-app`, version `b97b79fc-d237-4534-88df-2feac698465d` à 100 %, deployment `ed385e5e-083a-43e1-9917-6132a5030a33`. SW `rituels-v0.3.3`; toujours 0 binding/D1/cron/Push. LINK/Cortex inchangés, BLOCKS V0.3.3 SHA `700ae421a2c2d56536c3793afa9f6f807973e72a`.
- **À valider par utilisateur** : installer la mise à jour, relancer l'app sans la supprimer, confirmer catégorie Produits, photos, navigation basse, Trousse et étapes matin/soir sur l'iPhone réel. Ticket [FORGE #54](https://github.com/Leomgl/forge-app/issues/54) encore ouvert.

## RITUELS V0.3.1 — régression iPhone, catalogue et soins barbe corrigés (16/11/2026)

- **Version déployée** : [Rituels](https://rituels-app.q9pfwtztsc.workers.dev/) V0.3.1, Cloudflare Worker `rituels-app` version `6c4f3e19-45d3-4ed0-a305-06d5bc32ff7e`, deployment `7f395146-b182-4893-be6d-9240f2969bfa`, trafic **100 %**. Aucun nouveau binding, D1, cron ou Push.
- **Incident iPhone** : utilisateur ne voit plus les produits dans leurs catégories et signale un bug visuel dans Trousse. Sur Chromium 390 px, la création d'une trousse avec le sélecteur de 12 produits causait **543 px de largeur**, source d'un débordement horizontal. Les 12 produits étaient présents dans le DOM frais. À corriger aussi contre les fichiers PWA obsolètes en cache.
- **Patch** : styles responsive `minmax(0,1fr) auto`, limites de largeur et retours à la ligne dans Trousse et Produits ; service worker `rituels-v0.3.1` **network-first avec fallback offline** pour app/modules/CSS ; Réglages À propos à version dynamique.
- **Barbe identifiée** : anciens placeholders corrigés **sur place** en **Rituals Homme Beard Hydrator 30 ml** (SKU `1116297`) et **Rituals Homme Hair & Beard Oil 30 ml** (SKU `1120294`). Images URL packshot officielles Rituals, recommandations ciblées peau mixte/barbe 1–3 cm. `enrichBeardCatalogue` idempotente préserve IDs, quantités calibrées, stocks, noms custom, coches 7J, kits et journal, sans créer de doublons.
- **Recette technique** : **31 tests métier**, qualité CI [verte](https://github.com/Leomgl/rituels-app/actions/runs/43803339407), smoke HTTPS [vert](https://github.com/Leomgl/rituels-app/actions/runs/43803266353), **tests UI Chromium + WebKit (320 et 390 px)** [verts](https://github.com/Leomgl/rituels-app/actions/runs/43803216481). Tous les 12 produits sont visibles dans 7 catégories ; Trousse ne déborde pas après création/ajout. Recette sur **l'iPhone physique** encore requise.
- **Routine proposée non encore appliquée** : matin lavage doux → Thirst Quencher → fine crème visage → Beard Hydrator léger → anti-transpirant → SPF30+ si exposition (non possédé) ; soir lavage doux → sérum si besoin → crème ; huile barbe seulement en finition 2 gouttes 2–4x/semaine, lotion Sport ou Sakura après douche en alternative, after-shave les jours de rasage et shampooing selon besoin. Préserver routines utilisateur jusqu'à validation.
- **Architecture intacte** : source GitHub [rituels-app](https://github.com/Leomgl/rituels-app), BLOCKS 0.3.3 verrou `700ae421a2c2d56536c3793afa9f6f807973e72a`, schéma IndexedDB V1 inchangé ; LINK/Cortex non activés. Suivi [FORGE #54](https://github.com/Leomgl/forge-app/issues/54).

## RITUELS V0.3.0 — catalogue personnel 12 produits (16/11/2026)

- **App publique** : https://rituels-app.q9pfwtztsc.workers.dev/ — Worker Cloudflare `rituels-app` version `d0d97116-8a0b-487c-afa5-912772eddefc`, déploiement `104ac24b-4cb1-450f-9ede-19da2f600127`, trafic **100 %**, sans D1/binding/cron/Push.
- **Source** : [Leomgl/rituels-app](https://github.com/Leomgl/rituels-app), version PWA **V0.3.0**, cache Service Worker `rituels-v0.3.0` ; BLOCKS **0.3.3** verrouillé commit `700ae421a2c2d56536c3793afa9f6f807973e72a`, LINK/Cortex inchangés et non activés.
- **Contenu** : 12 produits au total, dont Sport Body Lotion 70 ml déjà présent. 11 ajouts : Thirst Quencher 20 ml ; Sakura Whipped Body Cream 50 ml ; Caffeine Shampoo 70 ml ; 24h Face Cream 20 ml ; After Shave Gel 100 ml ; Anti-Perspirant 50 ml ; Homme Shower Foam 50 ml ; Ayurveda Hand Balm 70 ml ; hydratant barbe (référence/volume inconnus) ; huile barbe (référence/volume inconnus) ; Silver Suede Travel 15 ml.
- **Catalogue** : sections Visage, Barbe, Rasage, Corps & douche, Cheveux, Mains, Parfum. Fiches premium préservées : niveau restant curseur 0–100 % (si contenance connue), réserve −/+, conseils repliables, Modifier.
- **Photos** : 8 URLs WebP du fabricant Rituals **contrôlées HTTP 200** [action temporaire terminée](https://github.com/Leomgl/rituels-app/actions/runs/43800246856) ; quatre visuels absents plutôt qu'associer un faux format (Sakura 50ml, Face Cream 20ml, barbe x2). Aucun fichier police ou image de marque dupliqué dans BLOCKS.
- **Routine conseillée** : matin Thirst Quencher → 24h Face Cream, plus anti-transpirant ; soir Thirst Quencher → 24h Face Cream, fréquence libre à personnaliser. Body Lotion pilote reste en routine libre existante. Les produits non quotidiens restent hors suivi sauf activation dans Modifier. Une protection solaire n'est pas ajoutée à l'inventaire : non fournie dans les photos.
- **Données** : `seedFullCatalogue` est idempotente et **strictement additive**, sans modification des fiches locales existantes, stocks ajustés, coches 7J, kits ou journal ; même IndexedDB V1. Marque et contenance barbe non inventées.
- **Tests** : **28 tests métier** et CI [verte](https://github.com/Leomgl/rituels-app/actions/runs/43800488341), contrôle HTTP live V0.3.0 [vert](https://github.com/Leomgl/rituels-app/actions/runs/43800529613). Vérification tactile et conservation lors de la mise à jour iPhone toujours requises. Ticket : [FORGE #54](https://github.com/Leomgl/forge-app/issues/54).

## RITUELS V0.2.1 — curseur restant et validation de routine (16/11/2026)

- **Publication** : https://rituels-app.q9pfwtztsc.workers.dev/ — Worker Cloudflare `rituels-app` version `5ab038a1-ceca-4238-a62d-bdb87824bc33` à **100 %**, déploiement `2801f7bd-f9a0-480b-8e5d-5bffdf88e4ab`. Zéro nouveau binding/D1/cron/Push.
- **Fiche produit** : la jauge passive de consommation est remplacée par un **curseur natif tactile 0–100 % de quantité restante dans le tube ouvert**, avec actualisation instantanée de l'affichage puis enregistrement du niveau en ml à la fin du geste. Les boutons « Noter une utilisation », « Ajuster la jauge » et « Ouvrir un tube » ont été retirés : **« Modifier » est la seule action de fiche restante**. Le `− / +` de la réserve (tubes neufs) et les conseils repliables demeurent. L'édition de fiche permet toujours de corriger manuellement les niveaux et quantités.
- **Routine** : chaque soin affiche un bouton réversible **✓ Valider / ✓ Fait** pour la date sélectionnée. Le produit pilote non encore assigné à matin/soir apparaît dans une **routine libre**, cochable sans décompter automatiquement le stock. Les coches libres influencent la roue de progression et les indicateurs du calendrier 7J ; les routines matin/soir existantes utilisent également le bouton tactile.
- **Données** : schéma IndexedDB V1 conservé, historique et produits locaux inchangés, BLOCKS V0.3.3 commit `700ae421a2c2d56536c3793afa9f6f807973e72a` inchangé. LINK/Cortex toujours inactifs.
- **Qualité** : 22 tests métier et contrôle syntaxe ; smoke HTTP public [réussi](https://github.com/Leomgl/rituels-app/actions/runs/43796281071). Version PWA `V0.2.1`, Service Worker `rituels-v0.2.1`. Test tactile iPhone et persistance après mise à jour encore à confirmer.
- **Suivi** : [FORGE #54](https://github.com/Leomgl/forge-app/issues/54) et [repo GitHub](https://github.com/Leomgl/rituels-app).

## RITUELS V0.2.0 — fiche pilote Rituals 70 ml (16/11/2026)

- **App** : https://rituels-app.q9pfwtztsc.workers.dev/ — Worker Cloudflare `rituels-app`, version `25ad32c5-3bb7-4e9a-9ef4-aa4d2f483ca7` à **100 %**, déploiement `92fcba1f-cb6d-40cd-aa3e-b33a09ab076c`. **0 D1 / nouveau binding / Push / cron**.
- **Code** : [Leomgl/rituels-app](https://github.com/Leomgl/rituels-app) V0.2.0, 18 tests métier + vérifications de syntaxe [CI verte](https://github.com/Leomgl/rituels-app/actions/runs/43795078485), contrôle HTTP public [réussi](https://github.com/Leomgl/rituels-app/actions/runs/43795078471).
- **Premier produit** : Rituals Sport Anti-Dryness Body Lotion, charbon actif, **70 ml** (SKU `1116311`) selon photographie fournie. **Packshot officiel** : `https://rituals.scene7.com/is/image/rituals/1116311-rituals-sport-body-lotion-70ml:3-by-4?fmt=webp-alpha&hei=1600&resMode=sharp2&wid=1200` (WebP, HTTP 200 confirmé). Fiche officielle `https://www.rituals.com/fr-fr/sport-anti-dryness-body-lotion-70ml-1116311.html`.
- **Fiche produit** : visuel, nom, format, jauge **consommation du tube ouvert** (0–100 %), correction manuelle du volume restant, compteur compact `− / +` **tubes neufs en réserve** (sans achat ni dépense Cortex), accordéon discret « Conseils d’utilisation » et source Rituals. Usage manuel également conservé.
- **Routine** : aperçu de la future carte avec nom, photo et conseil court, sans assigner matin ou soir avant décision de l'utilisateur ; pas de progression fictive dans le calendrier 7J.
- **État initial** : tube 70/70 ml **estimé**, étiqueté « niveau initial à vérifier », réserve de tubes neufs `0` ; ajuste via la fiche, aucune quantité réelle déduite de la photo. Produit injecté une seule fois sur catalogue local vide ; si des produits préexistent, aucun écrasement et ajout pilote explicite possible.
- **Architecture** : BLOCKS 0.3.3 verrouillé SHA `700ae421a2c2d56536c3793afa9f6f807973e72a`. Persistance IndexedDB V1 et contrats LINK/Cortex inchangés, connexion LINK toujours inactive. PWA `V0.2.0`, SW `rituels-v0.2.0`. Photo distante fournie par Rituals, disponibilité hors ligne de l'image non garantie avant chargement.
- **Reste** : recette visuelle et tactile sur iPhone, validation de la fiche / du stock et de l'aperçu de routine ; définir ensemble le planning et les doses futures. [FORGE #54](https://github.com/Leomgl/forge-app/issues/54).

## RITUELS V0.1.2 — accueil épuré et jauge circulaire (16/11/2026)

- **Publication** : Worker Cloudflare `rituels-app`, [PWA](https://rituels-app.q9pfwtztsc.workers.dev/), version `0e8fc780-6f1d-4376-9d06-42784a5d0406` à **100 %**, déploiement `51b3dac7-975b-46c5-852f-60474d6442c1`. Aucun nouveau binding, D1, cron, Worker ni ordonnanceur Push.
- **Application** : V0.1.2 / SW `rituels-v0.1.2`; les trois cartes Accueil (« Étapes terminées », « Produits suivis », « Stocks à surveiller ») disparaissent. Les alertes réelles de stock faible restent disponibles.
- **Remplacement de l'étoile** : roue de 32 graduations avec pourcentage 0–100 % au centre du message d'accueil. Progression calculée à partir des étapes matin et soir **de la date sélectionnée** ; mise à jour à la coche, à la décoche et au changement de jour. Lecteurs d'écran : rôle progressbar, valeur et nombres d'étapes.
- **Dépendances et données inchangées** : BLOCKS V0.3.3 épinglé `700ae421a2c2d56536c3793afa9f6f807973e72a`; ni duplication de module, ni migration IndexedDB, ni échange LINK/Cortex actif. Ancienne version Cloudflare `33567125-0e52-4023-b4dc-ccc112e4c653` conservée comme référence de rollback.
- **Recette** : 12 tests métier et syntaxe CI ; vérification HTTP externe du bundle et du retrait des cartes via [Actions GitHub](https://github.com/Leomgl/rituels-app/actions). À confirmer sur iPhone : rendu, actualisation après coche/décoche, changement de date et persistance après mise à jour. [FORGE #54](https://github.com/Leomgl/forge-app/issues/54).

## RITUELS V0.1.1 — pictogrammes, typographie et suivi sur 7 jours (16/11/2026)

- **PWA** : https://rituels-app.q9pfwtztsc.workers.dev/ ; Worker `rituels-app` Cloudflare version `33567125-0e52-4023-b4dc-ccc112e4c653` à **100 %**, déploiement `de2eba0c-4641-4edd-9e80-4f657e5df96e` ; 0 binding, D1, cron ou moteur Push ajouté.
- **GitHub** : `Leomgl/rituels-app`, V0.1.1, branche `main`; CI métier et syntaxe [verte](https://github.com/Leomgl/rituels-app/actions/runs/43792020576), contrôle HTTP externe sur la nouvelle version [réussi](https://github.com/Leomgl/rituels-app/actions/runs/43792162907).
- **UI** : pictogrammes SVG ajoutés comme décoration par l'app au shell de navigation BLOCKS officiel (sans le modifier) ; typographie éditoriale Bodoni 72 / Didot / Baskerville / Georgia (polices système, pas de fichier propriétaire The Seasons).
- **Home** : message selon heure locale ; 7 dates locales glissantes avec état matin/soir, sélection manuelle du jour et retour à aujourd'hui ; rattrapage explicite de la veille après 00h sans déplacer les anciennes coches. Gestion des changements de mois/année et des stocks inchangée.
- **Dépendances** : BLOCKS V0.3.3 SHA `700ae421a2c2d56536c3793afa9f6f807973e72a` identique ; données IndexedDB inchangées ; LINK/Cortex toujours inactifs. Service Worker et version PWA `V0.1.1`, cache `rituels-v0.1.1`.
- **Statut** : publication et tests distants validés, **recette tactile iPhone en attente** (confort de la typo, navigation 4 boutons, historique 7J, rattrapage après minuit, mise à jour sans perte de données). Suivi [FORGE #54](https://github.com/Leomgl/forge-app/issues/54).

## RITUELS V0.1.0 — dépendances et publication (16/11/2026)

- **Source** : `Leomgl/rituels-app@c053a7dde4f4ad8d72fcbfed42b7a8e12f1efdcf`, tests 6/6, CI verte. Build reproductible `scripts/build.mjs` utilisant un clone privé `Leomgl/blocks-app` au commit exactement verrouillé.
- **BLOCKS** : 0.3.3 / `700ae421a2c2d56536c3793afa9f6f807973e72a` ; modules shell, settings, theme, density, pwa-update, blocks.css, palettes.css ; intégration compilée au Worker, aucune duplication source dans l'application. Distribution PATCH automatisée encore incomplète (#51).
- **Cloudflare** : `rituels-app` version `039ff052-8b20-4584-a509-39e2dce9047d` déployée à 100 %, workers.dev activé, 0 binding / D1 / cron ; contenu intégralement statique.
- **Données** : stockage propriétaire local IndexedDB et JSON exportable/importable ; pas de synchronisation multi-appareil ou de sauvegarde distante garantie. PWA hors ligne via cache versionné.
- **LINK** : intention uniquement, SDK/identité/pairing/notifications non branchés à cette version. Les achats confirmés et liens de trousses vers Cortex nécessiteront contrats idempotents et permissions via LINK. Le Worker LINK et son ordonnanceur ne sont pas modifiés.
- **Validation** : CI et publication confirmées ; contrôle HTTP public indépendant réussi ([Actions](https://github.com/Leomgl/rituels-app/actions/runs/43790849303)) ; fonctionnement tactile iPhone reste en recette (#54).

## CORTEX V0.1.2 — consolidation de l'interface (16/11/2026)

## LINK V0.13.3 — Contrôle de version résistant au cache (16/11/2026)

- **Live** : Worker `link-app`, Cloudflare version `f637f007-d717-4ade-a285-ada0be63647f` (#58) à 100 %. 25 bindings, D1 `HUB_DB` et DO `LINK_NOTIFICATION_SCHEDULER` conservés.
- **Réparation LINK-only** : adaptateur `ui/settings-ui.mjs` fournit `/version.json?check=<version>` à l'orchestrateur BLOCKS inchangé ; SW ne pré-cache/intercepte plus `/version.json` ; Worker envoie `Cache-Control: no-store` pour ce manifeste. Cache PWA `link-shell-v0.13.3-ui`.
- **Preuve** : [LINK PR #11](https://github.com/Leomgl/link-app/pull/11), [CI verte](https://github.com/Leomgl/link-app/actions/runs/43789586425), simulation d'un ancien manifeste en cache. Aucun code Push/API/DB métier modifié. Recette sur iPhone installée en attente ([FORGE #57](https://github.com/Leomgl/forge-app/issues/57)).


## LINK V0.13.2 — Raccourci Face ID sans nouvelle dépendance (16/11/2026)

- Worker Cloudflare version `f07d14df-d75a-4813-a1c0-c990423beab6`, déployée à 100 %, avec les mêmes **25 bindings**, D1 `HUB_DB` et ordonnanceur DO `LINK_NOTIFICATION_SCHEDULER` que V0.13.1.
- Bouton « Face ID » Accueil → événement UI `link:owner-unlock-request` → fonction WebAuthn propriétaire préexistante `doLogin()` → événement `link:overview` pour les métriques. Rien n'est exposé tant qu'une session owner authentifiée n'existe pas.
- BLOCKS V0.3.3 inchangé ; PWA `link-shell-v0.13.2-ui` rafraîchie ; aucun nouveau Worker, secret, moteur Push, route ni droit. [PR LINK #10](https://github.com/Leomgl/link-app/pull/10), [FORGE #56](https://github.com/Leomgl/forge-app/issues/56).


**PWA publiée** : https://cortex-app.q9pfwtztsc.workers.dev/ ; Cloudflare `cortex-app` version `37880540-cdbc-4a31-8a8b-dbb254f31b4c` à **100 %**, sans nouveau binding/D1. [CI CORTEX V0.1.2 verte](https://github.com/Leomgl/Cortex-app/actions/runs/43787564500). **Recette tactile iPhone en attente**.

- Navigation : correction de la barre inférieure héritée de BLOCKS (transform/position), **5 icônes dynamiques** utilisant `currentColor` et les tokens d'apparence BLOCKS. Les raccourcis 1 et 2 suivent le module choisi.
- Modules : Organisation (Agenda, Rappels, Notes) ; Carnet personnel (Contacts) ; Finances (Budget).
- Agenda : calendrier mensuel cliquable, repères sur les jours occupés, recherche, sélection d'un jour pour voir/créer un RDV, prochains rendez-vous sous la grille.
- Rappels : bloc Aujourd'hui, liste par Tous / Priorité / Date, choix de priorité par rappel, zone Terminé.
- Contacts : prénom/nom, photos recadrées localement, quatre favoris, barre de recherche, index A–Z, import VCF et liens système tel/SMS/email.
- **Budget inchangé. LINK inchangé et ajourné**, en attendant une base UI robuste ; aucune synchronisation métier inter-app déclarée opérationnelle.
- Enregistrements IndexedDB et sauvegarde JSON préservés, BLOCKS V0.3.3 et SDK LINK verrouillés.
- Suivi : [FORGE #53](https://github.com/Leomgl/forge-app/issues/53).

## CORTEX — première app métier en recette (16/11/2026)

## LINK V0.13.1 — Réglages BLOCKS et dashboard (16/11/2026)

- **Production** : Worker existant `link-app`, version Cloudflare `f2ae0fa5-2ff8-43d5-8b3c-c5a334f2e71f` à 100 %. 25 bindings conservés ; D1 `HUB_DB` ID `d81d8dbe-1167-477e-a41b-8db74f5eec45` ; scheduler DO `LINK_NOTIFICATION_SCHEDULER` ID `4f150869ae0540349e38304e7f9ef398`.
- **Code** : [LINK PR #9](https://github.com/Leomgl/link-app/pull/9) fusionnée (squash `6f12df51f618f39be13cddd75f01468168ebd7b5`), CI [verte](https://github.com/Leomgl/link-app/actions/runs/43785260051).
- **BLOCKS** : V0.3.3 commit `92c79f8bd26be85ecdf50260090d7ee5f80355ae`, modules settings/theme/density/pwa-update/styles/palettes @1.0.0, imports canoniques au build, `blocks.lock.json` et vérifications SHA-256. **Propagation automatique des PATCH BLOCKS vers LINK non activée** : à faire dans #51.
- **Règle** : cette release ne change ni les API, ni le pairing, ni la D1, ni le Push, ni les permissions. Seul le Worker UI assemblé et la liste de cache du Service Worker ont changé. Recette réelle iPhone à faire, suivi [#52](https://github.com/Leomgl/forge-app/issues/52).


- **Repo** `Leomgl/Cortex-app`, URL `https://cortex-app.q9pfwtztsc.workers.dev/`, Worker `cortex-app`, Cloudflare 0 binding, 0 D1.
- **BLOCKS** V0.3.3, SHA `700ae421a2c2d56536c3793afa9f6f807973e72a` verrouillé ; import au build de Réglages, Me notifier, thème, densité, shell et mise à jour. Pas de sources dupliquées.
- **LINK** SDK navigateur commit `97f7ed86525351421a25eb204ae29c14f60a6443` ; pairing autorisé par propriétaire et intents opaques versionnées. LINK Worker/D1/DO et notifications inchangés. Synchronisation inter-app non livrée ; patchs externes en attente de contrat authentifié, chiffré et droits explicites. Push réel iPhone en attente de recette ; aucun second moteur.
- **Données** IndexedDB local : agenda, rappels, notes, contacts, budget ; export/import JSON. Pas de synchronisation entre appareils.
- **FORGE** : [#53](https://github.com/Leomgl/forge-app/issues/53). Ajouter CORTEX à la liste officielle des projets Forge (interface + Worker OAuth) dans un changement coordonné, sans redéployer le Worker en effaçant ses secrets.

# Dépendances techniques — nouvelle génération

## Validation officielle — deux premiers modules de BLOCKS

**Validation utilisateur officielle — 16 novembre 2026 : feuilles LABO 01 et 02 TERMINÉES.** L'utilisateur confirme que **tout est au vert** sur son iPhone. **Feuille 01 : Réglages universels VALIDÉS**, avec thèmes Graphite/Papier/Tabac/Minuit/Sauge, densités Compact/Normal/Spacieux, préférences persistantes, LINK dans Réglages, version, recherche et mise à jour. **Feuille 02 : Me notifier VALIDÉ**, avec RDV/pass/stock, rappels J/H/M, six échéances max et interface adaptable. **Les deux premiers modules sont prêts à être intégrés aux futures apps depuis BLOCKS V0.3.3**, coffre canonique non-PWA. LABO **V0.4.3** expose **deux badges « ✓ VALIDÉ »**, [CI verte](https://github.com/Leomgl/laboratoire-app/actions/runs/43780598930), version Cloudflare `7e0d3d94-8c68-4bfe-98f3-45f5da605aba` à 100 % ; code de modules inchangé. **FORGE #50 = Terminé**, tandis que #43/#44 restent les suivis évolutifs LABO et BLOCKS. LINK V0.13.0 et son moteur Push sont inchangés. **Ne pas confondre cette validation de modules avec un Push réel LABO (#47 non encore attesté) ou l'automatisation des rappels (#49 non développée).**


## M7 — Dernière évolution : densité universelle des Réglages

**M7 (16/11/2026) — Densité d'affichage réutilisable.** Le module **Réglages** de BLOCKS V0.3.3 accueille désormais dans **Préférences** un sélecteur **Compact / Normal / Spacieux**. API bibliothèque `src/density.mjs` : `normalizeDensity`, `applyDensity`, `mountDensityPicker` ; CSS structurel dans `src/blocks.css` (Shell, Réglages, Me notifier). Densité indépendante de la palette : cinq DA toujours disponibles, cibles tactiles ≥44–48 px. L'app hôte applique et persiste la valeur, **BLOCKS n'est pas une app**. **LABO V0.4.2** est le banc d'essai : `Réglages → Préférences`, persisté sous `lab-density-v1`, 18 assets déployés à 100 % sur Cloudflare Worker `f330afdb-6e13-433a-9977-05cca1666ae0`. GitHub CI [BLOCKS verte](https://github.com/Leomgl/blocks-app/actions/runs/43779810916) et [LABO verte](https://github.com/Leomgl/laboratoire-app/actions/runs/43780036982). **LINK V0.13.0 inchangé** : 25 bindings, D1 et ordonnanceur Push préservés. Me notifier toujours validé à 100 %, aucune modification de ses règles. **À valider physiquement sur iPhone** : les trois densités sur les cinq thèmes, persistance, lisibilité, tactile et absence de régression ; le module Réglages sera déclaré prêt pour les futures apps après cette validation. Voir tickets FORGE #44/#43.


## État de livraison finale — BLOCKS V0.3.2 / LABO V0.4.1

**M6 correctif de finition (16/11/2026)** : modules **Réglages** et **Me notifier** inchangés fonctionnellement, cinq thèmes disponibles. **BLOCKS V0.3.2** (source canonique, non-PWA) remplace la couleur blanche fixe du monogramme Shell par une couleur dérivée du fond, pour un contraste suffisant dans Minuit et les quatre autres palettes. **LABORATOIRE V0.4.1** importe BLOCKS depuis le SHA `8fedfa3e4c08c958a44b7bdc1c7616978ea48cae`, 17 assets. CI [BLOCKS verte](https://github.com/Leomgl/blocks-app/actions/runs/43778662474) et [LABO verte](https://github.com/Leomgl/laboratoire-app/actions/runs/43778771460) ; Worker LABO `e9205982-fbe9-48b9-8cc2-902f798ec662` déployé **100 %**. LINK V0.13.0 inchangé (25 bindings, scheduler Push préservé). Me notifier **validé par l'utilisateur** ; connexion LABO ↔ LINK **validée sur iPhone** ; à confirmer physiquement : rendu des 3 nouveaux thèmes et réception d'un Push test.


## M6 — Réglages/Apparence et Me notifier · 16/11/2026

**M6 — deux premiers modules réutilisables finalisés (16/11/2026).** **BLOCKS V0.3.1** est la bibliothèque canonique (ce n'est PAS une PWA). MODULE 1 : **Réglages universels** incluant la section **Apparence** et le sélecteur visuel `mountThemePicker` de cinq thèmes partagés : **Graphite**, **Papier**, **Tabac** (crème / brun tabac / cuivre), **Minuit** (bleu nuit / acier) et **Sauge** (olive / lin). Le **Shell/Structure** existe toujours comme composant technique, mais n'a plus de feuille démo autonome. MODULE 2 : **Me notifier** est **validé à 100 % par l'utilisateur**, code `notify-editor.mjs` inchangé ; configuration J/H/M jusqu'à 30 jours, maximum six rappels, RDV/pass/stock. LABO **V0.4.0** ne conserve que ses deux feuilles de test « Réglages » et « Notifier », branche BLOCKS au commit `7bdc4c897e142737b15ffac5574866a5a3eae191` (17 assets), et laisse la connexion LINK sous Réglages. Les préférences et rappels restent locaux/persistants. CI [BLOCKS](https://github.com/Leomgl/blocks-app/actions/runs/43777820077) et [LABO](https://github.com/Leomgl/laboratoire-app/actions/runs/43778200631) vertes ; worker LABO `6a9e17aa-1dad-422d-a859-20711acd3525` à 100 %. LINK V0.13.0, ses 25 bindings, D1 et ordonnanceur Push sont inchangés. **Association LABO ↔ LINK confirmée par l'utilisateur sur iPhone** ; réception d'un Push LABO et recette visuelle des nouveaux thèmes non encore confirmées physiquement. Suivi FORGE #43/#44, moteur automatique futur #49.


## M6 — Réglages et Me notifier : état actuel validé en code

**M6 — finalisation technique Réglages + Me notifier, 16 novembre 2026.** **BLOCKS est uniquement une bibliothèque**, pas une application PWA. Source canonique `Leomgl/blocks-app` **V0.3.0**, SHA précis `846f92de94a8a31ace6f4a4ed58bd9d4fd4bf3c4` (CI [verte](https://github.com/Leomgl/blocks-app/actions/runs/43777534738)). Deux composants stabilisés : **Réglages universels** (recherche, catégories dont état ouvert conservé après update, préférences fournies et persistées par l'app, actions async, version/À propos/mise à jour PWA et cleanup des extensions `decorate`) et **Me notifier** (`blocks.notify.v1` inchangé, RDV/pass/stock, offsets 0–43200 min / max six, rappel exactement à l'échéance, changement de contexte isolé). Les contrats sont dans `blocks-app/docs/SETTINGS.md` et `docs/NOTIFY-EDITOR.md`. **LABORATOIRE V0.4.0** importe ces modules via `blocks.lock.json` épinglé, les affiche et garde localement les valeurs **par scénario** ; bundle GitHub `cb2e69537d5bfdc75456cd7cf58c2955192fb4ff`, CI [verte](https://github.com/Leomgl/laboratoire-app/actions/runs/43777784164), Worker Cloudflare existant `a15681c1-11cc-4183-b600-3fc7ed6ddd53` à 100 % (16 assets, 0 bindings). **LINK V0.13.0 inchangé** (25 bindings, DO, D1 et Push) et LABO↔LINK déjà associé sur iPhone. **Statut : code & tests validés, recette tactile iPhone de V0.4.0 encore nécessaire pour clôturer les modules.** Suivi dédié : [FORGE #50](https://github.com/Leomgl/forge-app/issues/50). Réception d'un vrai Push test encore à valider dans [#47](https://github.com/Leomgl/forge-app/issues/47), automatisation métier RDV non encore réalisée : [#49](https://github.com/Leomgl/forge-app/issues/49).


## M5 — État de référence actuel pour les autres threads

**M5 — liaison par code courte livrée (15 novembre 2026).** LINK **V0.13.0** et LAB **V0.3.2** ont été déployés à 100 % sur Cloudflare. L'app source affiche un code alphanumérique de 12 caractères (**10 minutes**, un usage), l'utilisateur le saisit dans **LINK → Applications**, vérifie le nom et l'origine HTTPS, choisit explicitement la permission de notification sous Face ID, puis revient dans l'app : la connexion se finalise par un échange de preuve locale, sans second formulaire. Les anciennes interfaces « Inscrire une nouvelle application » et « Créer un contrat » restent dans **Réglages → Outils avancés** pour maintenance uniquement. LINK utilise une **table additive** `hub_pairing_requests` dans sa D1 existante, un rate limiter déjà présent et son Worker actuel, sans autre moteur ou ressource. Tests automatisés LINK [verts](https://github.com/Leomgl/link-app/actions/runs/43774926751) et LAB [verts](https://github.com/Leomgl/laboratoire-app/actions/runs/43775044930). LINK Worker `dd12eb78-eef1-4ed2-a8ff-1429ad0a3425` à 100 %, **25 bindings**, même DO `LinkNotificationScheduler`, migration `link-live-notifications-v1`. LAB Worker `0117f6b4-ab19-481b-a881-e4d9ea0f9e1d` à 100 %, 16 assets. **Recette d'association sur iPhone encore nécessaire.** Le test de programmation de rappel dans LAB reste MANUEL ; le comportement produit « création/modification/suppression d'un RDV ⇒ intentions vers LINK automatiques ⇒ Push seul par LINK » demeure la prochaine phase du ticket [FORGE #49](https://github.com/Leomgl/forge-app/issues/49).


## État courant : LINK V0.12.1 / LAB V0.3.1 / BLOCKS V0.2.3

**LINK V0.12.1** déployé à 100 % : correctif Réglages vides, 25 bindings et ordonnanceur DO préservés ; ticket [#48](https://github.com/Leomgl/forge-app/issues/48), CI [verte](https://github.com/Leomgl/link-app/actions/runs/43772864227). **Décision de la cible UX** : une app neuve affiche un code, l'utilisateur l'entre dans LINK et autorise les permissions avec Face ID. Après association, la création/modification/suppression d'un RDV avec « Me notifier » provoque automatiquement un upsert/cancel de rappels opaques, à révision monotone et outbox hors ligne ; LINK planifie et envoie seul le Push même si l'app est fermée. Ticket [#49](https://github.com/Leomgl/forge-app/issues/49). LAB V0.3.1 et son invitation LINK→LAB, ainsi que les boutons « Préparer / Programmer », restent exclusivement une **simulation/test M4**, pas le parcours produit définitif.

## Dépendances actuelles du prototype

**15 novembre 2026 — M4 liaison LINK (prototype intégré et déployé).** LABORATOIRE **V0.3.1** / BLOCKS **V0.2.3** / Worker LINK **V0.12.0 inchangé**. LINK a reçu un SDK navigateur (sans modification du Worker) au commit `9d98d59dbbd52ec6a818b4dbe2c1ce7a52cb2b1e` : échange d'invitation copiée `LHI1.laboratoire.…`, capacité temporaire et conversion de rappels en commandes `link.notification.command.v1` opaques. LAB a intégré l'enrôlement propriétaire, la vérification du grant, un stockage d'identité côté PWA (IndexedDB) et la programmation **volontaire d'une seule occurrence de test**. SDK LINK CI [verte](https://github.com/Leomgl/link-app/actions/runs/43771185719), LAB CI [verte](https://github.com/Leomgl/laboratoire-app/actions/runs/43771334855), Worker LAB `4b4448a1-9988-4d97-8d4a-8d91688c80d0` déployé à **100 %** sur la même URL. 16 assets, pas de nouvelle D1, Worker ou moteur Push. **La liaison réelle nécessite encore l'inscription et le grant propriétaire dans LINK, puis le test physique iPhone avec abonnement Push LINK.** Les révisions, annulations, files hors ligne et gestion du stock événementiel restent à construire avant app métier. Suivi : [FORGE #47](https://github.com/Leomgl/forge-app/issues/47), [manuel M4](./LINK-BRIDGE.md).

## Rôles

- **LINK** est le noyau technique indépendant de chaque PWA métier. Il centralise les enveloppes de transport chiffrées, l'inscription des apps, les permissions et les notifications Web Push iOS. Il conserve sa D1, ses secrets et son Durable Object.
- **FORGE** orchestre le développement mais ne transporte aucune donnée métier. Il est servi depuis `forge-hub`, Worker disposant de GitHub OAuth pour créer des issues et commentaires dans `Leomgl/forge-app`. Aucune dépendance de FORGE à une app métier.
- **Nouvelles apps** : pas encore définies. Chaque app garde ses données et connecte les services communs à LINK uniquement une fois autorisée.

## Bibliothèque et laboratoire

**BLOCKS** contient uniquement le rendu/comportement partagé, les thèmes, les champs, l'onglet Réglages et le configurateur de notifications ; ne transporte aucune donnée entre apps. **LABORATOIRE** importe et teste ces modules à travers des feuilles indépendantes, avec données fictives et sans stockage Cloudflare. Les apps métiers utiliseront la même version des blocs, par import, pas par copier-coller. LINK conserve l'exclusivité de la distribution des événements et Web Push. Voir [ARCHITECTURE-BLOCKS.md](ARCHITECTURE-BLOCKS.md) et [LABORATORY.md](LABORATORY.md).

## Sources officielles et assemblage de LAB

- **Release courante : V0.2.1.** BLOCKS `93a04c6429ade3885ef1c3cf3133240ecf3059e8` ; LAB `0d3fcc4fff9ae552557f13c289e309c6aeb9df47`. Durées personnalisées jours/heures/minutes en 03, stock inchangé ; aucun Push local. V0.2.0 testée sur iPhone ; V0.2.1 à vérifier.
- Bibliothèque : [Leomgl/blocks-app](https://github.com/Leomgl/blocks-app), modules `src/theme.mjs`, `src/shell.mjs`, `src/settings.mjs`, `src/notify-editor.mjs` et `src/blocks.css`, version V0.2.1, commit `93a04c6429ade3885ef1c3cf3133240ecf3059e8`.
- PWA : [Leomgl/laboratoire-app](https://github.com/Leomgl/laboratoire-app), version V0.2.1, Worker `laboratoire-app` indépendant, aucune D1/binding. `blocks.lock.json` référence précisément la version de BLOCKS.
- Le bundle `dist/worker.mjs` est généré depuis les **deux sources privées** et sert le JS/CSS partagé depuis l'origine HTTPS de LAB. Pas de duplication maintenable, pas de requêtes cross-origin et pas de service Worker BLOCKS séparé.
- Deux dépôts privés : les CI de chaque repo restent autonomes ; recompiler avec les deux dépôts clonés et authentifiés. Pas de PAT inter-repos configuré. L'utilisateur a confirmé la recette fonctionnelle de V0.2.0 sur iPhone ; V0.2.1 reste à vérifier. Le bloc ne programme rien ; l'adaptateur LINK n'est pas encore branché.

## Contrat d'intégration d'une nouvelle PWA

1. Définir son identité et sa propre origine HTTPS. L'inscription dans LINK est propriétaire et explicite.
2. Définir des flux nécessaires seulement, avec contrat nominatif, portée de permissions, version et garantie de non-écriture automatique sans consentement.
3. Partager le composant de création de notifications **Me notifier**, la logique des rappels et les réglages communs sans recopier le moteur de livraison.
4. Vérifier les coûts et quotas Cloudflare avant toute nouvelle D1, lecture récurrente, Worker ou tâche ; viser l'offre gratuite et les événements plutôt que le polling.
5. Tester séparément : lecture/écriture, fonctionnement hors ligne, reprise, double envoi, révocation, chiffrement, notifications iOS, mise à jour de PWA.
6. Mettre à jour FORGE (ticket, versions, registry et décisions).

## Invariants

Pas de liaison de données directe entre les futures apps hors LINK. Pas de notification locale concurrente : livraison centrale LINK. Pas d'app automatique créée depuis des données historiques. Aucune permission implicitement activée. Aucun changement sur les secrets, D1 ou ordonnanceur existants sans justification ni sauvegarde.

Les références techniques de la génération antérieure sont archivées hors de cette documentation active.


## PASS V0.1.0 — 05/12/2026

- [PASS](https://pass-app.q9pfwtztsc.workers.dev/) · [source privée](https://github.com/Leomgl/pass-app/commit/9c31df69c4b99dc433a23306e983742aedd7d1dc) · Worker `pass-app` version `19effee3-3a47-49e0-b815-9d01adda240e`, déploiement `684d1a88-6c1a-45c2-a941-ba1fd5d1a744` à 100 %, aucun binding. Première version : pas de version antérieure ; repli possible par désactivation du seul sous-domaine PASS et nouvelle publication du build épinglé, sans perte de localStorage.
- BLOCKS 0.33.1 / `541870a170399128b8b406af6132684b17adfc6b` : settings.mjs, theme.mjs, density.mjs, appearance.mjs, pwa-update.mjs, blocks.css, palettes.css importés au build via `blocks.lock.json`, SHA-256 vérifiés. Pas de SDK LINK, pas de relation, pas de callback externe, pas de D1/KV/R2/cron/Push.
- Build local 18 fichiers, 19 routes (dont alias /) relues à l'identique ; 19/19 tests métier et Worker ; [CI](https://github.com/Leomgl/pass-app/actions/runs/47457560342) tests/syntaxe passés, build BLOCKS privé local seulement (secret non configuré). Recette navigateur/iPhone en attente ; données et sauvegardes non chiffrées, utiliser fictif. Guide de création respecté sur le périmètre autonome. FORGE #161/#168.

## PASS V0.2.0 — 05/12/2026

- Source `b93e118894f781499f249849f8cdf8890d7db648` · Worker `pass-app`, version `bc729100-2553-4d5d-b1fd-0dbdfef0b108`, déploiement `27e4c931-6289-405c-8817-87bf09bf6c5f` à 100 %, 0 binding. Version précédente `19effee3-3a47-49e0-b815-9d01adda240e` conservée pour rollback ; IndexedDB conserve les pièces, V0.1 ne les expose pas, éviter toute édition sous repli.
- BLOCKS inchangé (0.33.1, même SHA). Dépendance npm `@zxing/library@0.21.3` verrouillée, distribuée localement avec licence et cache SW, `fake-indexeddb@6.2.4` uniquement en dev/tests. Aucun CDN, API externe, LINK ni binding serveur. 22 routes statiques/ressources SW, 23 réponses exactes alias inclus.
- [CI](https://github.com/Leomgl/pass-app/actions/runs/47459281377) verte (32 tests + syntaxe ; build BLOCKS privé local vérifié, CI conditionnelle ignorée). Chromium hors ligne vérifié, tests iPhone physiques restants. [Registre](https://github.com/Leomgl/forge-app/issues/146#issuecomment-7429008190). Données et backups non chiffrés jusqu'à V0.3.

## 05/12/2026 — MÉTÉO V0.1.0 candidat autonome (FORGE #166, #175)

- MÉTÉO → BLOCKS `df0e62d133145bd24272ba6b5fa18199304099a1` (candidat weather@0.1.0, PR #29, et 7 composants stables 0.33.1), verrou de commit, SHA-256 et objet Git de chaque source ; build local vérifié. Aucun changement de lock chez les autres consommateurs. LAB #46 isolé non monté.
- MÉTÉO → Open-Meteo API publique HTTPS (prévision et géocodage directs, CC BY 4.0, usage personnel ; cache local 20 min, maximum 6 entrées, aucune requête périodique ni cron). GPS volontaire approximatif non conservé. Préférences/favoris local-first, sauvegarde sans GPS ni cache. Worker indépendant statique, zéro binding. No LINK, D1, Push ni nouvelles permissions.
- GitHub CI [#47523062440](https://github.com/Leomgl/meteo-app/actions/runs/47523062440) verte ; étapes build privées conditionnelles ignorées faute de BLOCKS_READ_TOKEN. Build local 10/10 ; Worker bundle vérifié exact, déploiement candidat e7611fb1-54bf-4c2b-b16b-d6975958f6c4. [Preuves](https://github.com/Leomgl/forge-app/issues/175#issuecomment-7438504722). Recette iPhone (y compris offline), STUDIO et LAB à valider avant livraison finale ; P6 raccordements futurs seulement.
