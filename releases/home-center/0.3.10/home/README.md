# HOME V0.3.10 — Sauvegarde & migration · FORGE #121

Version précédente V0.3.9 conservée dans `../../0.3.9/home/worker.mjs` (SHA256 d4b43ab00f0b868b1696476e09dcfbeada412b7e69570169baa8f506aa9df6bd). CLOUDFlare rollback : 0c6cf0e8-3c97-423a-ac8c-c74e86374a5d.

Adopte le moteur canonique BLOCKS migration 0.1.0 et migration-ui 0.1.1, commit et intégrité dans `blocks.lock.json`. Les autres routes BLOCKS historiques sont strictement identiques. Build : `BLOCKS_DIR=/chemin/vers/blocks-app node build.mjs`, puis `node --test migration.test.mjs`. Le build produit le Worker et les fixtures de modules nécessaires aux tests ; aucun module BLOCKS n'est forké. Worker = 25 routes, 10 changements/additions uniquement. Les icônes Glass, le proxy HOUSEHOLD_LINK, le contrôleur CENTER, les routes API et la configuration serveur sont inchangés.

## Contrat local

Trois étapes : sauvegarder (AES-256-GCM/phrase de passe), vérifier le fichier, restaurer uniquement sur une nouvelle installation vierge. Quatre préférences personnelles, données locales si réellement persistées, indicateur booléen de foyer à récupérer. Pas de duplication des tâches ou projets partagés, ni d'authentification, cookie, secret, code personnel, invitation, identifiant du foyer, copie des données du serveur ou jeton CENTER. L'ancien export JSON reste disponible séparément. Écriture unique de `home-migration-restored-v1` avec relecture exacte ; les clés historiques restent prioritaires lors des futures modifications. La démonstration de première ouverture n'est plus enregistrée d'office. Vérification de l'absence de session (statut 401 en ligne, puis nouvelle vérification au moment de restaurer), pas de requête de mutation ajoutée ; refus des brouillons en attente, des états inconnus ou incompatibles et de toute restauration sur cible occupée.

## Recette iPhone obligatoire

1. Sur l'ancien HOME : termine les synchronisations, conserve le code de récupération personnel (si un nouveau code est généré, l'ancien n'est plus valide), crée et vérifie l'archive dans Réglages > Sauvegarde & migration. Garde l'installation originale.
2. Sur une installation distincte réellement vide, restaure le fichier vérifié avant de te connecter. Applique la sauvegarde. Vérifie les réglages et éventuelles données locales.
3. Récupère TON profil via le code personnel existant, sans recréer de foyer. Le service existant renouvelle le code et clôt les anciennes sessions du même membre ; sauvegarde le nouveau code. Ne pas utiliser le code de l'autre membre. L'autre membre et les données du foyer restent inchangés. CENTER pourra nécessiter une nouvelle association séparée, lors de la phase LINK.
4. Vérifie tâches/projets/courses/stock/budget, profils et synchronisation avec l'autre membre avant retrait volontaire de l'ancienne icône.

Tests avec stockage simulé et véritable moteur de chiffrement ; la recette physique iOS reste en attente. Aucun nouveau service/polling/stockage cloud payant.
