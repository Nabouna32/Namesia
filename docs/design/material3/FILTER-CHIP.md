# Audit Material 3 — FilterChip

- **Statut :** partiel
- **Version :** 1.5
- **Mis à jour le :** 2026-11-29 00:21:43 (Europe/Paris)
- **Type :** composant
- **Identifiant du registre :** `filter-chip`
- **Référentiel AndroidX :** AndroidX Compose Material 3 1.5.0
- **Révision immuable :** `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre :** [material3-audit.json](../material3-audit.json)

## 1. Sources de référence

### AndroidX

- [`Chip.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Chip.kt) — source épinglée à la révision AndroidX du registre.
- [`FilterChipTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/FilterChipTokens.kt) — source épinglée à la révision AndroidX du registre.
- [`StateTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/StateTokens.kt) — source épinglée à la révision AndroidX du registre.



Les liens AndroidX pointent vers le commit exact du registre. Toute mise à jour de version doit faire l'objet d'une comparaison de sources et d'une mise à jour atomique du registre, des contrôles et de cette fiche.

## 2. Implémentation Namesia

- `components/material3/FilterChip.tsx`
- `components/material3/FilterChip.module.css`

## 3. Contrôles existants

- `tests/ui-components.test.mjs`
- `tests/design-source-pins.test.mjs`
- `tests/e2e/material3-interactions.spec.mjs`

Les contrôles listés sont des points de départ, pas une preuve de conformité complète.

## 4. Périmètre de l'audit

**Prochaine vérification requise :** Auditer sélection, coche, tailles, contour, cible 48 dp, state layer, focus, clavier et ripple.

À renseigner pendant l'audit :
- API publique et anatomie exacte du composant ;
- variantes et paramètres réellement exposés ;
- géométrie, dimensions, espacements, formes, contours et élévation ;
- rôles de couleur et typographie, thèmes clair et sombre ;
- états repos, survol, focus clavier, pression/ripple, sélection, désactivé et chargement lorsqu'ils s'appliquent ;
- sémantique HTML, navigation clavier, nom accessible et cible tactile ;
- responsive à 320, 390, 600, 840 et 1280 px ;
- réduction des animations et comportements propres aux navigateurs.

Marquer explicitement les points non applicables et expliquer pourquoi. Ne pas déduire une valeur depuis une capture lorsqu'une source de token existe.

## 5. Comparaison et écarts

| Point vérifié | Contrat AndroidX | Port Namesia | Écart / justification | Preuve |
|---|---|---|---|---|
| Anatomie et API | À relever | À relever | À auditer | |
| Variantes | À relever | À relever | À auditer | |
| Géométrie et forme | À relever | À relever | À auditer | |
| Typographie et couleurs | À relever | À relever | À auditer | |
| États et ripple | À relever | À relever | À auditer | |
| Sémantique et accessibilité | À relever | À relever | À auditer | |
| Responsive et thèmes | À relever | À relever | À auditer | |

## 6. Preuves visuelles et validation

Aucune preuve visuelle n'est enregistrée dans cette fiche à sa création. Ajouter les chemins d'artefacts/captures, viewport, thème, état observé, SHA Namesia et résultat CI/Preview après inspection réelle.

- **SHA Namesia audité :** non renseigné
- **Run CI :** non renseigné
- **Run Preview :** non renseigné
- **Captures inspectées :** aucune pour cette fiche

## 7. Conclusion et suivi

Le statut reste `non-audité` tant que tous les critères applicables ne sont pas prouvés. Ne jamais passer à `conforme` sur la seule base d'une source référencée ou d'une CI verte.

**Action suivante :** Auditer sélection, coche, tailles, contour, cible 48 dp, state layer, focus, clavier et ripple.


## Constat transversal — focus Material 3

