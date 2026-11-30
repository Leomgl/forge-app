# HOME V0.3.7 — CENTER

Sources exactes des deux Workers existants : `home/worker.mjs`, `households/worker.mjs` et `households/center-access.mjs`. Déployer le module service avec son binding D1 et DO existants (héritage strict). Migration additive `households/0001_center_access.sql` appliquée avant publication. Aucun secret ou donnée réelle dans ces fichiers. Test : `node --test home/worker.test.mjs households/center-access.test.mjs` (Node 24). CENTER est maintenu dans le dépôt center-app.

- home-concept: version Worker `7632209d-7357-4019-9099-2c16bdd8c497`, déploiement `00df7523-8863-4f7c-822e-d03d3323bca5` (100 %), version précédente `e512e507-8de9-473f-8111-7b5a776ff2aa`.
- link-households: version Worker `2e725a19-cd23-450f-84ab-8723bb306a7b`, déploiement `6a8a6b7f-4e84-438f-b59b-2b19baf6a300` (100 %), version précédente `6de7d2de-eec7-43e0-a380-c25487d382a0`.
- center-app: version Worker `29a0ad5e-b62d-4162-b2f2-bf5911fd05b3`, déploiement `ee29dcbb-323a-4387-a7e7-c9e2c4c12466` (100 %), version précédente `08f1069e-bdd3-4050-b9ba-9760ae3746ec`.
