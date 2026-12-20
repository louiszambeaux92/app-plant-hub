# Itération 8 : notifications

Cadrage proposé, à valider par Louis avant le code.

## Objectif

Être prévenu, sans ouvrir l'application, qu'il y a des plantes à aller voir : **une notification par jour au plus** (US4), à l'heure choisie, sur le téléphone, sans serveur.

## Ce que dit la doc d'Expo (SDK 58)

- Les notifications **locales** fonctionnent dans Expo Go sur Android. Seules les notifications push distantes en ont été retirées. Aucun build n'est nécessaire pour développer.
- Le contenu d'une notification planifiée est **figé** à sa planification. Un texte « 3 plantes vous attendent » ne se met donc pas à jour tout seul : voir la règle 3.
- Android 13 et plus demande une permission, et l'invite n'apparaît qu'une fois un canal de notification créé.
- Le redémarrage du téléphone est géré par la bibliothèque (les notifications planifiées reviennent).
- L'icône et la couleur de la notification se règlent dans le plugin `expo-notifications` d'`app.json`, mais ne s'appliquent qu'**avec un build** : dans Expo Go, l'icône reste celle d'Expo.
- Paquet : `expo-notifications` ~58.1.12, installé avec `npx expo install`, binaire précompilé.

## Périmètre

| #   | Fonction               | Détail                                                                                                                                  |
| --- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Rappel quotidien (US4) | Une notification par jour où au moins une plante est à voir : « Coucou ! 3 plantes vous attendent ». Un appui ouvre l'écran Aujourd'hui |
| 2   | Réglages               | Section « Rappels » : interrupteur, et heure du rappel parmi 8 h, 9 h, 12 h, 18 h, 20 h (9 h par défaut)                                |
| 3   | Permission             | Demandée quand on active l'interrupteur, pas au premier lancement. Refusée : message clair et bouton vers les réglages Android          |
| 4   | Planification à jour   | Les notifications sont recalculées à l'ouverture de l'application, et après chaque action qui change les échéances                      |

**Reporté :** heure libre (sélecteur d'heure natif), plusieurs rappels par jour, rappels par plante, rappels d'engrais et de nuisibles (itération 9, qui réutilisera le même mécanisme), notification qui dit quelles plantes précisément.

## Règles

1. **Une notification par jour au plus**, à l'heure choisie, et seulement si au moins une plante est à voir ce jour-là. Rien un jour sans plante à voir.
2. **Plante à voir un jour D :** son échéance est au plus tard D (règle déjà codée, `isDue`). Une plante pas notée reste à voir les jours suivants, donc elle compte dans les notifications suivantes.
3. **Horizon de 14 jours.** Comme le texte est figé, l'application planifie d'un coup les notifications des 14 prochains jours, avec le nombre de plantes de chacun, calculé sur les échéances actuelles. À chaque ouverture et après chaque action, tout est annulé puis replanifié. Si l'application reste fermée plus de 14 jours, les rappels s'arrêtent. Un dernier rappel au texte générique (« Vos plantes pensent à vous ») est planifié au 15e jour pour ne pas se taire sans prévenir.
4. **Aujourd'hui :** si l'heure du rappel est déjà passée, la notification d'aujourd'hui n'est pas envoyée.
5. **Ton :** le même que l'écran Aujourd'hui, sans culpabiliser : jamais de « en retard » ni de compteur de jours. « Une plante vous attend » / « 3 plantes vous attendent ».
6. **Réglages propres au téléphone :** interrupteur et heure ne sont ni exportés ni importés (même principe que la date du dernier export, un fichier local). Après un import ou une réinitialisation, les notifications sont replanifiées d'après la nouvelle collection.
7. **Désactiver** annule toutes les notifications planifiées. Réactiver les replanifie.
8. **Alarmes exactes :** non demandées. L'heure peut glisser de quelques minutes, ce qui suffit pour un rappel d'arrosage.
9. **Canal Android** « Rappels des plantes », importance par défaut (son et bandeau, sans interruption).

## Découpage technique

| Couche      | Contenu                                                                                                                                                   |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `domain/`   | `reminders.ts` : fonction pure `planReminders(plantes, aujourd'hui, heure, maintenant)` qui renvoie la liste (jour, texte) ; messages ; avec leurs tests  |
| `features/` | `reminders/` : réglages locaux (fichier), planification avec `expo-notifications`, déclenchement à l'ouverture et après les actions ; section « Rappels » |
| `app/`      | Section dans Réglages ; gestionnaire d'appui sur la notification vers l'accueil                                                                           |

Aucune modification du schéma ni du fichier d'export. L'appel à `expo-notifications` est isolé dans un seul fichier, simulé dans les tests.

## Critères de fin

- `npm run check` passe, avec les tests de `planReminders` (jours sans plante, plantes en retard comptées chaque jour, heure déjà passée, horizon, texte au singulier et au pluriel).
- Sur le téléphone, avec Expo Go :
  - activer l'interrupteur : l'invite de permission s'affiche, puis un rappel arrive à l'heure choisie (essai avec une plante à voir) ;
  - noter toutes les plantes : plus de notification le lendemain ;
  - changer l'heure ; désactiver ; refuser la permission et voir le message ;
  - redémarrer le téléphone : les rappels reviennent.
- `CLAUDE.md` est mis à jour.

## Décisions à valider

1. **Heures proposées** (8 h, 9 h, 12 h, 18 h, 20 h) plutôt qu'un sélecteur libre. Alternative : sélecteur natif, une dépendance de plus.
2. **Planifier 14 jours à l'avance** avec le nombre exact de plantes. Alternative : une notification quotidienne identique (« Des plantes vous attendent peut-être »), plus simple mais moins utile, et qui sonne aussi les jours sans rien à faire.
3. **Build EAS :** l'itération 6 prévoyait de tester la restauration Android de la sauvegarde avec le build de l'itération 8. Un build installable (compte Expo gratuit) donnerait aussi la vraie icône de notification et testerait la fiabilité hors Expo Go. Proposition : le faire **en fin d'itération**, comme étape à part, sans bloquer le code. Alternative : le repousser à l'itération 9.
4. **Textes** de la notification : à toi de les reformuler selon le ton voulu (voir « Ton des textes » au backlog).

## Estimation

Environ 8 à 12 h, plus le build EAS s'il est fait ici (2 à 4 h la première fois), soit 2 à 3 semaines à raison de 7 h par semaine.
