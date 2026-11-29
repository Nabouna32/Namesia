# Audit de fondation Material 3 — Adaptation et fenêtres

- **Statut :** partiel
- **Version :** 1.1
- **Mis à jour le :** 2026-11-29 10:14:42 (Europe/Paris)
- **Référentiel :** Compose Material 3 1.5.0, commit `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre :** [material3-audit.json](../material3-audit.json)

## Sources épinglées

- [Source officielle complémentaire](https://developer.android.com/develop/adaptive-apps/guides/use-window-size-classes) — vérifiée le 2026-11-25.
- [Source officielle complémentaire](https://developer.android.com/reference/androidx/window/core/layout/WindowSizeClass) — vérifiée le 2026-11-25.

## Implémentation Namesia

- `components/material3/NavigationBar.tsx`
- `components/material3/NavigationRail.tsx`
- `app/globals.css`

## Contrôles existants

- `tests/design-contract.test.mjs`
- `tests/ui-components.test.mjs`

## Contrat et vérifications à mener

**Prochaine vérification :** Vérifier le correctif de recouvrement du lien de tendances à 768 × 420 px sur le nouvel artefact, puis auditer les seuils compact/medium/expanded, navigation, densité, orientation, zoom et largeurs intermédiaires.

Comparer le contrat officiel et le port Web : sémantique HTML, noms accessibles, ordre clavier, focus visible, cibles tactiles, zoom, préférences de mouvement, classes de fenêtres et comportements de navigateur. Décrire toute adaptation Web et sa justification sans attribuer à AndroidX un comportement qu'il ne spécifie pas.

## Revue visuelle — 2026-11-29

Artefact [15303714303](https://github.com/Nabouna32/Namesia/actions/runs/46246030261/artifacts/15303714303), HEAD `eb3eeb4a9b96ca052ef088973c1cb54f9b1aca3f`, téléchargé et inspecté :

- 320 px : NavigationBar basse, retour catalogue et pied de page distincts en bas de fiche.
- 600 px et 1280 px : NavigationRail visible, libellés lisibles et colonne de lecture conservée.
- 600 px sombre : surfaces, contraste et navigation cohérents.
- 768 × 420 px : NavigationBar paysage compacte, indicateur actif 48 × 40 px, destinations horizontales. Défaut détecté : le lien « Voir les tendances 2025 » de la page catalogue passe sous la barre fixe à la limite du viewport.
- Le défaut est corrigé dans le HEAD suivant en réduisant les espacements verticaux de .page-main en hauteur compacte et en ajoutant une assertion Playwright qui exige que le bas du lien reste au-dessus de la barre. Cette correction attend encore CI et une nouvelle capture.

## Matrice de preuve

| Point | Source officielle | Namesia | Écart / justification | Preuve |
|---|---|---|---|---|
| API et comportement | À relever | À relever | À auditer | |
| Sémantique et clavier | À relever | À relever | À auditer | |
| Responsive et zoom | Classes de fenêtres et guidance adaptive Android | NavigationBar/NavigationRail selon largeur ; adaptation Web 48 × 40 px en paysage compact | Le lien catalogue était masqué à 768 × 420 px ; correctif engagé, non encore validé | Artefact 15303714303 + prochain artefact requis |
| Préférences système | À relever | À relever | À auditer | |
| Navigateurs et technologies d'assistance | À relever | À relever | À auditer | |

## Preuves et conclusion

Aucune capture ni preuve d'assistance technique n'est validée par la création de cette fiche. Ajouter les captures réellement inspectées, les scénarios clavier/zoom, le viewport, le thème, le SHA Namesia, le run CI et Preview.

- **SHA audité :** eb3eeb4a9b96ca052ef0889731bd827ae4f9f3190 (artefact inspecté ; défaut paysage trouvé)
- **CI / Preview :** CI et sécurité réussies sur eb3eeb4a9b96ca052ef0889731bd827ae4f9f3190 ; Preview #46246030261 réussie, Playwright 14/14 ; correctif paysage suivant non validé
- **Captures inspectées :** artefact 15303714303 ; 320, 600, 1280 et 768 × 420 px, thèmes clair/sombre

Le statut reste `partiel`. Une source citée ou une CI verte ne suffit pas à déclarer la fondation conforme.

**Action suivante :** Vérifier seuils compact/medium/expanded, navigation, densité, orientation, zoom et largeurs intermédiaires.
