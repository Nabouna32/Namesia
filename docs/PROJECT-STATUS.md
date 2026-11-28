# État du projet — Namesia

- **Statut :** PRÉ-LANCEMENT / DÉVELOPPEMENT
- **Version :** 3.32
- **Mis à jour le :** 2026-11-28 22:07:53 (Europe/Paris)

Ce document résume l'état opérationnel et les arbitrages actifs. Les détails d'architecture, de sécurité et de données restent dans les ADR et documents spécialisés.

## Produit

- Le catalogue, la recherche et toutes les fiches publiques restent gratuits et accessibles sans compte.
- Le compte est facultatif pour explorer Namesia.
- Les favoris et l'historique sont des fonctions personnelles liées au compte, pas des données persistantes locales.
- Les fiches sont générées en amont puis importées dans les colonnes dédiées avant publication.
- Namesia ne revendique pas de vérification documentaire des textes générés par IA.

## Comptes et sécurité

- Un seul système Supabase Auth par e-mail et mot de passe sert les visiteurs et les administrateurs.
- Les formulaires exigent au moins 8 caractères, une majuscule et un chiffre ; aucun symbole n'est obligatoire.
- La règle de composition exacte est contrôlée dans les formulaires Namesia et peut être contournée par un appel direct à l'API Supabase Auth. Le minimum de longueur doit être configuré côté serveur avant l'ouverture publique.
- La protection HIBP n'est pas activée et aucun passage à Supabase Pro n'est prévu.
- Le droit administrateur est attribué séparément via `private.admin_users`.
- Les sessions utilisent PKCE et les cookies SSR `@supabase/ssr`.

## Données personnelles

