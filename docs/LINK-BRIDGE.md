## 27/11/2026 — ALLURE × LINK : candidats + recette LABO 07

- **LABO V0.12.3** déployée : [feuille 07 — ALLURE × LINK](https://laboratoire-app.q9pfwtztsc.workers.dev/), commit `3e569b9e6a16d30eb2ef03165174d8809966b93c`, Worker `048929ba-33e2-4b16-936a-167369e5e978`, déploiement `cca2b222-2f36-4dda-a58b-60cb1c7e16f1` à 100 %, 36 assets vérifiés, zéro binding, sauvegarde `backup/labo-before-allure-link-2026-11-27`. Contrats/SDK/UI canoniques candidats, transport fictif local sans accès au LINK de production.
- Candidats sur `feature/allure-relations-2026-11-27` (non déployés) : LINK V0.17.0 `c77058ee8e673b74502bd3c84827156a9b25b416`, ALLURE V0.3.1 `df3d4ecc4896c0508fe0e22bb66d2054269e9fb4`, CORTEX V0.8.11 `289eea47a2c79085fcd4a7d10371486587d7ec74`, REPÈRE V0.4.10 `5e3cef42174a3100127fdd82b16cf1ed23c0fb0b` (conserve V0.4.9).
- Trois permissions séparées : `allure-cortex-outfits` / `allure-cortex-packing` / `allure-stocker-packing` ; partage des collections autorisées sous Face ID. Noms, identifiants, pièces et état de préparation strictement nécessaires ; pas de photos, URL privées, prix, notes ou marques. Les cases restent modifiables dans ALLURE uniquement. Consommateurs : références ID locales, aucune duplication des collections, aucune notification. Publication à l'activité de la source, pas de cron/polling/Push.
- Tests locaux : LINK 72/72 (dont D1 simulé SQLite et authentification HMAC), ALLURE 57/57, REPÈRE 15/15, LABO smoke et scénarios fonctionnels OK ; CORTEX 136/142, les six échecs statiques sont déjà identiques sur la base (134/140), nouveaux tests OK. Recette physique iPhone non effectuée.
- **En attente de validation LABO iPhone** ([FORGE #88](https://github.com/Leomgl/forge-app/issues/88)) : vérifier permissions indépendantes, rattachements, progression, révocation/réautorisation et hors ligne. Ensuite sauvegarde puis migration additive `0012_allure_collections.sql` dans HUB_DB existant et déploiement des quatre candidats. Aucune migration, permission ou donnée de production modifiée à ce stade.

---

## Mode collections autorisées — état 16/11/2026

L'architecture canonique des relations inter-apps est **permission source → destination → catégorie**, pas autorisation par objet. Une relation LINK explicitement autorisée déclenche une synchronisation automatique de toute la collection correspondante à l'activité de l'app source. Exemple : toutes les trousses Rituels vers Cortex, mais pas les routines/stocks. Cortex rattache ensuite les références à ses voyages. Ancien consentement objet-par-objet révoqué lors du passage aux collections ; le propriétaire réautorise sous Face ID. La méthode pour future PWA est dans [APP-CREATION-GUIDE.md](./APP-CREATION-GUIDE.md), section D bis ; contrat technique dans [LINK](https://github.com/Leomgl/link-app/blob/main/docs/APP_SYNC_CONTRACT.md). La liaison et la relation de trousses ont été validées sur iPhone en V0.13.8 / V0.3.8 / V0.5.2 ; la nouvelle règle de partage global V0.13.9 / V0.3.9 / V0.5.3 reste à tester après la réautorisation.

# M5 — Liaison LABORATOIRE ↔ LINK : code entrant et reprise

## Règle à appliquer dans toutes les futures apps — 16/11/2026

**Décision UX transverse — LINK dans Réglages, jamais dans « Me notifier ».** LABORATOIRE **V0.3.3**, CI [verte](https://github.com/Leomgl/laboratoire-app/actions/runs/43776500074), Worker Cloudflare `f1335351-7e8b-4157-a00e-3756f215870a` à **100 %**. Le bloc partagé `mountSettings` accueille maintenant la catégorie **« Connexion LINK »** (extension `decorate`) : générer/recopier le code, associer l'app dans LINK → Applications, état de la connexion, contrôle des permissions et déconnexion locale. La feuille **Notifier** conserve seulement `Me notifier` et un test d'envoi **volontaire**, avec un renvoi aux Réglages si l'app n'est pas encore liée. Code LAB `Leomgl/laboratoire-app` release `f771a16e77bc8f76d00dffa62a4735d384090165`. Identifiants IndexedDB conservés lors de la migration d'UI ; les vues nettoient leurs listeners à la navigation. **LINK V0.13.0 inchangé** (Worker `dd12eb78-eef1-4ed2-a8ff-1429ad0a3425`, 25 bindings, D1 et moteur Push intacts). Le pairing/permission reste manuel une seule fois ; après l'association, l'envoi automatique à la création/modification de RDV demeure un travail à faire dans FORGE #49. **Recette physique iPhone du nouvel emplacement en attente.**


## M5 — État de référence actuel pour les autres threads

**M5 — liaison par code courte livrée (15 novembre 2026).** LINK **V0.13.0** et LAB **V0.3.2** ont été déployés à 100 % sur Cloudflare. L'app source affiche un code alphanumérique de 12 caractères (**10 minutes**, un usage), l'utilisateur le saisit dans **LINK → Applications**, vérifie le nom et l'origine HTTPS, choisit explicitement la permission de notification sous Face ID, puis revient dans l'app : la connexion se finalise par un échange de preuve locale, sans second formulaire. Les anciennes interfaces « Inscrire une nouvelle application » et « Créer un contrat » restent dans **Réglages → Outils avancés** pour maintenance uniquement. LINK utilise une **table additive** `hub_pairing_requests` dans sa D1 existante, un rate limiter déjà présent et son Worker actuel, sans autre moteur ou ressource. Tests automatisés LINK [verts](https://github.com/Leomgl/link-app/actions/runs/43774926751) et LAB [verts](https://github.com/Leomgl/laboratoire-app/actions/runs/43775044930). LINK Worker `dd12eb78-eef1-4ed2-a8ff-1429ad0a3425` à 100 %, **25 bindings**, même DO `LinkNotificationScheduler`, migration `link-live-notifications-v1`. LAB Worker `0117f6b4-ab19-481b-a881-e4d9ea0f9e1d` à 100 %, 16 assets. **Recette d'association sur iPhone encore nécessaire.** Le test de programmation de rappel dans LAB reste MANUEL ; le comportement produit « création/modification/suppression d'un RDV ⇒ intentions vers LINK automatiques ⇒ Push seul par LINK » demeure la prochaine phase du ticket [FORGE #49](https://github.com/Leomgl/forge-app/issues/49).


## Attention : ce manuel décrit UNIQUEMENT le test manuel M4

**ÉTAT ACTUEL — 15 novembre 2026 : LINK V0.12.1**, hotfix de l'affichage Réglages après remise à zéro : [FORGE #48](https://github.com/Leomgl/forge-app/issues/48), CI [verte](https://github.com/Leomgl/link-app/actions/runs/43772864227), Worker Cloudflare `ce04a96c-0063-45ac-a64c-5c693420185c` à 100 %. Les 25 bindings, la D1 et `LinkNotificationScheduler` sont préservés, pas de modification du moteur de notifications. **Cible produit confirmée** : l'app produit un code d'association, l'utilisateur le saisit dans LINK et valide avec Face ID ; par la suite RDV/pass créés ou modifiés dans l'app déclenchent automatiquement des intentions minimales vers LINK. LINK seul ordonnance et envoie des Push iOS, même app fermée. Annulations/révisions et outbox hors ligne obligatoires. [FORGE #49](https://github.com/Leomgl/forge-app/issues/49). **LAB V0.3.1** conserve seulement sa démonstration MANUELLE (invitation LINK → LAB + bouton Programmer), non conforme à l'UX finale.

Pour la cible du futur produit, ne pas réutiliser tel quel le sens d'invitation ni les boutons de programmation de LAB V0.3.1. Le pairing doit partir de l'app vers LINK et l'envoi des intentions doit être automatique, avec révisions, annulations et outbox sécurisée.

## Architecture livrée

**15 novembre 2026 — M4 liaison LINK (prototype intégré et déployé).** LABORATOIRE **V0.3.1** / BLOCKS **V0.2.3** / Worker LINK **V0.12.0 inchangé**. LINK a reçu un SDK navigateur (sans modification du Worker) au commit `9d98d59dbbd52ec6a818b4dbe2c1ce7a52cb2b1e` : échange d'invitation copiée `LHI1.laboratoire.…`, capacité temporaire et conversion de rappels en commandes `link.notification.command.v1` opaques. LAB a intégré l'enrôlement propriétaire, la vérification du grant, un stockage d'identité côté PWA (IndexedDB) et la programmation **volontaire d'une seule occurrence de test**. SDK LINK CI [verte](https://github.com/Leomgl/link-app/actions/runs/43771185719), LAB CI [verte](https://github.com/Leomgl/laboratoire-app/actions/runs/43771334855), Worker LAB `4b4448a1-9988-4d97-8d4a-8d91688c80d0` déployé à **100 %** sur la même URL. 16 assets, pas de nouvelle D1, Worker ou moteur Push. **La liaison réelle nécessite encore l'inscription et le grant propriétaire dans LINK, puis le test physique iPhone avec abonnement Push LINK.** Les révisions, annulations, files hors ligne et gestion du stock événementiel restent à construire avant app métier. Suivi : [FORGE #47](https://github.com/Leomgl/forge-app/issues/47), [manuel M4](./LINK-BRIDGE.md).

- **LINK** est le seul moteur de notifications et d'identité. Son Worker Cloudflare et la D1 existante restent inchangés. Le nouveau SDK navigateur en source `Leomgl/link-app/src/notification-client-sdk.mjs` est importé par LAB au SHA indiqué dans `link.lock.json`.
- **BLOCKS V0.2.3** conserve l'éditeur universel `blocks.notify.v1` (RDV, pass, stock) et n'envoie aucune notification.
- **LAB V0.3.1** convertit des choix de date/rappel en intentions `link.notification.command.v1` : `schema`, `operation:"upsert"`, `items:[{id,dueAt,category,revision}]`. Une seule occurrence par requête, `id` SHA-256 opaque. Le serveur ne reçoit pas le libellé, ni le nom du rendez-vous, ni la date de l'événement parent. Les appels sont volontaires.

## Recette pas à pas sur l'iPhone

1. Installer/ouvrir la PWA **LINK**, accéder à ses **Réglages** et authentifier le propriétaire (Face ID/passkey). Dans la gestion des applications, inscrire une nouvelle app avec identifiant **`laboratoire`**, nom **`LABORATOIRE`** et origine exacte **`https://laboratoire-app.q9pfwtztsc.workers.dev`**.
2. Dans LINK, sélectionner cette app et **« Générer une invitation »**. Copier la chaîne `LHI1.laboratoire.<64 caractères>` complète avant expiration (~15 min).
3. Ouvrir la PWA **LABORATOIRE** V0.3.1, feuille **Notifier**. Dans « Connecter le moteur LINK », coller l'invitation, **« Connecter LAB à LINK »**. Une capacité d'accès Hub de durée limitée est conservée uniquement dans IndexedDB de LAB.
4. Dans **LINK**, accorder à `laboratoire` l'autorisation de notifications et vérifier qu'un appareil LINK est abonné au Web Push depuis l'écran d'accueil iPhone. Un contrat entre deux apps métiers n'est **pas nécessaire** pour cette autorisation unilatérale de notifications.
5. Revenir dans LAB et cliquer **« Vérifier l'autorisation LINK »**. Cela prouve seulement l'authentification et le grant, **pas encore la délivrabilité Push**.
6. Pour un RDV fictif, configurer un rappel **2 minutes avant**. Choisir une date d'événement à **5–10 minutes dans le futur**, puis **« Préparer un rappel test »** et **« Programmer CE rappel dans LINK »**. Vérifier le message d'acceptation, puis la réception à l'heure prévue sur la PWA **LINK**.
7. Vérifier les refus sans grant, invitation incorrecte, réseau hors ligne, apparence Graphite/Papier et bouton de mise à jour.

## Invariants et limites

- Aucune identité LAB ne peut être créée ou autorisée implicitement. N'ajouter aucune permission en écrivant directement dans D1. L'utilisateur propriétaire doit agir dans LINK.
- LINK reçoit uniquement des données minimales (id opaque, date UTC, catégorie et révision). L'éditeur n'envoie rien sur changement et LAB n'a pas de Service Worker Push autonome.
- Le credential Hub est dans IndexedDB LAB ; le SDK conserve une capacité notification courte **en mémoire seulement**, jamais dans URL/localStorage ni logs. Supprimer l'identité locale **ne révoque pas** l'autorisation serveur ni les intentions déjà programmées ; utiliser la gestion LINK pour révoquer.
- Le stock nécessite une vraie mesure de stock. BLOCKS définit le seuil ; le moteur de notification ne peut pas décider seul quand un produit passe sous seuil.
- **Pas encore prêt en production métier** : révision incrémentale, mise à jour d'un RDV, suppression d'un rappel, annulation, expiration/reprise hors ligne, journal durable, déduplication et audit. La démo n'envoie volontairement qu'une occurrence après clic utilisateur.
- Aucun nouveau Worker, D1, cron, polling, contrat automatique ni accès aux secrets LINK depuis LAB. Le schéma D1/DO et les flags de production LINK restent intacts.

## Dépendances verrouillées et vérification

- `Leomgl/blocks-app` : V0.2.3, SHA `b7a6e7924a76b9be24ee71669af199298dfc83b1`.
- `Leomgl/link-app` : SDK source SHA `9d98d59dbbd52ec6a818b4dbe2c1ce7a52cb2b1e`, **Worker live toujours V0.12.0**.
- `Leomgl/laboratoire-app` : PWA V0.3.1, compilation réelle depuis **trois dépôts frères** (LAB, BLOCKS, LINK), cache SW `laboratoire-v0.3.1`, 16 ressources.
- LINK CI https://github.com/Leomgl/link-app/actions/runs/43771185719 ; LAB CI https://github.com/Leomgl/laboratoire-app/actions/runs/43771334855.
- Cloudflare LAB `4b4448a1-9988-4d97-8d4a-8d91688c80d0` à 100 %.
- Tickets FORGE #41, #43, #44, **#47**. Conserver #47 « en cours » jusqu'au test iPhone et distinguer continuellement test d'autorisation et réception de notification.
