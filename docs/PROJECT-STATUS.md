# État du projet — Namesia

- **Statut :** PRÉ-LANCEMENT / DÉVELOPPEMENT
- **Version :** 3.24
- **Mis à jour le :** 2026-11-28 21:01:00 (Europe/Paris)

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
  - Le registre de vérification des sources épinglées passe de 48 à 56 fichiers AndroidX, en ajoutant les sources canoniques de la typographie, de l'échelle typographique, des familles/poids, des formes et des schémas de couleur. Un référentiel d'audit structuré suit les 13 composants et neuf fondations (typographie, couleurs, formes, élévation, ripple, liens, iconographie, accessibilité et adaptation) ; un modèle fixe les preuves attendues. Trois premières fiches détaillées documentent la typographie, le ripple et les liens ; les autres composants restent non audités. Les 13 composants sont initialement classés non audités tant qu'une revue complète variante/état/thème/viewport n'a pas été démontrée. La CI planifie désormais une vérification mensuelle.
  - La carte interactive utilise désormais `href` et conserve une vraie ancre Next.js ; `as` est réservé aux cartes statiques. Les actions de navigation autonomes utilisent `Button` text et les liens de texte la classe `.inline-link`.
  - La branche de la PR #420 reste à jour sur `main` (aucun commit de retard). Sur le HEAD `29d2af45696cff9968ccf462b1d7182a5c4854a5`, la CI de vérification a réussi (run [#46183567976](https://github.com/Nabouna32/Namesia/actions/runs/46183567976), 252 tests, types et build réussis). La Preview [#46183568035](https://github.com/Nabouna32/Namesia/actions/runs/46183568035) a échoué sur la phase de relâchement du ripple FilterChip : le test a montré que l'onde restait en expansion. La correction a ensuite échoué à cause des keyframes renommés par CSS Modules : la comparaison `event.animationName` avec les noms source ne pouvait pas fonctionner. Le ripple sépare maintenant l'élément de géométrie `.circle` et la couche d'opacité `.fill`, avec un événement de fin par élément. Les tests des liens textuels ont également été renforcés. La CI a ensuite réussi sur le HEAD `96ef8a26cc4dacb79a199e20292bde1c128f6ce9` (run [#46184023195](https://github.com/Nabouna32/Namesia/actions/runs/46184023195), 252 tests, type-check et build). La Preview [#46184023190](https://github.com/Nabouna32/Namesia/actions/runs/46184023190) a été annulée par les commits de documentation suivants avant l'étape Playwright. Les dernières fiches détaillées et les corrections ripple/liens doivent être revalidées sur le HEAD final. Aucune production n'a été déployée.
- Les issues #406, #408, #411 et #413 sont clôturées.
- L'issue [#402](https://github.com/Nabouna32/Namesia/issues/402) reste ouverte pour la configuration du SMTP transactionnel après acquisition d'un domaine.
- L'issue [#404](https://github.com/Nabouna32/Namesia/issues/404) reste ouverte pour la suppression du compte et la gestion complète des données personnelles.
- L'issue [#405](https://github.com/Nabouna32/Namesia/issues/405) attend l'arbitrage sur l'activation et la rétention de l'historique.

## Règles d'exploitation

- Une seule PR de travail ouverte à la fois.
- Vérifications, tests, type-check et build exclusivement via GitHub Actions ; aucun contrôle local.
- Ne pas annoncer une vérification réussie avant le résultat CI correspondant.
- Ne jamais fusionner ni déployer avant validation de la CI et des prérequis de mise en service.
