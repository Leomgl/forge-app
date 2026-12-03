# Qualification FORGE 2.0 — LAB, feuille 27
Le candidat de STUDIO reste inchangé. Le build LAB reprend le moteur, le lecteur, le journal, le registre et l'UI du candidat avec des points d'injection explicites : transport fictif GET, catalogue fictif, horloge de test et liens externes désactivés. Les numéros #135/#141/#145/#146 ne sont que des clés techniques (pas de contenu réel). Aucun accès à GitHub, stockage, mutation ou appel LINK. L'identité et les titres des tickets de simulation sont inventés.
```sh
node build-candidate.mjs
node build-lab.mjs
node --test *.test.mjs
```
55 tests locaux réussis (47 candidat + 8 LAB). Scénarios : nominal, registre divergent, ticket manquant, hors-ligne, limite API, conflit journal, expiration, injection/auteur non autorisé. L'interface simule chaque cas sur le moteur partagé ; la recette tactile et le contrôle de coexistence avec les modules historiques de FORGE restent nécessaires. Le build LAB ne doit jamais être utilisé comme build de FORGE production.
