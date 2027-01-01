# Conventions

## Structure

| Dossier           | Contenu                                       |
| ----------------- | --------------------------------------------- |
| `src/app/`        | Écrans et navigation (Expo Router) uniquement |
| `src/domain/`     | Règles métier en TypeScript pur, testées      |
| `src/db/`         | Schéma, migrations, accès aux données         |
| `src/features/`   | Composants et logique par fonctionnalité      |
| `src/ui/`         | Composants génériques et thème                |
| `assets/catalog/` | Catalogue d’espèces en JSON                   |

## Code

- TypeScript strict, pas de `any`.
- Code en anglais, textes affichés et documentation en français.
- Les couleurs, espacements, rayons et polices viennent de `src/ui/theme.ts` ; les icônes de `src/ui/Icon.tsx`, jamais d’emoji.
- Dépendances Expo ajoutées avec `npx expo install`.

## Formulaires

- Le bouton d'envoi est désactivé tant qu'un champ obligatoire manque ou qu'une saisie est invalide. Un champ obligatoire le dit dans son libellé (« Nom (obligatoire) »).
- Une saisie invalide (une durée hors limites) affiche son message dès qu'elle est tapée ; un champ encore vide ne reçoit pas de reproche.

## Tests

- Chaque règle métier a ses tests ; chaque bug corrigé reçoit un test qui le reproduit.
- `npm run check` doit passer avant de pousser.
- Vérifier que le bundle Android se construit : `npx expo export --platform android --output-dir <dossier temporaire>`.
- Une itération n’est cochée qu’après validation de Louis sur son téléphone.

## Git

- Une branche par sujet (`feat/…`, `fix/…`, `chore/…`), fusionnée par pull request.
- Messages au format « Conventional Commits ».

## Base de données

- Après toute modification de `src/db/schema.ts` : `npm run db:generate`, puis versionner la migration.
- Une migration déjà fusionnée ne se modifie plus.
- Les accès à la base reçoivent `db` en paramètre, pour être testables.

## Pièges connus

Expo SDK 58, Expo Router et Drizzle. Chaque piège est aussi signalé en commentaire dans le code concerné.

- **Onglets** : ils viennent de `expo-router/js-tabs`, qui accepte une barre personnalisée (`tabBar`, voir `src/ui/TabBar.tsx`). Le type `BottomTabBarProps` s’importe du même module.
- **Relire la base** : utiliser `useDatabaseQuery` (`src/db/use-database-query.ts`), pas `useLiveQuery` de Drizzle, qui n’observe que la table principale de la requête.
  - Lister toutes les tables lues, jointures et sous-requêtes comprises (une fiche de plante lit `plants`, `tasks` et `events`). Une table oubliée, et l’écran ne se met pas à jour.
  - Passer en troisième argument les paramètres de la lecture (`[id]`), sinon le hook garde l’ancien résultat quand ils changent.
  - La relecture est différée : juste après une écriture, l’écran montre encore l’ancien état. Pour un contrôle avant d’écrire (doublon, existence), relire la base, pas le résultat du hook.
- **`Link asChild`** : `Link` transmet `style: undefined` à son enfant. Dans un composant pressable, étaler les props avant `style`, sinon le style est écrasé (test dans `src/ui/Button.test.tsx`).
- **Routes typées** (`typedRoutes` dans `app.json`) : les types sont générés dans `.expo/types/router.d.ts`, non versionné, au lancement de `npx expo start`. Après l’ajout d’un écran, relancer le serveur pour que `npm run typecheck` accepte la nouvelle route.
- **Transactions imbriquées** : les fonctions de dépôt reçoivent `db` ou une transaction `tx`. Appelée avec `tx`, leur propre `transaction` devient un point de sauvegarde : tout est annulé ensemble si une erreur remonte (exemple : `editPlant`).
- **Jour courant** : dans un écran, utiliser `useToday` (`src/ui/use-today.ts`), pas `toDay(new Date())` au rendu, qui reste sur la veille si l’application reste ouverte après minuit. Au moment d’enregistrer une action, `toDay(new Date())` convient.
- **Double appui** : une navigation animée laisse le temps d’un second appui. Un formulaire qui écrit en base ignore les envois après le premier (`PlantForm`), et se déverrouille si l’enregistrement échoue.
- **`ScrollView` horizontale** au-dessus d’une liste : lui donner `flexShrink: 0`, sinon elle rétrécit quand la liste déborde et ses éléments sont coupés (`RoomFilterBar`).
- **Tests d’écran** : tout fichier de `src/app` devient une route. Les tests d’un écran vont donc dans `src/features/` (exemple : `RoomsScreen.test.tsx`), avec `expo-router` simulé.
- **Police** : Poppins est chargée dans `src/app/_layout.tsx`. Sur Android, `fontWeight` ne s’applique pas à une police chargée : choisir la graisse par `fontFamily` (`fonts` dans `src/ui/theme.ts`).
- **Barre d’onglets flottante** : elle recouvre le bas de l’écran. Tout écran d’onglet réserve la place avec `useTabBarSpace()` (`src/ui/TabBar.tsx`).
- **`FlatList` sur Android** : `removeClippedSubviews` y est activé par défaut et a fait perdre le premier appui après un appui long (« Mes plantes »). Le désactiver sur les listes qui ont des appuis longs.
- **`autoFocus` sur Android** : dans un formulaire qui défile, il le fait remonter en haut. Utiliser `focusOnShow` de `TextField`.
