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
- Les textes affichés vouvoient l'utilisateur, comme les maquettes.
- Les couleurs viennent de `src/ui/theme.ts`.
- Dépendances Expo ajoutées avec `npx expo install`.

## Tests

- Chaque règle métier a ses tests ; chaque bug corrigé reçoit un test qui le reproduit.
- `npm run check` doit passer avant de pousser.
- Vérifier que le bundle Android se construit : `npx expo export --platform android --output-dir <dossier temporaire>`.
- Une itération n'est cochée qu'après validation de Louis sur son téléphone.

## Git

- Une branche par sujet (`feat/…`, `fix/…`, `chore/…`), fusionnée par pull request.
- Messages au format « Conventional Commits ».

## Base de données

- Après toute modification de `src/db/schema.ts` : `npm run db:generate`, puis versionner la migration.
- Une migration déjà fusionnée ne se modifie plus.
- Les accès à la base reçoivent `db` en paramètre, pour être testables.

## Pièges connus (Expo SDK 58)

- Onglets : importer `Tabs` depuis `expo-router/js-tabs` (l'import depuis `expo-router` est obsolète). La barre est dessinée par `src/ui/TabBar.tsx`, les options standard ne permettaient pas les pastilles.
- Lecture réactive : utiliser `useDatabaseQuery` (`src/db/use-database-query.ts`) avec la liste des tables lues. `useLiveQuery` de Drizzle n'observe que la table principale.
- `Link asChild` transmet `style: undefined` à son enfant : dans un composant pressable, passer les props avant le `style`.
- Routes typées : une fiche s'écrit `plants/[id].tsx` (à côté de `plants/[id]/edit.tsx`), pas `plants/[id]/index.tsx`.
- Une transaction ne doit pas appeler une fonction qui ouvre sa propre transaction sur `db` : regrouper dans le repository en passant `tx` (voir `editPlant`).
