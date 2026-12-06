---
name: revue
description: Relit le code d'une branche ou d'une PR de Canopals selon les règles du projet, React Native, Expo SDK 58 et la sécurité mobile (OWASP MASVS). À utiliser avant d'ouvrir ou de fusionner une PR, ou quand Louis demande une revue.
# Contexte neuf et modèle différent : l'agent « relecteur » (.claude/agents/relecteur.md) fixe le modèle.
context: fork
agent: relecteur
background: false
---

# Revue de code Canopals

Relire les changements, sans les modifier, et rendre un rapport en français qui tutoie Louis.
Ne corriger le code que si Louis le demande après le rapport : la correction se fait dans la session principale, pas dans la revue.

## 1. Préparer

1. Lire `CLAUDE.md`, `docs/CONVENTIONS.md` (dont « Pièges connus ») et, si l'itération en a un, son cadrage dans `docs/iterations/`.
2. Déterminer la cible : par défaut la branche courante contre `main` (`git diff main...HEAD`, `git log main..HEAD`). Si un argument est donné (branche, commit), l'utiliser.
3. Lancer `npm run check`. Si le diff touche des écrans, des routes ou des dépendances, construire aussi le bundle Android : `npx expo export --platform android --output-dir <dossier temporaire>`.
4. Lire chaque fichier modifié en entier, pas seulement le diff, et ce qui l'appelle si besoin.

## 2. Grille de lecture

Ne signaler que des problèmes réels, avec un scénario concret. Ignorer ce que Prettier, ESLint ou TypeScript vérifient déjà.

### Fonctionnel et domaine

- Le changement fait ce que demandent le cadrage et les specs (`docs/specifications.md`), sans élargir le périmètre (sinon : backlog).
- Règles d'échéance conformes à `docs/architecture.md` : la prochaine échéance part de la dernière décision ; une échéance est un `Day` local sans heure.
- Cas limites : liste vide, nom vide, pièce ou plante supprimée entre-temps, retard, rythme nul, double appui.
- La logique métier est dans `src/domain/` (pure, testée), pas dans les écrans.

### Architecture et conventions

- Rangement : écrans dans `src/app/`, règles dans `src/domain/`, base dans `src/db/`, composants dans `src/features/` et `src/ui/`.
- TypeScript strict, pas de `any` ni de cast qui masque une erreur.
- Couleurs depuis `src/ui/theme.ts` ; textes affichés en français, vouvoiement.
- Dépendances : ajoutées avec `npx expo install`, compatibles Expo Go (sinon le dire : il faudra une development build), sans compilation sur le poste, maintenues.

### React et React Native

- Règles de React : composants purs et idempotents, pas d'effet de bord pendant le rendu, props et state non mutés, hooks appelés au premier niveau. Le React Compiler est actif : une règle enfreinte peut casser l'application en silence.
- Effets : dépendances complètes, abonnements nettoyés.
- Listes : `FlatList` pour les collections, `keyExtractor` stable, pas de `ScrollView` sur 70 éléments ou plus.
- Accessibilité : `accessibilityRole` et libellé sur chaque élément pressable, cibles d'au moins 44 px, texte lisible sur le fond.
- Mobile : zones sûres (`SafeAreaView`), clavier qui ne masque pas le champ, bouton retour Android, petits écrans, textes longs.
- Pièges du SDK 58 listés dans `docs/CONVENTIONS.md` (onglets, `useDatabaseQuery`, `Link asChild`, routes typées, transactions imbriquées).

### Données

- Écritures liées regroupées dans une transaction, sans transaction imbriquée sur `db`.
- Schéma modifié : migration générée par `npm run db:generate` et versionnée ; aucune migration fusionnée modifiée.
- Identifiant UUID et `updatedAt` sur chaque enregistrement modifiable (ADR8).
- Requêtes : jamais de `sql.raw` ni de concaténation avec une valeur saisie ou importée ; utiliser les paramètres de Drizzle.
- `useDatabaseQuery` reçoit toutes les tables que la lecture utilise, sinon l'écran ne se rafraîchit pas.
- Suppressions en cascade : vérifier ce qui part avec (tâches, événements, photos sur le disque).

