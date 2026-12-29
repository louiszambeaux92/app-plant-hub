@AGENTS.md

# Canopals

Application mobile (Expo, Android d'abord, iOS ensuite) pour les collectionneurs de plantes d'intérieur.
« Canopals » est un nom provisoire : disponibilité et marque non vérifiées complètement.

## Travailler avec Louis

- Répondre en français, en le tutoyant.
- Louis est développeur mais découvre React Native. Il travaille seul, 7 h par semaine au plus.
- Processus : une phase ou une itération à la fois, documents légers validés avant de continuer.
- Une branche par sujet, relue et fusionnée par Louis via une PR. Avant de la proposer : skill `/revue`, exécuté par l’agent `relecteur` dans un contexte neuf, sur un autre modèle (`.claude/skills/revue/`, `.claude/agents/relecteur.md`).
- Poste Windows (PowerShell), Node 24, test sur son téléphone Android avec Expo Go.
- Toute nouvelle idée va au backlog (`docs/backlog.md`), pas dans le MVP.
- Éviter les dépendances à compiler sur le poste (pas de Visual Studio) : préférer les binaires précompilés.

## À lire

- `docs/CONVENTIONS.md` : règles de code.
- `docs/cadrage.md`, `docs/specifications.md`, `docs/architecture.md`.
- `docs/design/README.md` : direction visuelle, maquettes, avatars.
- `docs/iterations/09-engrais-et-nuisibles.md` : la dernière itération terminée. `docs/catalogue/README.md` : la méthode du catalogue (liste de Louis dans `docs/catalogue/entrees.md`).

## Avancement

- [x] 1. Socle
- [x] 2. Règles d'échéance et base de données (validé sur téléphone)
- [x] 3. Pièces, ajout et liste des plantes (validé sur téléphone)
- [x] 4. Tableau de bord et vérification (validé sur téléphone)
- [x] 5. Ajout en série (photos et ajout de plusieurs plantes, validés sur téléphone)
- [x] 6. Export, import et sauvegarde Android (export et import validés sur téléphone ; restauration Android à tester, voir Points ouverts)
- [x] 7. Espèces et catalogue (validé sur téléphone)
- [x] 8. Notifications (rappel quotidien et tournée pièce par pièce, validés sur téléphone avec le build EAS)
- [x] 9. Engrais, sélection multiple et nuisibles (validés sur téléphone)
- [ ] 10. Design et visuel, avec le ton des textes (voir `docs/iterations/10-design-et-visuel.md`)
- [ ] 11. Retours d’usage : Louis parcourt l’application en conditions réelles, note tous les points à améliorer, puis on traite ceux qui sont retenus
- [ ] 12. Onboarding (voir `docs/backlog.md`)

Mettre cette liste à jour à la fin de chaque itération.

## Points ouverts

- `npm audit` signale des vulnérabilités modérées à examiner. Ne pas lancer `npm audit fix --force`.
- `better-sqlite3` reste en version 12 : la 13 tentait de se compiler sous Windows.
- Icône et écran de démarrage encore ceux du modèle Expo ; icône à choisir, avatars à retravailler.
- Catalogue d’espèces (`assets/catalog/`) : 901 entrées relues une à une par Louis (toutes `vérifiée`), à compléter plus tard ; les noms français et alias viennent de la mémoire de Claude, sans source.
- À faire par Louis : tester la restauration de la sauvegarde Android avec le build EAS (importer des plantes, désinstaller, réinstaller, vérifier que la collection revient).
- Budget mensuel non fixé.