- **Favoris :** table `public.user_favorites` créée dans Supabase, versionnée par les migrations `20261127133138`, `20261127133505` et `20261127134241`. RLS isole les lignes par `auth.uid()`, l'insertion exige un prénom publié et est limitée aux colonnes `user_id` et `name_id`, et les suppressions de compte/prénom déclenchent les cascades.
- L'ancien stockage local des favoris et de l'historique est purgé au prochain chargement, sans migration ; les anciennes sélections ne sont pas récupérées. L'import/export JSON reste disponible pour les sauvegardes explicites du compte.
- **Historique :** suspendu. L'ancien moteur `sessionStorage`, ses composants d'interface et ses utilitaires sont supprimés ; aucune visite n'est enregistrée et aucune ancienne donnée n'est migrée. L'activation explicite, la rétention proposée de 30 jours et la limite de huit entrées attendent l'arbitrage humain [#405](https://github.com/Nabouna32/Namesia/issues/405).
- La suppression autonome du compte et la gestion complète des données personnelles restent à développer dans [#404](https://github.com/Nabouna32/Namesia/issues/404).

## Mise en service

- Le SMTP Supabase par défaut est conservé pour les essais internes : deux e-mails par heure et destinataires limités aux membres de l'équipe du projet.
- L'option Supabase Auth de nouvelles inscriptions peut rester activée pendant le développement. Les adresses externes ne reçoivent toutefois pas les e-mails avec le SMTP par défaut ; l'inscription publique ne doit pas être annoncée comme opérationnelle.
- Aucun SMTP transactionnel externe n'est configuré tant que le domaine d'envoi n'est pas disponible : [#402](https://github.com/Nabouna32/Namesia/issues/402).
- Aucun fournisseur payant ni changement de plan n'est autorisé sans accord explicite.
- Seule la branche `main` déploie la production.
- Le déploiement de production du commit `364a57b7eafa98bebb849dc64eb48440f84d3732` est validé. La CI de vérification a réussi (run [#46126709274](https://github.com/Nabouna32/Namesia/actions/runs/46126709274)) et le déploiement Cloudflare avec contrôles post-déploiement a réussi (run [#46126709298](https://github.com/Nabouna32/Namesia/actions/runs/46126709298)).
- Le contrôle post-déploiement vérifie désormais la balise `og:image` réellement annoncée (HTTP 200, `image/png`), robots.txt et le sitemap, l'API publique, la configuration Auth et les statuts attendus de la frontière administrateur.

## Travaux en cours

- **PR #403 —** [Comptes Namesia et favoris liés au compte](https://github.com/Nabouna32/Namesia/pull/403) fusionnée dans `main` le 27 novembre 2026.
- **PR #407 —** [Refonte et structuration de la documentation](https://github.com/Nabouna32/Namesia/pull/407) fusionnée dans `main`. Le README racine sert d'index, AGENTS.md contient le socle commun et les procédures détaillées sont réparties par domaine.
- Les PR #409, #410, #412 et #414 ont fiabilisé les contrôles post-déploiement Open Graph, robots.txt et CSRF ; la dernière exécution de production est entièrement verte.
- **PR #417 —** [Refondre la gouvernance et le registre des ADR](https://github.com/Nabouna32/Namesia/pull/417) fusionnée dans `main` le 28 novembre 2026 ; les contrôles CI documentaires, la politique de maintenance des ADR et l'indexation sont désormais actifs.
- **PR #419 —** [Corriger les cartes et uniformiser les flèches M3](https://github.com/Nabouna32/Namesia/pull/419) fusionnée dans `main` le 28 novembre 2026 ; les cartes d'accueil, de suggestions, de recherche et de favoris utilisent le chevron partagé.
- **PR #420 —** [Audit transversal de l'expérience Material 3](https://github.com/Nabouna32/Namesia/pull/420) en cours, en lien avec l'issue [#418](https://github.com/Nabouna32/Namesia/issues/418) : audit des parcours publics, hiérarchie de navigation, conformité des glyphes, composition des surfaces et captures visuelles multi-largeurs. La PR reste en brouillon pendant les vérifications CI et la revue visuelle.
  - Lots déjà réalisés : sémantique des chevrons internes et flèches externes vérifiées ; fiche en medium sur une colonne ; grille symbolique auto-adaptative ; états vides des favoris, surfaces de fiche et compte composés avec `Card` outlined ; comparateur simplifié et styles isolés dans `NameComparator.module.css` ; filtres du catalogue composés avec `Card` et isolés dans `NameSearch.module.css` ; barre supérieure medium rééquilibrée ; conteneur de recherche du hero composé avec `Card` outlined ; hero identitaire de fiche composé avec `Card` elevated ; sommaire de fiche composé avec `Button` outlined ; retour de fiche composé avec `Button` text ; typographie de l'encadré de prudence alignée sur `title-medium` ; icônes partagées alignées dans les flux textuels.
  - La PR #421 (Wrangler 4.164.0 → 4.166.0) a été fusionnée dans `main` au commit `2f2ff66daab702fe4fefd1bd33c6e60d69853322`. Cette mise à jour a été intégrée à la branche de la PR #420 par le commit de synchronisation `4b6788b91cf530f8178cdbefada15da3796c02c5`, avec `main` comme second parent ; la branche n'est pas en retard sur `main`.
  - Revue des captures : l'artefact [167 captures et diagnostics](https://github.com/Nabouna32/Namesia/actions/runs/46161614928/artifacts/15270056247), produit sur le HEAD `cdffd24cbcbd4b36aad640887f73a185f8d8e04d`, a été examiné sur l'accueil, le catalogue, les tendances, le comparateur, les favoris, le compte et les fiches. Il couvre 320, 390, 600, 840 et 1280 px, clair/sombre, premier écran, pleine page et bas de page. La revue a confirmé l'alignement du retour de fiche et du lien source Insee après les corrections ; elle a aussi révélé le retour à la ligne du libellé `Mon compte` à 320 px.
  - Le slot de contenu partagé de `Button` a été rendu explicitement horizontal sans retour à la ligne, et le test Playwright vérifie maintenant la ligne unique du retour de fiche. L'action `Mon compte` du `TopAppBar` ne rétrécit plus ; l'espacement horizontal du shell passe à 16 px sous 360 px. Playwright contrôle le libellé sans retour à la ligne, la cible de 48 px, son contenu et l'absence de débordement.
  - Le contrat AndroidX a été approfondi à partir des sources épinglées : `Text.kt` confirme les liens intégrés en `primary` souligné ; les liens autonomes passent par `Button` text, les cartes navigables par `Card href`, et aucun LinkChip générique n'est inventé. `FilterChip` et `InputChip` conservent leur forme `CornerSmall`.
  - Le ripple AndroidX, borné ou non selon le composant, est maintenant partagé par `Button`, `IconButton`, `Card`, `FilterChip`, `InputChip`, `Checkbox`, la ligne de sélection du comparateur et les destinations de navigation : origine, rayon et durées dérivés de `RippleAnimation.kt` selon le mode de chaque composant, opacité 10 % ; les surfaces bornées utilisent leurs dimensions visuelles, tandis que Checkbox suit l'exception AndroidX non bornée, centrée, rayon 20 dp. Le token focus (couche d'état) et l'alpha pressé (ripple) corrigent un écart antérieur de 12 % vers 10 % ; les doublons `:active` ont été retirés et la ligne de sélection du comparateur porte un ripple unique.
  - Le registre de vérification des sources épinglées couvre désormais 64 fichiers AndroidX, dont les sources de typographie, familles/poids, couleurs, formes et tokens des composants. Le référentiel d'audit structuré suit les 13 composants et neuf fondations. Chacun possède maintenant une fiche dédiée reliée au registre par `auditDocument`, avec sources épinglées, implémentation Namesia, contrôles existants et prochaines vérifications. Ces fiches sont des plans de preuve, pas des validations : les composants restent non audités ou partiels jusqu'à la comparaison variante/état/thème/viewport, l'inspection visuelle et l'enregistrement du SHA. La CI planifie une vérification mensuelle ; une revue visuelle humaine trimestrielle reste nécessaire.
  - La carte interactive utilise désormais `href` et conserve une vraie ancre Next.js ; `as` est réservé aux cartes statiques. Les actions de navigation autonomes utilisent `Button` text et les liens de texte la classe `.inline-link`.
  - Le slot de contenu partagé de `Button` sélectionne désormais les espacements AndroidX selon la présence d'une icône dans le contenu : 16/24 px pour Filled, Tonal et Outlined, 12/16 px pour TextButton. Le test Playwright vérifie les valeurs calculées sur le retour catalogue et le bouton de comparaison. La fiche `docs/design/material3/BUTTON.md` documente les tokens, la nuance de couleur du TextButton, les variantes non exposées et les preuves visuelles. `docs/design/material3/MOTION-RIPPLE.md` consigne le diagnostic de la navigation fixe, la stabilisation de l'hydratation et les quatre interactions couvertes.
  - Les états désactivés de Button sont maintenant différenciés par variante selon AndroidX : Filled 10 % / `onSurfaceVariant` 38 %, Tonal 12 % / `onSurface` 38 %, Outlined contour `outlineVariant` 10 % / contenu `onSurfaceVariant` 38 %, Text transparent / `onSurfaceVariant` 38 %. Les tests de contrat vérifient ces valeurs ; le comparateur capture le TextButton désactivé en clair et sombre. La fiche `BUTTON.md` est en version 1.3 ; `MOTION-RIPPLE.md` est en version 1.2.
  - Audit source-vers-implémentation de `Card` consigné dans `docs/design/material3/CARD.md` et relié au registre. Le clipping partagé (`overflow: hidden`) et les couches focus des trois variantes sont ajoutés. La lecture conjointe de `OutlinedCardTokens` et `CardDefaults.outlinedCardElevation()` a révélé que l'élévation effective au survol reste 0 malgré un token de survol à 1 ; l'ombre CSS incorrecte a été retirée. Contrôles de contrat et scénarios Playwright focus/hover ajoutés. Le statut reste `partiel` jusqu'à la CI du HEAD courant, l'inspection des captures, la vérification des cibles 48 px et la comparaison visuelle des variantes.
  - Sur le HEAD `c548f4e16ae2457217bdd34fb0d0fc27de95ccf6`, CI [#46189337267](https://github.com/Nabouna32/Namesia/actions/runs/46189337267) et sécurité [#46189337269](https://github.com/Nabouna32/Namesia/actions/runs/46189337269) réussies. La Preview [#46189337331](https://github.com/Nabouna32/Namesia/actions/runs/46189337331) a validé le build, le déploiement Preview et les contrôles HTTP, mais Playwright a révélé deux défauts : le test Outlined ciblait Louise alors que sa fiche n'est pas publiée ; les tokens de tracking nul `0` étaient rejetés par CSS et calculés `normal` au lieu de `0px`. Six scénarios ont réussi, deux ont échoué. L'artefact [15281415635](https://github.com/Nabouna32/Namesia/actions/runs/46189337331/artifacts/15281415635) contient 184 fichiers ; captures à inspecter. La présente mise à jour corrige le sélecteur, ajoute l'assertion de bordure Outlined et passe les six tokens à `0px`, avec contrats alignés. Les nouveaux workflows doivent confirmer ces corrections.
  - Sur le HEAD `56cd798dbba636b9fe30c34e695b780cf6bfbe21`, la CI de vérification [#46188093868](https://github.com/Nabouna32/Namesia/actions/runs/46188093868) a réussi : audit des dépendances et des sources Material 3, tests de contrat, type-check et build. La sécurité des workflows [#46188093905](https://github.com/Nabouna32/Namesia/actions/runs/46188093905) est également verte. La Preview Cloudflare [#46188093855](https://github.com/Nabouna32/Namesia/actions/runs/46188093855) a réussi ; Playwright a passé les parcours publics et les interactions ripple sans retry, et les assertions de padding des boutons sont vertes. L'artefact [diagnostique 15281145193](https://github.com/Nabouna32/Namesia/actions/runs/46188093855/artifacts/15281145193) contient 171 fichiers, sans dossier `error-context`, dont les captures du TextButton désactivé en clair et sombre. Les étapes de déploiement production ont été ignorées sur cette PR ; seule `main` déploie la production.
  - Sur le HEAD actuel `1e436c8e0d4008ee8c3628dcea26d96ed4d6c6d1`, la CI [#46188386244](https://github.com/Nabouna32/Namesia/actions/runs/46188386244), la sécurité [#46188386229](https://github.com/Nabouna32/Namesia/actions/runs/46188386229) et la Preview [#46188386264](https://github.com/Nabouna32/Namesia/actions/runs/46188386264) sont réussies ; Playwright a terminé sans échec. La production a été ignorée. L'artefact diagnostique [15280089655](https://github.com/Nabouna32/Namesia/actions/runs/46188386264/artifacts/15280089655) est disponible ; les captures Card restent à inspecter manuellement.
- Les issues #406, #408, #411 et #413 sont clôturées.
- L'issue [#402](https://github.com/Nabouna32/Namesia/issues/402) reste ouverte pour la configuration du SMTP transactionnel après acquisition d'un domaine.
- L'issue [#404](https://github.com/Nabouna32/Namesia/issues/404) reste ouverte pour la suppression du compte et la gestion complète des données personnelles.
- L'issue [#405](https://github.com/Nabouna32/Namesia/issues/405) attend l'arbitrage sur l'activation et la rétention de l'historique.

## Règles d'exploitation

- Une seule PR de travail ouverte à la fois.
- Vérifications, tests, type-check et build exclusivement via GitHub Actions ; aucun contrôle local.
- Ne pas annoncer une vérification réussie avant le résultat CI correspondant.
- Ne jamais fusionner ni déployer avant validation de la CI et des prérequis de mise en service.
