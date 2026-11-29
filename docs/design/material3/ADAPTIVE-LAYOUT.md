# Audit de fondation Material 3 — Adaptation et fenêtres

- **Statut :** partiel
- **Version :** 1.4
- **Mis à jour le :** 2026-11-29 18:32:00 (Europe/Paris)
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

**Prochaine vérification :** Compléter la matrice compact/medium/expanded, zoom, densité, orientation, focus et reduced motion ; vérifier le comportement au défilement et les seuils intermédiaires. Le recouvrement du lien de tendances à 768 × 420 px est corrigé et vérifié.

Comparer le contrat officiel et le port Web : sémantique HTML, noms accessibles, ordre clavier, focus visible, cibles tactiles, zoom, préférences de mouvement, classes de fenêtres et comportements de navigateur. Décrire toute adaptation Web et sa justification sans attribuer à AndroidX un comportement qu'il ne spécifie pas.

## Revue visuelle — 2026-11-29

Artefact [15303714303](https://github.com/Nabouna32/Namesia/actions/runs/46246030261/artifacts/15303714303), HEAD `eb3eeb4a9b96ca052ef088973c1cb54f9b1aca3f`, téléchargé et inspecté :

- 320 px : NavigationBar basse, retour catalogue et pied de page distincts en bas de fiche.
- 600 px et 1280 px : NavigationRail visible, libellés lisibles et colonne de lecture conservée.
- 600 px sombre : surfaces, contraste et navigation cohérents.
- 768 × 420 px : NavigationBar paysage compacte, indicateur actif 48 × 40 px, destinations horizontales. Défaut détecté : le lien « Voir les tendances 2025 » de la page catalogue passe sous la barre fixe à la limite du viewport.
- Le correctif réduit les espacements verticaux de .page-main en hauteur compacte et ajoute une assertion Playwright qui exige que le bas du lien reste au-dessus de la barre. Il est validé sur le nouvel artefact 15303988113 : le lien reste entièrement visible avec une marge avant la NavigationBar.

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

- **SHA audité :** eb9bc9fc37a8447b617101faf54ce9ea07471652
- **CI / Preview :** vérifications 258/258, audit, typage et build réussis ; sécurité réussie ; Preview #46246540713 réussie, Playwright 14/14 sans retry ; déploiement production ignoré
- **Captures inspectées :** artefacts 15303714303 et 15303988113 ; 320, 600, 1280 et 768 × 420 px, thèmes clair/sombre

Le statut reste `partiel`. Une source citée ou une CI verte ne suffit pas à déclarer la fondation conforme.

**Action suivante :** Vérifier seuils compact/medium/expanded, navigation, densité, orientation, zoom et largeurs intermédiaires.


## Validation du correctif paysage compact — 2026-11-29 10:19:31

Le nouvel artefact [15303988113](https://github.com/Nabouna32/Namesia/actions/runs/46246540713/artifacts/15303988113), produit sur le SHA eb9bc9fc37a8447b617101faf54ce9ea07471652, confirme :

- À 768 × 420 px, le lien « Voir les tendances 2025 » se termine au-dessus de la NavigationBar ; il n'est plus recouvert.
- La barre conserve ses destinations horizontales et l'indicateur sélectionné de 48 × 40 px.
- L'assertion Playwright de non-chevauchement passe.
- Les assertions de couche de focus et de reduced motion passent également.

Le correctif ponctuel est validé. La fondation adaptive-layout reste partielle : les captures ne couvrent pas encore toute la matrice de largeur, hauteur, zoom, densité et orientation.


## Revue visuelle étroite — artefact 15320055472

L'artefact Playwright du HEAD `7618b6f4904c9477987c2f9f04df73404f64b270` a été téléchargé et inspecté. À 320 × 740 px, la fiche Alice présente un débordement horizontal interne du bouton de connexion aux favoris : son libellé est coupé par la carte. Le document ne déborde pas horizontalement, ce qui explique pourquoi le contrôle global existant ne le détectait pas.

La correction ajoute le retour à la ligne dans le contenu du bouton partagé lorsque la largeur disponible l'impose et plafonne sa largeur ; le conteneur Favoris accepte désormais de rétrécir. Le scénario Playwright contrôle explicitement les limites géométriques du bouton, de son contenu et du libellé sur les largeurs de fiche, avec retour à la ligne attendu à 320 px.

Les captures 390 px et les parcours catalogue/comparateur 320 px ne montrent pas de défaut comparable dans les éléments examinés. Le résultat de la correction reste à confirmer sur le nouvel artefact du HEAD courant.

## Revue visuelle responsive — 29 novembre 2026

- Artefact [15319836982](https://github.com/Nabouna32/Namesia/actions/runs/46285351183/artifacts/15319836982), HEAD `b760797ed7934e81aba3159ce58555eb680c7689`, téléchargé et inspecté (191 fichiers).
- À 320 × 740 px, le bouton de connexion de la fiche Alice revient à la ligne sans déborder de sa surface ni être coupé par la carte. La capture bas de page conserve le retour catalogue et le pied de page dans un ordre lisible.
- À 768 × 420 px, la NavigationBar compacte paysage reste visible avec quatre destinations et libellés horizontaux. Cette capture valide le rendu de ce viewport, pas l'équivalence de son anatomie avec une NavigationBar Android en orientation paysage.
- La CI Preview [#46285351183](https://github.com/Nabouna32/Namesia/actions/runs/46285351183) a réussi ; Playwright **15/15 sans retry**. Cela ne remplace pas l'audit du zoom, de la densité, des seuils intermédiaires, des préférences de mouvement et des technologies d'assistance.
- Le statut adaptatif reste `partiel`.

