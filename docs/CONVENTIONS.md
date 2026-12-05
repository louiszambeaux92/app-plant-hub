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
- Les couleurs viennent de `src/ui/theme.ts`.
- Dépendances Expo ajoutées avec `npx expo install`.

## Tests

- Chaque règle métier a ses tests ; chaque bug corrigé reçoit un test qui le reproduit.
- `npm run check` doit passer avant de pousser.

## Git

- Une branche par sujet (`feat/…`, `fix/…`, `chore/…`), fusionnée par pull request.
- Messages au format « Conventional Commits ».

## Base de données

- Après toute modification de `src/db/schema.ts` : `npm run db:generate`, puis versionner la migration.
- Une migration déjà fusionnée ne se modifie plus.
- Les accès à la base reçoivent `db` en paramètre, pour être testables.
