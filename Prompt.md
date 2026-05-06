# Prompt.md — Prompts IA utilisés

## Contexte

J'ai utilisé un assistant IA (Claude) comme outil de support pendant ce test. Les prompts ci-dessous sont ceux que j'ai formulés, avec mon analyse de ce qu'ils m'ont apporté ou non.

---

## Prompts utilisés

### Prompt 1 — Comprendre la structure du projet

> "Regarde ce code Express/Prisma. Explique-moi comment les routes sont organisées et ce que fait le fichier `sessions.router.ts`."

**Ce que ça m'a apporté :**
Ça m'a permis de rapidement avoir une vue d'ensemble de l'architecture avant de plonger dans le débogage. L'IA a bien résumé le rôle de chaque fichier.

**Ce que ça ne m'a pas apporté :**
La lecture du code restait nécessaire de mon côté — la description de l'IA était utile mais pas suffisante pour repérer les bugs sans regarder moi-même le code ligne par ligne.

---

### Prompt 2 — Identifier le problème de performance dans `GET /api/sessions`

> "Dans cette boucle `Promise.all`, est-ce qu'il y a un problème de performance ? Comment est-ce qu'on peut faire la même chose en une seule requête avec Prisma ?"

**Ce que ça m'a apporté :**
L'IA a confirmé que c'était bien un problème N+1 et m'a montré comment utiliser `include` avec `_count` dans Prisma pour tout récupérer en une seule requête. La syntaxe Prisma que je cherchais m'a été donnée rapidement.

**Ce que ça ne m'a pas apporté :**
L'IA ne savait pas à l'avance si c'était un bug intentionnel ou juste un oubli de refactoring — j'ai dû trancher moi-même sur la sévérité et l'expliquer dans Note.md.

---

### Prompt 3 — Vérifier le comportement HTTP attendu pour une ressource manquante

> "Si `findUnique` retourne `null`, est-ce que renvoyer `{ data: null }` avec un status 200 est correct selon les conventions REST ?"

**Ce que ça m'a apporté :**
Confirmation rapide que non, HTTP 404 est la réponse correcte pour une ressource inexistante. Ça m'a conforté dans ma correction sans perdre de temps à chercher dans la doc.

**Ce que ça ne m'a pas apporté :**
Rien de surprenant ici, c'est une règle que je connaissais déjà — l'IA a juste servi de deuxième avis.

---

### Prompt 4 — Choisir la bonne approche pour incrémenter `allocatedPlaces`

> "J'ai trouvé que `allocatedPlaces` n'est jamais mis à jour après l'inscription d'un participant. Pour corriger ça sans race condition, est-ce que `prisma.$transaction` avec `{ increment: 1 }` est la bonne approche ?"

**Ce que ça m'a apporté :**
L'IA a validé l'approche et a expliqué pourquoi `{ increment: 1 }` est préférable à un read-then-write (pas de race condition entre deux requêtes). C'est un détail que j'avais en tête mais la confirmation m'a aidé à être sûr.

**Ce que ça ne m'a pas apporté :**
L'IA a mentionné des solutions plus avancées (`SELECT FOR UPDATE`) sans que j'en aie besoin pour ce scope — j'ai dû filtrer ce qui était pertinent.

---

### Prompt 5 — Implémenter `GET /api/sessions/:id/stats` sans N+1

> "Aide-moi à écrire l'endpoint `/stats`. Je veux une seule requête Prisma qui charge les participants avec leur convention et leur école d'origine, puis je calcule tout le reste en JS. Voici les règles métier : conventionRate = participants non-annulés avec convention VALIDATED / total non-annulés, top 3 écoles par count décroissant."

**Ce que ça m'a apporté :**
L'IA a généré une implémentation propre avec `include` imbriqués et un `Map` pour agréger les écoles. Le squelette était bon et répondait exactement aux règles métier que j'avais décrites.

**Ce que ça ne m'a pas apporté :**
J'ai dû vérifier moi-même le cas limite : que se passe-t-il si `nonCancelled.length === 0` (division par zéro sur le taux) ? L'IA ne l'avait pas géré au premier jet — je l'ai ajouté.

---

## Bilan

L'IA a été utile pour **valider mes intuitions**, **trouver la bonne syntaxe Prisma** rapidement et **éviter des recherches dans la documentation**. Elle m'a servi d'accélérateur, pas de remplaçant.

Ce qui est resté entièrement de mon côté :
- Identifier les bugs en lisant le code
- Comprendre l'impact métier de chaque bug
- Décider des priorités et de la structure des corrections
- Vérifier les cas limites et relire tout le code généré avant de le conserver