Le composant expose déjà sa couche de focus dans `FilterChip.module.css` via `::before`. La règle globale ajoutait un contour de navigateur de 3 px ; `.chip:focus-visible` neutralise désormais ce contour sans retirer la couche M3. Un test Playwright vérifie l'absence d'outline sur un FilterChip réel. Les autres états, couleurs et dimensions restent à auditer.

Le statut reste `partiel` : cette correction ne vaut pas audit complet du composant.


## Preuve du ripple — 2026-11-29 00:04:01 (Europe/Paris)

Le protocole Playwright capture maintenant l'expansion et le relâchement à un instant CSS déterministe (30 ms), vérifie le diamètre réel du cercle et l'opacité au moment de la capture, puis prend le relâchement précoce avant la fin de l'expansion. Les captures [15285506258](https://github.com/Nabouna32/Namesia/actions/runs/46199395884/artifacts/15285506258) ont été inspectées en pleine résolution et agrandies : le front circulaire est perceptible mais discret à la taille native de cette puce compacte.

Validation du HEAD `06129da202452e777dd145ba773f3b92f7d8b0b5` : CI [#46199395930](https://github.com/Nabouna32/Namesia/actions/runs/46199395930), sécurité [#46199395934](https://github.com/Nabouna32/Namesia/actions/runs/46199395934), Preview [#46199395884](https://github.com/Nabouna32/Namesia/actions/runs/46199395884) réussies ; Playwright 11/11 sans retry. La fiche reste `partiel` : variantes, coche, géométrie complète, états désactivé/survol/focus, thèmes, responsive et accessibilité restent à auditer.


## Validation du hit-test — 2026-11-29 00:09:46 (Europe/Paris)

Le hit-test manuel `document.elementFromPoint` s'est révélé instable sur la carte qui suit l'interaction FilterChip dans le scénario partagé. Il est remplacé par `locator.click({ trial: true })` au même point que la pression réelle : Playwright vérifie l'actionabilité sans déclencher le clic. Le contrôle de réception du pointeur est conservé.

Sur le HEAD `c4cfbfa2a46dfcf5c0adccf1f9f325774b692451`, CI [#46200056558](https://github.com/Nabouna32/Namesia/actions/runs/46200056558), sécurité [#46200056573](https://github.com/Nabouna32/Namesia/actions/runs/46200056573) et Preview [#46200056612](https://github.com/Nabouna32/Namesia/actions/runs/46200056612) réussies ; Playwright 11/11 sans retry. Le statut reste `partiel`.


## Annulation, drag et reduced motion — 2026-11-29 00:16:07 (Europe/Paris)

Le scénario d'interaction couvre désormais `pointercancel`, la sortie de cible pendant la pression (`pointerleave`) et `prefers-reduced-motion: reduce`. Les trois cas vérifient la libération de l'onde et la suppression de sa couche.

HEAD de code `278fc249d0fc2ea7836f8c013ae548f00d559568` : CI [#46200574678](https://github.com/Nabouna32/Namesia/actions/runs/46200574678), sécurité [#46200574743](https://github.com/Nabouna32/Namesia/actions/runs/46200574743) et Preview [#46200574672](https://github.com/Nabouna32/Namesia/actions/runs/46200574672) réussies ; Playwright 12/12 sans retry. Le statut reste `partiel`.


## Coordonnées de pression — 2026-11-29 00:21:43 (Europe/Paris)

Après le contrôle d'actionabilité Playwright `locator.click({ trial: true })`, la géométrie de la cible est relue avant l'envoi du pointeur. Cela évite d'utiliser un point devenu obsolète si Playwright a recentré la cible.

Validation du HEAD `9c37c2ece00a609ca0669d15664f3b9b9565e5c6` : CI [#46201006814](https://github.com/Nabouna32/Namesia/actions/runs/46201006814), sécurité [#46201006810](https://github.com/Nabouna32/Namesia/actions/runs/46201006810) et Preview [#46201006840](https://github.com/Nabouna32/Namesia/actions/runs/46201006840) réussies ; Playwright 12/12 sans retry.