### Sécurité (OWASP MASVS, adapté à une application locale)

- **Stockage (MASVS-STORAGE)** : aucun secret dans le code, `app.json` ou les variables `EXPO_PUBLIC_` (elles sont lisibles en clair dans l'application) ; `.env*.local` ignorés par Git ; une donnée sensible irait dans `expo-secure-store`, jamais dans SQLite ou AsyncStorage en clair.
- **Journaux** : pas de données personnelles ni de chemins de fichiers dans `console.log` ou les outils de suivi d'erreurs.
- **Plateforme (MASVS-PLATFORM)** : les paramètres de route et les liens profonds (`canopals://`) sont des entrées non fiables. Les valider, gérer l'identifiant inconnu, ne jamais y mettre d'information sensible. Permissions (appareil photo, notifications) demandées au moment utile, avec une explication, et rien de plus que nécessaire.
- **Entrées non fiables (MASVS-CODE)** : un fichier importé (itération 6) peut être modifié ou malveillant. Valider sa structure, ses types, sa version et sa taille ; refuser tout chemin de photo qui sort du dossier de l'application (`..`, chemin absolu) ; tout ou rien, dans une transaction. Pas d'`eval` ni de code chargé dynamiquement.
- **Vie privée (MASVS-PRIVACY)** : collecter le minimum ; retirer les métadonnées de localisation (EXIF GPS) des photos ; aucune télémétrie sans accord explicite ; l'export ne quitte le téléphone que par une action de Louis.
- **Réseau (MASVS-NETWORK)** : le MVP n'a pas de réseau. Tout nouvel appel réseau est à signaler et à justifier.
- **Dépendances** : regarder `npm audit` pour les nouvelles dépendances, sans jamais lancer `npm audit fix --force` ; préférer un module Expo à une bibliothèque tierce.

### Tests

- Chaque règle métier nouvelle ou modifiée a ses tests ; chaque bug corrigé a un test qui le reproduit et qui échouait avant.
- Accès à la base testés sur SQLite (`createTestDatabase`) ; parcours critiques testés avec React Native Testing Library.
- Les tests vérifient un comportement, pas un détail d'implémentation.

### Lisibilité

- Le code est-il plus simple qu'il pourrait l'être ? Noms clairs, fonctions courtes, pas de code mort ni de duplication évitable.
- Les commentaires expliquent pourquoi, pas quoi.
- La documentation suit le code (`CLAUDE.md`, `docs/`, backlog).

## 3. Rapport

Commencer par une phrase de verdict : prêt à fusionner, ou non et pourquoi.

Puis les constats, du plus grave au moins grave, chacun avec un lien `fichier:ligne`, le problème, un scénario concret et la correction proposée :

- **Bloquant** : bug, perte de données, faille de sécurité, `npm run check` en échec.
- **À corriger** : convention non respectée, test manquant, cas limite non géré.
- **Suggestion** : simplification ou amélioration facultative.

Finir par ce qui n'a pas pu être vérifié (par exemple : rendu sur téléphone) et, en une ligne, ce qui est bien fait.
Pas de constat inventé pour remplir une catégorie : une revue sans problème est une bonne nouvelle.

## Références

- Règles de React : https://react.dev/reference/rules
- Sécurité React Native : https://reactnative.dev/docs/security
- OWASP MASVS (exigences de sécurité mobile) : https://mas.owasp.org/MASVS/
- OWASP Mobile Top 10 (2024) : https://owasp.org/www-project-mobile-top-10/
- Variables d'environnement Expo : https://docs.expo.dev/guides/environment-variables/
- Ce qu'on regarde dans une revue (Google) : https://google.github.io/eng-practices/review/reviewer/looking-for.html
