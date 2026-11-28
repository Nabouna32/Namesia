# Fiche d'audit Material 3 — [Nom officiel]

- **Statut :** modèle à remplir
- **Version :** 1.1
- **Mis à jour le :** 2026-11-28 20:38:00 (Europe/Paris)
- **Chemin canonique :** `docs/design/material3/<id>.md` ; renseigner ce chemin dans `auditDocument` du registre.
- **Composant :** [nom AndroidX exact]
- **Référence AndroidX :** [version et SHA]
- **Dernier SHA Namesia audité :** [SHA]
- **Statut du registre :** [non-audité / partiel / conforme / adaptation-web-justifiée / écart-bloquant]

## 1. Sources primaires

| Fichier officiel | Rôle | Révision immuable |
|---|---|---|
| [Implémentation Kotlin] | API, anatomie et comportement | [URL épinglée] |
| [Tokens du composant] | Dimensions, formes, couleurs, typographie | [URL épinglée] |
| [Tokens transversaux] | États, mouvement, élévation | [URL épinglée] |

Ne pas citer seulement une page générale ou un dossier. Identifier les fichiers exacts qui prouvent chaque valeur.

## 2. Contrat AndroidX relevé

### API et anatomie
- Variantes :
- Slots et ordre :
- Structure visuelle :
- Interaction attendue :

### Géométrie et surfaces
- Dimensions du conteneur :
- Cible tactile :
- Insets et espacements :
- Forme, contour et clipping :
- Élévation et surface :

### Typographie et couleurs
- Rôle typographique :
- Famille, taille, graisse, interligne, tracking :
- Rôles de couleur :
- Différences clair/sombre :

### Matrice des états
| État | Apparence AndroidX | Comportement | Preuve |
|---|---|---|---|
| Repos | | | |
| Survol | | | |
| Focus clavier | | | |
| Pression | | | |
| Sélection | | | |
| Désactivé | | | |
| Erreur/chargement | | | |
| Déplacement/annulation | | | |

Marquer explicitement les états non applicables et expliquer pourquoi.

## 3. Port Web Namesia

- Fichiers React/HTML :
- Fichiers CSS/tokens :
- Élément HTML sémantique :
- API réellement exposée :
- Tests unitaires/contrat :
- Tests navigateur :
- Captures de Preview :

## 4. Comparaison et écarts

| Point vérifié | AndroidX | Namesia | Écart | Gravité | Correction ou justification |
|---|---|---|---|---|---|
| | | | | | |

Pour chaque différence Web, expliquer pourquoi la reproduction littérale est impossible ou inadaptée et quelle équivalence est retenue. Ne pas présenter une approximation comme une valeur officielle.

## 5. Preuves visuelles

| Thème | Fenêtre/largeur | État | Capture | Revue |
|---|---|---|---|---|
| Clair | | | | |
| Sombre | | | | |

Noter les captures réellement examinées. Une capture au repos ne prouve pas les états interactifs.

## 6. Conclusion

- **Statut proposé :**
- **Écarts bloquants :**
- **Adaptations Web justifiées :**
- **Tests à ajouter ou renforcer :**
- **Prochaine action :**
- **Audité le :**
- **SHA de preuve CI/Preview :**

Le statut `conforme` n'est possible que si tous les points applicables ont une source, une vérification automatisée adaptée et une preuve visuelle inspectée. Une CI verte seule ne suffit pas.
