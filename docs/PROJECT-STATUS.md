# État du projet — Namesia

- **Statut :** PRÉ-LANCEMENT / DÉVELOPPEMENT
- **Version :** 5.48
- **Mis à jour le :** 2026-12-02 12:44:41 (Europe/Paris)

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
- La composition exacte des mots de passe est contrôlée dans les formulaires Namesia et peut encore être contournée par un appel direct à l'API Supabase Auth. Le hook `private.before_user_created` a été activé manuellement dans Supabase le 30 novembre 2026 ; les appels Auth directs sont désormais soumis au réglage persistant. Les migrations `20261130071356_public_signup_control`, `20261130072321_secure_signup_setting_updates`, `20261130072507_restrict_admin_writes_to_production_origin`, `20261130073837_preserve_legacy_server_admin_origin` et `20261130151540_require_production_origin`, `20261130152505_require_explicit_production_origin_boolean` sont appliquées. La dernière migration supprime l'exception temporaire : toute écriture administrateur sans en-tête `Origin` ou depuis une origine autre que celle de production est refusée. Les clients serveur transmettent explicitement l'origine de la requête ; les écritures de Preview restent interdites.
- La protection HIBP n'est pas activée et aucun passage à Supabase Pro n'est prévu.
- Le droit administrateur est attribué séparément via `private.admin_users`.
- Les sessions utilisent PKCE et les cookies SSR `@supabase/ssr`.
- Les Previews Cloudflare utilisent le projet Supabase de production pour Auth et les lectures. L'administration Preview est réservée aux comptes dont le rôle est confirmé côté serveur ; toutes les mutations (import, publication, réglages) sont refusées par les routes et les politiques RLS qui contrôlent l'origine. L'interface indique « Lecture seule » sans avertissement technique. Les URL de retour e-mail de la Preview doivent être autorisées dans Supabase Auth.

## Données personnelles

- **Favoris :** table `public.user_favorites` créée dans Supabase, versionnée par les migrations `20261127133138`, `20261127133505` et `20261127134241`. RLS isole les lignes par `auth.uid()`, l'insertion exige un prénom publié et est limitée aux colonnes `user_id` et `name_id`, et les suppressions de compte/prénom déclenchent les cascades.
- L'ancien stockage local des favoris et de l'historique est purgé au prochain chargement, sans migration ; les anciennes sélections ne sont pas récupérées. L'import/export JSON reste disponible pour les sauvegardes explicites du compte.
- **Historique :** implémenté et fusionné par la PR [#451](https://github.com/Nabouna32/Namesia/pull/451), commit `15abf8f09e185f5c553ef6c36bfa030f4e85a7ce`. Les tables `user_preferences` et `user_name_history` sont protégées par RLS ; l'activation est explicite et désactivée par défaut ; `record_name_visit` n'enregistre rien sans consentement. La base impose 30 jours et 1 000 fiches par compte, avec purge quotidienne à 03:00 UTC par Supabase Cron, suppression individuelle et effacement complet. La page privée `/historique` est accessible depuis l'espace compte. Aucune ancienne donnée locale n'est migrée.
- **Communauté :** les notes, commentaires authentifiés avec modération, signalements, retrait de contenu et export JSON des données personnelles sont fusionnés par la PR [#455](https://github.com/Nabouna32/Namesia/pull/455), commit `a01a36f46082eb83dd6cd8bdb45a5715f7572e74`. Les migrations sont appliquées sur Supabase ; les tables et RPC sont protégées par RLS et les privilèges minimaux. Les statistiques administrateur sont agrégées et ne collectent pas les pages vues.
- **Suppression autonome du compte :** le code de l'interface, de l'API et de l'Edge Function a été fusionné par la PR [#453](https://github.com/Nabouna32/Namesia/pull/453), commit `3a03d35fa3d2e7d675da53c16c0bcf2e60b05f21`. La migration `20261202103116_prevent_last_admin_deletion` est appliquée et protège le dernier administrateur. Le Worker 115 est déployé à 100 %, mais la fonction `delete-account` n'est pas présente dans le projet Supabase ; le bouton reste désactivé. Son déploiement attend l'action humaine [#431](https://github.com/Nabouna32/Namesia/issues/431). Le suivi fonctionnel reste dans [#404](https://github.com/Nabouna32/Namesia/issues/404).

## Mise en service

- Le SMTP Supabase par défaut est conservé pour les essais internes : deux e-mails par heure et destinataires limités aux membres de l'équipe du projet.
- L'option Supabase Auth de nouvelles inscriptions peut rester activée pendant le développement. Les adresses externes ne reçoivent toutefois pas les e-mails avec le SMTP par défaut ; l'inscription publique ne doit pas être annoncée comme opérationnelle.
- Aucun SMTP transactionnel externe n'est configuré tant que le domaine d'envoi n'est pas disponible : [#402](https://github.com/Nabouna32/Namesia/issues/402).
- Aucun fournisseur payant ni changement de plan n'est autorisé sans accord explicite.
- Seule la branche `main` déploie la production.
- Le dernier déploiement observé après la fusion #453 est le Worker `namesia` version 115 à 100 % du trafic, publié le 2 décembre 2026 à 10:46:53 UTC, après le commit de fusion `3a03d35fa3d2e7d675da53c16c0bcf2e60b05f21`. Le connecteur confirme la version et le pourcentage de trafic, mais pas les contrôles HTTP post-déploiement sur ce SHA exact. Les derniers contrôles post-déploiement explicitement documentés restent ceux de la fusion #443.
- Le contrôle post-déploiement vérifie désormais la balise `og:image` réellement annoncée (HTTP 200, `image/png`), robots.txt et le sitemap, l'API publique, la configuration Auth et les statuts attendus de la frontière administrateur.

## Travaux en cours

- **PR #453 — Suppression autonome du compte :** fusionnée dans `main` au commit `3a03d35fa3d2e7d675da53c16c0bcf2e60b05f21`. CI [#46864039826](https://github.com/Nabouna32/Namesia/actions/runs/46864039826) (Deno, tests, types et build), sécurité [#46864039833](https://github.com/Nabouna32/Namesia/actions/runs/46864039833) et Preview [#46864039830](https://github.com/Nabouna32/Namesia/actions/runs/46864039830) réussies sur le SHA `e8924be9ad460e7e37b1f49ca81381bb5e952955`. Les contrôles HTTP Preview sont passés ; Chromium/Playwright ont été ignorés sans label diagnostique. Le Worker 115 est à 100 % ; l'Edge Function reste à déployer via l'action humaine [#431](https://github.com/Nabouna32/Namesia/issues/431).

- **PR #455 — Communauté et administration :** fusionnée dans `main` le 2 décembre 2026 au commit `a01a36f46082eb83dd6cd8bdb45a5715f7572e74`. Les vérifications et la Preview HTTP sont réussies sur le HEAD `c31a85948016f37caa8ff5da69b1e4759a9aa3b1` ; les tests de contrats (295), TypeScript et build sont verts. Les diagnostics Playwright de finition n'ont pas été lancés, conformément à la validation ciblée.
- **Espace personnel — contributions :** la branche `feat/account-contributions` ajoute une vue des notes, commentaires et signalements du membre, en réutilisant les RPC privées déjà déployées et en reliant les contributions aux fiches publiques. La fonctionnalité n'est pas encore fusionnée ; aucune donnée personnelle supplémentaire ni table nouvelle n'est créée.
- **PR #452 — Alléger la validation navigateur :** fusionnée dans `main` au commit `af414c88642888c141ad77547dc16e724a640b69`. CI [#46861388424](https://github.com/Nabouna32/Namesia/actions/runs/46861388424), Preview [#46861388426](https://github.com/Nabouna32/Namesia/actions/runs/46861388426) et sécurité des workflows [#46861388431](https://github.com/Nabouna32/Namesia/actions/runs/46861388431) réussies sur le SHA `940e8daeb10a5e6767327cfe7fdaefa2cc889260`. Les vérifications HTTP sont passées ; Chromium et Playwright ont été ignorés faute de label diagnostique. Le Worker `namesia` a été observé en version 114 à 100 % après fusion (10:29:58 UTC).
- **Mise en service de la suppression :** l'interface vérifie la disponibilité de l'Edge Function avant d'activer le bouton. La fonction n'étant pas encore déployée, aucune suppression de compte n'est actuellement proposée en production. L'action humaine [#431](https://github.com/Nabouna32/Namesia/issues/431) doit configurer le déploiement CI Supabase ; aucun secret n'est affiché ni contourné.

- **PR #451 — Historique personnel :** fusionnée dans `main` au commit `15abf8f09e185f5c553ef6c36bfa030f4e85a7ce`. CI [#46860173420](https://github.com/Nabouna32/Namesia/actions/runs/46860173420) et Preview Cloudflare [#46860173338](https://github.com/Nabouna32/Namesia/actions/runs/46860173338) réussies sur le SHA de PR `fc4daed9df535684da81ee22db2fa9f326cf5d8d`, y compris la suite Playwright fonctionnelle. Les trois migrations Supabase sont appliquées et le job de purge quotidienne est actif. Le Worker `namesia` a été observé en version 113 à 100 % du trafic après la fusion (déploiement à 10:24:27 UTC). Les contrôles post-déploiement GitHub du SHA de fusion ne sont pas confirmés par le connecteur.
- **PR #434 —** [Alléger la fiche prénom et harmoniser ses actions Material 3](https://github.com/Nabouna32/Namesia/pull/434) fusionnée dans `main` le 30 novembre 2026 au commit `c9c7588727096e4948448ece6fef0d9ab766df6f`. Les vérifications CI et Preview ont réussi sur le SHA final `94ef2fb74a23225935a84a7f2385974ed3633a49` (runs [#46526521600](https://github.com/Nabouna32/Namesia/actions/runs/46526521600) et [#46526521927](https://github.com/Nabouna32/Namesia/actions/runs/46526521927) ; 23 tests Playwright réussis, deux ignorés). La revue visuelle ponctuelle de l'artefact [#46525201202](https://github.com/Nabouna32/Namesia/actions/runs/46525201202) a couvert les fiches mobile étroite, moyenne, bureau et sombre : pas de débordement horizontal ni de désalignement des actions observé. Le label de diagnostic a été retiré après cette revue. Déploiement production Cloudflare confirmé : version 102 à 100 % du trafic le 30 novembre 2026 ; aucun incident actif signalé par Workers Observability. L'issue [#418](https://github.com/Nabouna32/Namesia/issues/418) reste ouverte pour les autres périmètres de l'audit visuel du site.
- **PR #433 —** [Auditer SearchBar selon AndroidX Material 3](https://github.com/Nabouna32/Namesia/pull/433) fusionnée dans `main` au commit `2ec5f328ac1036a28feca920777b811fb003429b`. Les vérifications ont réussi sur le SHA de la PR (`676e1ccd37affc4784f4ac7c5525feaa593406b5`) : 23 tests Playwright réussis, deux diagnostics de captures ignorés. Le déploiement de production et les contrôles post-déploiement sont réussis sur le commit de fusion.
- **PR #426 —** [Finaliser l’identité Namesia et harmoniser l’interface Material 3](https://github.com/Nabouna32/Namesia/pull/426) fusionnée dans `main` le 30 novembre 2026 au commit `6fee624ddd82a5edae24fb3e7e8d449a0cb175f7`. Les vérifications, la sécurité des workflows et le déploiement Cloudflare sont réussis sur ce SHA ; les contrôles post-déploiement du Worker et de la frontière administrateur sont verts.
- **PR #432 —** [Auditer et aligner AlertDialog sur AndroidX Material 3](https://github.com/Nabouna32/Namesia/pull/432) fusionnée dans `main` au commit `f7e3e605e2a66541b6b2da47aa7cd7ffaf27c50f`. Vérifications, sécurité, Preview, 24 tests Playwright, commentaire Preview et contrôles post-déploiement réussis. L'audit AlertDialog reste partiel jusqu'à comparaison native AndroidX et validation des pointeurs tactiles hybrides.
- **SearchBar :** l'audit AndroidX de la PR #433 est fusionné dans `main` ; les vérifications, les tests Playwright et le déploiement de production sont réussis sur les SHA documentés ci-dessus.
- **Données personnelles :** favoris et historique opt-in sont implémentés. Le code de suppression autonome est fusionné par la PR [#453](https://github.com/Nabouna32/Namesia/pull/453), mais son Edge Function n'est pas déployée ; l'action humaine [#431](https://github.com/Nabouna32/Namesia/issues/431) doit configurer `SUPABASE_ACCESS_TOKEN` et `SUPABASE_PROJECT_REF`. Le suivi fonctionnel est dans [#404](https://github.com/Nabouna32/Namesia/issues/404).
- **Pages institutionnelles :** les pages À propos, confidentialité et mentions légales restent à construire ; les informations réelles de l'éditeur et les pratiques à publier sont demandées dans [#430](https://github.com/Nabouna32/Namesia/issues/430). Aucun contenu juridique fictif ne doit être publié.

- **PR #403 —** [Comptes Namesia et favoris liés au compte](https://github.com/Nabouna32/Namesia/pull/403) fusionnée dans `main` le 27 novembre 2026.
- **PR #407 —** [Refonte et structuration de la documentation](https://github.com/Nabouna32/Namesia/pull/407) fusionnée dans `main`. Le README racine sert d'index, AGENTS.md contient le socle commun et les procédures détaillées sont réparties par domaine.
- Les PR #409, #410, #412 et #414 ont fiabilisé les contrôles post-déploiement Open Graph, robots.txt et CSRF ; la dernière exécution de production est entièrement verte.
- **PR #417 —** [Refondre la gouvernance et le registre des ADR](https://github.com/Nabouna32/Namesia/pull/417) fusionnée dans `main` le 28 novembre 2026 ; les contrôles CI documentaires, la politique de maintenance des ADR et l'indexation sont désormais actifs.
- **PR #419 —** [Corriger les cartes et uniformiser les flèches M3](https://github.com/Nabouna32/Namesia/pull/419) fusionnée dans `main` le 28 novembre 2026 ; les cartes d'accueil, de suggestions, de recherche et de favoris utilisent le chevron partagé.
- **PR #420 —** [Audit transversal de l'expérience Material 3](https://github.com/Nabouna32/Namesia/pull/420) fusionnée dans `main` le 29 novembre 2026 au commit `fcf03babb7c81994e26ac1b876cdee4cd583c1b5`. L'issue [#418](https://github.com/Nabouna32/Namesia/issues/418) reste ouverte pour poursuivre l'audit itératif. Les notes détaillées ci-dessous retracent l'historique de la PR avant sa fusion et ne décrivent pas un chantier encore ouvert.
  - Lots déjà réalisés : sémantique des chevrons internes et flèches externes vérifiées ; fiche en medium sur une colonne ; grille symbolique auto-adaptative ; états vides des favoris, surfaces de fiche et compte composés avec `Card` outlined ; comparateur simplifié et styles isolés dans `NameComparator.module.css` ; filtres du catalogue composés avec `Card` et isolés dans `NameSearch.module.css` ; barre supérieure medium rééquilibrée ; conteneur de recherche du hero composé avec `Card` outlined ; hero identitaire de fiche composé avec `Card` elevated ; sommaire de fiche composé avec `Button` outlined ; retour de fiche composé avec `Button` text ; typographie de l'encadré de prudence alignée sur `title-medium` ; icônes partagées alignées dans les flux textuels.
  - La PR #421 (Wrangler 4.164.0 → 4.166.0) a été fusionnée dans `main` au commit `2f2ff66daab702fe4fefd1bd33c6e60d69853322`. Cette mise à jour a été intégrée à la branche de la PR #420 par le commit de synchronisation `4b6788b91cf530f8178cdbefada15da3796c02c5`, avec `main` comme second parent ; la branche n'est pas en retard sur `main`.
  - Revue des captures : l'artefact [167 captures et diagnostics](https://github.com/Nabouna32/Namesia/actions/runs/46161614928/artifacts/15270056247), produit sur le HEAD `cdffd24cbcbd4b36aad640887f73a185f8d8e04d`, a été examiné sur l'accueil, le catalogue, les tendances, le comparateur, les favoris, le compte et les fiches. Il couvre 320, 390, 600, 840 et 1280 px, clair/sombre, premier écran, pleine page et bas de page. La revue a confirmé l'alignement du retour de fiche et du lien source Insee après les corrections ; elle a aussi révélé le retour à la ligne du libellé `Mon compte` à 320 px.
  - Le slot de contenu partagé de `Button` a été rendu explicitement horizontal sans retour à la ligne, et le test Playwright vérifie maintenant la ligne unique du retour de fiche. L'action `Mon compte` du `TopAppBar` ne rétrécit plus ; l'espacement horizontal du shell passe à 16 px sous 360 px. Playwright contrôle le libellé sans retour à la ligne, la cible de 48 px, son contenu et l'absence de débordement.
  - Le contrat AndroidX a été approfondi à partir des sources épinglées : `Text.kt` confirme les liens intégrés en `primary` souligné ; les liens autonomes passent par `Button` text, les cartes navigables par `Card href`, et aucun LinkChip générique n'est inventé. `FilterChip` et `InputChip` conservent leur forme `CornerSmall`.
  - Le ripple AndroidX, borné ou non selon le composant, est maintenant partagé par `Button`, `IconButton`, `Card`, `FilterChip`, `InputChip`, `Checkbox`, la ligne de sélection du comparateur et les destinations de navigation : origine, rayon et durées dérivés de `RippleAnimation.kt` selon le mode de chaque composant, opacité 10 % ; les surfaces bornées utilisent leurs dimensions visuelles, tandis que Checkbox suit l'exception AndroidX non bornée, centrée, rayon 20 dp. Le token focus (couche d'état) et l'alpha pressé (ripple) corrigent un écart antérieur de 12 % vers 10 % ; les doublons `:active` ont été retirés et la ligne de sélection du comparateur porte un ripple unique.
  - Le registre de vérification des sources épinglées couvre désormais 73 fichiers AndroidX, dont les sources de typographie, familles/poids, couleurs, formes et tokens des composants. Le référentiel d'audit structuré suit les 15 composants et neuf fondations. Chacun possède maintenant une fiche dédiée reliée au registre par `auditDocument`, avec sources épinglées, implémentation Namesia, contrôles existants et prochaines vérifications. Ces fiches sont des plans de preuve, pas des validations : les composants restent non audités ou partiels jusqu'à la comparaison variante/état/thème/viewport, l'inspection visuelle et l'enregistrement du SHA. La CI planifie une vérification mensuelle ; une revue visuelle humaine trimestrielle reste nécessaire.
  - La carte interactive utilise désormais `href` et conserve une vraie ancre Next.js ; `as` est réservé aux cartes statiques. Les actions de navigation autonomes utilisent `Button` text et les liens de texte la classe `.inline-link`.
  - Le slot de contenu partagé de `Button` sélectionne désormais les espacements AndroidX selon la présence d'une icône dans le contenu : 16/24 px pour Filled, Tonal et Outlined, 12/16 px pour TextButton. Le test Playwright vérifie les valeurs calculées sur le retour catalogue et le bouton de comparaison. La fiche `docs/design/material3/BUTTON.md` documente les tokens, la nuance de couleur du TextButton, les variantes non exposées et les preuves visuelles. `docs/design/material3/MOTION-RIPPLE.md` consigne le diagnostic de la navigation fixe, la stabilisation de l'hydratation et les quatre interactions couvertes.
  - Les états désactivés de Button sont maintenant différenciés par variante selon AndroidX : Filled 10 % / `onSurfaceVariant` 38 %, Tonal 12 % / `onSurface` 38 %, Outlined contour `outlineVariant` 10 % / contenu `onSurfaceVariant` 38 %, Text transparent / `onSurfaceVariant` 38 %. Les tests de contrat vérifient ces valeurs ; le comparateur capture le TextButton désactivé en clair et sombre. La fiche `BUTTON.md` est en version 1.3 ; `MOTION-RIPPLE.md` est en version 1.2.
  - Audit initial de `Checkbox` consigné dans `docs/design/material3/CHECKBOX.md` : la source AndroidX épinglée confirme que le focus par défaut est une couche d'opacité ; l'anneau secondaire CSS non activé par le thème AndroidX par défaut a été supprimé. Le registre classe Checkbox `partiel` ; le contrat statique et un scénario Playwright de focus clavier sont verts sur le HEAD courant (9/9 scénarios), mais le ripple autonome non borné et la revue visuelle restent à faire.
  - Audit source-vers-implémentation de `Card` consigné dans `docs/design/material3/CARD.md` et relié au registre. Le clipping partagé (`overflow: hidden`) et les couches focus des trois variantes sont ajoutés. La lecture conjointe de `OutlinedCardTokens` et `CardDefaults.outlinedCardElevation()` a révélé que l'élévation effective au survol reste 0 malgré un token de survol à 1 ; l'ombre CSS incorrecte a été retirée. Contrôles de contrat et scénarios Playwright focus/hover ajoutés. CI, sécurité et Preview sont vertes sur le HEAD courant ; le statut reste `partiel` jusqu'à l'inspection des captures, la vérification des cibles 48 px et la comparaison visuelle des variantes.
  - Sur le HEAD `9073065bddf4d0b7e1b4dfb9e3fa2f3fa88e9840`, CI [#46190887026](https://github.com/Nabouna32/Namesia/actions/runs/46190887026), sécurité [#46190886965](https://github.com/Nabouna32/Namesia/actions/runs/46190886965) et Preview Cloudflare [#46190887000](https://github.com/Nabouna32/Namesia/actions/runs/46190887000) réussies. Playwright passe les 8 scénarios sans retry : ripple, focus, survol Outlined, hiérarchie typographique et parcours publics. Le token runtime Headline Large vaut `0px` ; `getComputedStyle().letterSpacing` renvoie `normal` conformément à CSS Text 3. Preview : https://pr-420-namesia.nabouna.workers.dev. Artefact [15281585880](https://github.com/Nabouna32/Namesia/actions/runs/46190887000/artifacts/15281585880), 174 fichiers. Les captures restent à inspecter visuellement ; aucun merge ni déploiement production.
  - Sur le HEAD de code testé `30aabee05436924cff77b8599fbe1af46448fa50`, CI [#46193177775](https://github.com/Nabouna32/Namesia/actions/runs/46193177775), sécurité [#46193177903](https://github.com/Nabouna32/Namesia/actions/runs/46193177903) et Preview Cloudflare [#46193177733](https://github.com/Nabouna32/Namesia/actions/runs/46193177733) réussies. Les 255 tests statiques et les **9 scénarios Playwright passent sans retry**, dont le focus Checkbox, le ripple FilterChip, le focus ElevatedCard, le survol OutlinedCard et les parcours publics. L'artefact diagnostique [15282498495](https://github.com/Nabouna32/Namesia/actions/runs/46193177733/artifacts/15282498495) a été généré. Les captures restent à inspecter visuellement ; Card, typographie et Checkbox restent `partiel`. Preview : https://pr-420-namesia.nabouna.workers.dev. Aucun merge ni déploiement production.
  - Sur le HEAD `56cd798dbba636b9fe30c34e695b780cf6bfbe21`, la CI de vérification [#46188093868](https://github.com/Nabouna32/Namesia/actions/runs/46188093868) a réussi : audit des dépendances et des sources Material 3, tests de contrat, type-check et build. La sécurité des workflows [#46188093905](https://github.com/Nabouna32/Namesia/actions/runs/46188093905) est également verte. La Preview Cloudflare [#46188093855](https://github.com/Nabouna32/Namesia/actions/runs/46188093855) a réussi ; Playwright a passé les parcours publics et les interactions ripple sans retry, et les assertions de padding des boutons sont vertes. L'artefact [diagnostique 15281145193](https://github.com/Nabouna32/Namesia/actions/runs/46188093855/artifacts/15281145193) contient 171 fichiers, sans dossier `error-context`, dont les captures du TextButton désactivé en clair et sombre. Les étapes de déploiement production ont été ignorées sur cette PR ; seule `main` déploie la production.
  - Sur le HEAD actuel `1e436c8e0d4008ee8c3628dcea26d96ed4d6c6d1`, la CI [#46188386244](https://github.com/Nabouna32/Namesia/actions/runs/46188386244), la sécurité [#46188386229](https://github.com/Nabouna32/Namesia/actions/runs/46188386229) et la Preview [#46188386264](https://github.com/Nabouna32/Namesia/actions/runs/46188386264) sont réussies ; Playwright a terminé sans échec. La production a été ignorée. L'artefact diagnostique [15280089655](https://github.com/Nabouna32/Namesia/actions/runs/46188386264/artifacts/15280089655) est disponible ; les captures Card restent à inspecter manuellement.
- Revue visuelle des artefacts Playwright [#15282612584](https://github.com/Nabouna32/Namesia/actions/runs/46193434985/artifacts/15282612584), [#15282887742](https://github.com/Nabouna32/Namesia/actions/runs/46194334973/artifacts/15282887742) et [#15282912921](https://github.com/Nabouna32/Namesia/actions/runs/46194646765/artifacts/15282912921) : 175 captures PNG par artefact, extraites localement et parcourues en planches-contact ; plusieurs interactions et viewports examinés en pleine résolution. La première revue a révélé le contour natif Chromium supplémentaire sur ElevatedCard et une capture qui ne faisait pas défiler la carte ; les deux problèmes sont corrigés. Le nouvel artefact confirme visuellement le focus Card par couche d'opacité sans contour supplémentaire, le focus Checkbox sans anneau alternatif et l'élévation nulle de l'OutlinedCard au survol. Le scénario FilterChip de relâchement précoce passe, mais sa capture ne rend pas l'onde suffisamment discernable. Sur le HEAD `7f029ceaff3c6a35e20e4d8ed0d029dca9d337e6` : CI 256/256, type-check, build, sécurité et Preview verts ; Playwright 9/9 sans retry. Card et ripple restent partiels jusqu'à la comparaison complète des variantes/états, aux mesures de cibles et à la preuve visuelle du ripple non borné Checkbox.
- Les issues #406, #408, #411 et #413 sont clôturées.
- **PR #426 —** [Finaliser l’identité Namesia et harmoniser l’interface Material 3](https://github.com/Nabouna32/Namesia/pull/426) ouverte, non fusionnée et liée aux issues [#425](https://github.com/Nabouna32/Namesia/issues/425) et [#428](https://github.com/Nabouna32/Namesia/issues/428). Elle regroupe l’identité « N en ruban », ses déclinaisons, le shell, les parcours Compte/Admin, la hiérarchie des surfaces Card et l’inventaire des éléments non-M3. Elle compte **300 commits et 86 fichiers modifiés**. La stratégie de fusion reste à décider dans l’issue [#429](https://github.com/Nabouna32/Namesia/issues/429) ; le choix squash de l’issue #424 concernait uniquement la PR #420.
-  Dernier HEAD complètement validé avant l'ajout de la fixture Switch/TextField : `1dbe1d897595cb36cd159ae4462c58c358845872`. Vérifications [#46456425769](https://github.com/Nabouna32/Namesia/actions/runs/46456425769) réussies : **272 tests**, audit des sources AndroidX, TypeScript et build. Sécurité [#46456425731](https://github.com/Nabouna32/Namesia/actions/runs/46456425731) réussie. Preview [#46456425791](https://github.com/Nabouna32/Namesia/actions/runs/46456425791) réussie, **21/21 scénarios Playwright** ; URL : https://pr-426-namesia.nabouna.workers.dev. L'artefact [15396987829](https://github.com/Nabouna32/Namesia/actions/runs/46456425791/artifacts/15396987829) a été téléchargé et extrait : **197 PNG** (173 captures de pages, 24 d'interactions). Les planches-contact couvrent les 5 parcours publics, l'accueil, les fiches et les interactions ; plusieurs captures Card, Admin, Compte et ripple ont été ouvertes en pleine résolution. Les captures FilterChip restent discrètes ; aucune capture dédiée ne couvrait encore les états du Switch/TextField. Les images extraites ne sont pas toutes déclarées individuellement inspectées.
- La PR #426 aligne à droite l'action « Mon compte », prolonge la surface du rail au-dessus des destinations et ajoute les séparateurs `outline-variant` du shell Web. Les pages Compte conservent leur `OutlinedCard` et leurs `TextField` M3. Sur le reste du site, le classement, la synthèse de popularité et les états vides passent en `FilledCard` ; les cartes de prénoms restent `ElevatedCard` ; les groupes de formulaires, notes et accès/publication restent `OutlinedCard`. La fiche ne contient plus de Card englobante autour des suggestions ; la surface symbolique utilise le composant Card avec la seule teinte Rainbow documentée. L'administration ne dessine plus de panneaux CSS : accès/publication sont OutlinedCard, aperçu FilledCard, et le réglage utilise `ListItem` avec `Switch`. Le fond Fidelity n'est pas modifié : l'égalité tonale `background`/`surface` est conforme aux tokens AndroidX, la hiérarchie vient des variantes Card. Les fixtures `/test-fixtures/material3/card` et `/test-fixtures/material3/controls` sont réservées aux builds PR ; la seconde expose les vrais états Switch/TextField en clair/sombre. Playwright vérifie désormais le focus clavier, les états checked/disabled, la saisie, l'erreur, le multiline et la largeur 320 px. Le ripple Switch est rendu dans sa poignée pour partager le même repère géométrique ; le test contrôle le centre et les limites de la couche. Le hook Supabase Auth Before User Created a été activé par le propriétaire dans le Dashboard ; les migrations additives `20261130151540_require_production_origin` et `20261130152505_require_explicit_production_origin_boolean` suppriment l'exception temporaire des écritures sans `Origin` et renvoient explicitement `false` lorsque l'en-tête manque. L'issue [#427](https://github.com/Nabouna32/Namesia/issues/427) est clôturée après activation confirmée. Sur le SHA `9d641f96aa4f6bf81840f7c82b6652b8fe5a3555`, CI complète, types, build, Preview Cloudflare et 21 tests Playwright sont verts ; 197 fichiers de diagnostics ont été publiés. Le déploiement production est ignoré conformément à la règle : seule `main` déploie.
- L'issue [#402](https://github.com/Nabouna32/Namesia/issues/402) reste ouverte pour la configuration du SMTP transactionnel après acquisition d'un domaine.
- L'issue [#404](https://github.com/Nabouna32/Namesia/issues/404) reste ouverte pour suivre la mise en service de la suppression et la gestion complète des données personnelles.
- L'arbitrage de l'issue [#405](https://github.com/Nabouna32/Namesia/issues/405) est implémenté : historique désactivé par défaut, activation explicite, rétention de 30 jours et plafond de 1 000 fiches. Les visites sont enregistrées uniquement après consentement.

## Règles d'exploitation

- Une seule PR de travail ouverte à la fois.
- Outils locaux autorisés pour explorer, diagnostiquer, exécuter des tests/builds exploratoires et inspecter les artefacts/captures. Les validations officielles restent celles de GitHub Actions sur le SHA exact ; aucun résultat local ne s'y substitue.
- Ne pas annoncer une vérification réussie avant le résultat CI correspondant.
- Ne jamais fusionner ni déployer avant validation de la CI et des prérequis de mise en service.


- Revue visuelle complémentaire de l'artefact [15282889543](https://github.com/Nabouna32/Namesia/actions/runs/46194941593/artifacts/15282889543), sur le HEAD documentaire `aabf5e9bdd175d1a36e8ec63cecac9e30db4b318` : 175 captures parcourues, plusieurs états inspectés en pleine résolution. Le focus ElevatedCard est sans contour Chromium, le survol OutlinedCard ne crée pas d'ombre et le ripple borné Card est visible. Le bas de fiche mobile ne présente pas de chevauchement du retour/pied de page dans le viewport observé. Une capture pleine page place la navigation fixe à sa position de viewport : ce n'est pas un défaut de flux documentaire.
- Un contrôle Playwright supplémentaire mesure la cible 48 × 48 px des cartes navigables du catalogue, des tendances et des suggestions de fiche à 390 px. Le test et les captures séparées du ripple FilterChip (expansion puis disparition) attendent la validation CI/Preview sur le nouveau SHA. Checkbox reste partiel : le focus est inspecté, mais son ripple autonome non borné n'est pas utilisé dans la composition courante du comparateur.


- Audit IconButton amorcé dans `docs/design/material3/ICON-BUTTON.md` à partir des sources AndroidX épinglées : surface standard 40 × 40 dp dans une cible 48 × 48 dp, icône 24 dp, forme CornerFull, couleur héritée et disabled à 38 %. La capture pressée du bouton d'effacement est inspectée. Un contrôle Playwright vérifie maintenant la géométrie réelle ; validation CI/Preview à obtenir.


- La revue responsive ajoute des captures viewport au premier écran et en bas de page pour l'accueil et la fiche à 320 px, en plus de 390 px. Le contrôle de cible tactile Card couvre désormais 320 et 390 px sur catalogue, tendances et suggestions. Ces scénarios attendent la validation CI/Preview du nouveau SHA.


- Correction transversale du focus : la règle globale ajoutait un contour navigateur de 3 px en plus des indications Material 3. Des overrides ciblés sont ajoutés pour Button, IconButton, FilterChip, InputChip, NavigationDestination et TextField ; Card et SearchBar conservent leurs traitements propres. Les tests statiques et Playwright vérifient la séparation entre focus M3 et contour générique. Validation CI/Preview du nouveau SHA attendue.


- Artefact [15283603796](https://github.com/Nabouna32/Namesia/actions/runs/46197253793) : 185 captures, dont les nouveaux états de focus Button, IconButton, FilterChip et NavigationDestination, et les premiers écrans/bas de page à 320 px. Les captures confirment l'absence de contour navigateur supplémentaire et le retour de fiche lisible en largeur 320 px. La capture FilterChip pendant l'expansion montre toutefois surtout un assombrissement uniforme ; le test est resserré pour capturer le front d'onde avant couverture complète. Validation de cette nouvelle preuve à obtenir.


- La capture FilterChip plus précoce de l'artefact [15283584570](https://github.com/Nabouna32/Namesia/actions/runs/46197759891/artifacts/15283584570) reste peu contrastée sur la puce sélectionnée. Le scénario cible désormais une puce non sélectionnée pour rendre le front d'onde lisible sans altérer les tokens AndroidX. Nouveau passage CI/Preview requis.


## Reprise de l'audit ripple FilterChip — 2026-11-29 00:04:16 (Europe/Paris)

- Artefact [15284552719](https://github.com/Nabouna32/Namesia/actions/runs/46198583778/artifacts/15284552719) inspecté : les captures précédentes ne prouvaient pas clairement l'expansion ; le test prenait la capture après un délai non maîtrisé et après la fin de l'expansion pour le relâchement dit précoce.
- Le test Playwright fige désormais les animations CSS à 30 ms, mesure le cercle et l'opacité au moment de la capture et photographie le relâchement pendant la phase `expanding`. Le hit-test de la Card reste actif ; son point de pression est centré pour éviter le bord.
- Sur le HEAD de code `06129da202452e777dd145ba773f3b92f7d8b0b5`, CI [#46199395930](https://github.com/Nabouna32/Namesia/actions/runs/46199395930), sécurité [#46199395934](https://github.com/Nabouna32/Namesia/actions/runs/46199395934) et Preview [#46199395884](https://github.com/Nabouna32/Namesia/actions/runs/46199395884) réussies ; Playwright **11/11 sans retry**.
- Artefact [15285506258](https://github.com/Nabouna32/Namesia/actions/runs/46199395884/artifacts/15285506258) inspecté en pleine résolution et agrandi : front circulaire perceptible mais discret à la taille native de la FilterChip compacte.
- Les fiches [Mouvement/ripple](design/material3/MOTION-RIPPLE.md) et [FilterChip](design/material3/FILTER-CHIP.md) consignent désormais le protocole et les preuves. Les statuts restent partiels : le test ne vaut pas audit complet de la fondation ni du composant.
- Aucun merge ni déploiement de production.


## Stabilisation finale du scénario ripple — 2026-11-29 00:09:46 (Europe/Paris)

- Le contrôle manuel `document.elementFromPoint` a échoué de manière répétée sur l'ElevatedCard après le scénario FilterChip, y compris après recentrage. Il est remplacé par `locator.click({ trial: true })` au point exact de pression : le contrôle d'actionabilité Playwright est conservé sans déclencher le clic.
- HEAD de code `c4cfbfa2a46dfcf5c0adccf1f9f325774b692451` : CI [#46200056558](https://github.com/Nabouna32/Namesia/actions/runs/46200056558), sécurité [#46200056573](https://github.com/Nabouna32/Namesia/actions/runs/46200056573) et Preview [#46200056612](https://github.com/Nabouna32/Namesia/actions/runs/46200056612) réussies ; Playwright **11/11 sans retry**.
- La documentation ripple et FilterChip a été alignée sur le protocole réellement validé. La CI du HEAD documentaire résultant reste à confirmer.
- Aucun merge ni déploiement de production.


## Extension des tests ripple FilterChip — 2026-11-29 00:16:07 (Europe/Paris)

- Le scénario Playwright couvre maintenant `pointercancel`, le drag hors cible (`pointerleave`) et `prefers-reduced-motion: reduce`, en plus de l'expansion et du relâchement précoce.
- HEAD de code `278fc249d0fc2ea7836f8c013ae548f00d559568` : CI [#46200574678](https://github.com/Nabouna32/Namesia/actions/runs/46200574678), sécurité [#46200574743](https://github.com/Nabouna32/Namesia/actions/runs/46200574743) et Preview [#46200574672](https://github.com/Nabouna32/Namesia/actions/runs/46200574672) réussies ; Playwright **12/12 sans retry**.
- La documentation ripple et FilterChip a été mise à jour ; la CI du HEAD documentaire résultant reste à confirmer.
- Le ripple autonome non borné Checkbox, InputChip et navigation restent à auditer. Aucun merge ni déploiement de production.


## Validation des interactions ripple — 2026-11-29 00:21:43 (Europe/Paris)

- Le hit-test Playwright utilise `locator.click({ trial: true })` puis relit la géométrie de la cible avant la pression réelle ; le contrôle d'actionabilité n'est pas retiré.
- HEAD de code `9c37c2ece00a609ca0669d15664f3b9b9565e5c6` : CI [#46201006814](https://github.com/Nabouna32/Namesia/actions/runs/46201006814), sécurité [#46201006810](https://github.com/Nabouna32/Namesia/actions/runs/46201006810) et Preview [#46201006840](https://github.com/Nabouna32/Namesia/actions/runs/46201006840) réussies ; Playwright **12/12 sans retry**.
- La preuve FilterChip couvre expansion, relâchement précoce, annulation, drag et reduced motion. Le ripple autonome non borné Checkbox, InputChip et navigation restent non audités.
- La CI du HEAD documentaire résultant reste à confirmer. Aucun merge ni déploiement de production.


## Reprise PR #420 — fixture Checkbox et revue des captures — 2026-11-29 07:30:01 (Europe/Paris)

- Sur le HEAD `7343635310cb2cd303dd03f95ff037307d71b72a`, CI [#46233658842](https://github.com/Nabouna32/Namesia/actions/runs/46233658842) et sécurité [#46233658837](https://github.com/Nabouna32/Namesia/actions/runs/46233658837) ont réussi ; Preview [#46233658834](https://github.com/Nabouna32/Namesia/actions/runs/46233658834) a échoué avec 13/14 scénarios Playwright réussis. L'unique échec concernait la fixture Checkbox autonome, et non le composant de production.
- L'Error Context et la capture d'échec montrent explicitement la page 404 Namesia. Cause racine : la route était sous `app/__tests__/`, dossier privé Next.js exclu du routage ; le drapeau de build ne pouvait pas rendre une route inexistante accessible.
- Correction intégrée dans la PR : nouvelle route `app/test-fixtures/material3/checkbox/page.tsx`, suppression de l'ancienne route privée, mise à jour du scénario Playwright et du contrat statique. La garde `MATERIAL3_TEST_FIXTURES` est conservée et activée uniquement pour les builds de PR. CI/Preview du nouveau HEAD attendues ; aucun succès de cette correction n'est encore revendiqué.
- L'artefact [15298948246](https://github.com/Nabouna32/Namesia/actions/runs/46233658834/artifacts/15298948246) a été téléchargé et inspecté. Checkbox focus montre la couche d'opacité sans anneau concurrent ; il ne montre pas le ripple non borné. Les captures InputChip et NavigationBar/NavigationRail montrent les surfaces de pression. FilterChip reste peu lisible à taille native. Les captures plein écran de pages mobiles placent la navigation fixe à son emplacement de viewport dans l'image pleine page ; ce rendu de capture ne prouve pas un décalage du flux. Les captures dédiées de bas de fiche montrent le retour catalogue aligné, sans décalage de ligne manifeste.
- Les fiches [Checkbox](design/material3/CHECKBOX.md) et [Mouvement/ripple](design/material3/MOTION-RIPPLE.md), ainsi que le [registre](design/material3-audit.json), consignent la cause, la correction, les preuves observées et les validations encore attendues. Les statuts restent partiels.
- Aucun merge ni déploiement de production.


## Validation Checkbox et amélioration des captures — 2026-11-29 07:41:14 (Europe/Paris)

- Sur le HEAD `1863a7a233151697b4c7d2e58b6d97148c552953`, CI [#46234314121](https://github.com/Nabouna32/Namesia/actions/runs/46234314121), sécurité [#46234314156](https://github.com/Nabouna32/Namesia/actions/runs/46234314156) et Preview [#46234314174](https://github.com/Nabouna32/Namesia/actions/runs/46234314174) réussies ; Playwright **14/14 sans retry**.
- Artefact [15299123407](https://github.com/Nabouna32/Namesia/actions/runs/46234314174/artifacts/15299123407) inspecté : la route de fixture fonctionne ; Checkbox checked/unchecked expose le ripple centré sur une cible de 48 × 48 px, disabled n'expose aucune couche. Le diamètre visible est d'environ 40 px, cohérent avec le rayon fixe 20 dp AndroidX. L'audit Checkbox reste partiel tant que les thèmes, viewports, timings et comparaison directe ne sont pas examinés.
- La revue des captures de fiche confirme le retour catalogue et son chevron alignés au bas de page, y compris à 320 px. Les images fullPage avaient un artefact de positionnement fixe : la NavigationBar apparaissait au milieu du document. Le protocole de capture masque désormais cette barre uniquement pendant la capture fullPage ; les captures viewport et bas de page conservent la navigation visible. Le nouveau HEAD doit valider ce protocole.
- Les documents Checkbox, Mouvement/ripple, registre JSON et état projet sont synchronisés. Aucun merge ni déploiement production.


## Ajustement du protocole de capture pleine page — 2026-11-29 07:45:04 (Europe/Paris)

- L'artefact [15298994617](https://github.com/Nabouna32/Namesia/actions/runs/46234632663/artifacts/15298994617) a été inspecté après le run réussi #46234632663. La NavigationBar était encore visible dans les captures fullPage malgré l'option screenshot style ; la première tentative n'a donc pas corrigé le problème visuel.
- Le helper Playwright utilise maintenant page.addStyleTag, vérifie la propriété calculée visibility:hidden, capture la page, puis retire la feuille dans finally. Les captures premier écran et bas de page restent inchangées.
- La CI/Preview du nouveau HEAD et l'inspection de son artefact sont nécessaires avant de déclarer les captures pleine page fiables. Aucun merge ni déploiement production.


## Renforcement du masquage de navigation dans les captures — 2026-11-29 07:48:02 (Europe/Paris)

- L'artefact [15299074716](https://github.com/Nabouna32/Namesia/actions/runs/46234913162/artifacts/15299074716) montre que la NavigationBar restait visible dans les captures pleine page malgré visibility:hidden et l'assertion de style calculé.
- Le helper de capture applique désormais display:none !important via une feuille temporaire, vérifie display:none, prend la capture puis retire la feuille dans finally. Les captures premier écran et bas de page restent inchangées.
- La CI/Preview du nouveau HEAD et l'inspection de l'artefact doivent confirmer le résultat. Aucun merge ni déploiement production.


## Correction typographique de l'état vide des favoris — 2026-11-29 07:51:08 (Europe/Paris)

- La capture mobile du parcours Favoris a révélé que le titre « Retrouvez vos favoris partout » héritait de la graisse native du navigateur : .emptyTitle ne définissait que margin. Le h2 pouvait donc utiliser la graisse UA 700, non conforme au rôle M3 attendu.
- La classe applique désormais explicitement les cinq propriétés du rôle Title Large et la couleur on-surface. Le contrat statique vérifie chacune des cinq propriétés.
- La fiche Typographie a été mise à jour. Validation CI/Preview et inspection de la nouvelle capture attendues ; aucun merge ni déploiement production.


## Validation des captures et du titre Favoris — 2026-11-29 07:53:51 (Europe/Paris)

- Sur le HEAD `df0d95d2dfe9722d6d2b69af88703913b5f7cf65`, CI [#46235357549](https://github.com/Nabouna32/Namesia/actions/runs/46235357549), sécurité [#46235357573](https://github.com/Nabouna32/Namesia/actions/runs/46235357573) et Preview [#46235357623](https://github.com/Nabouna32/Namesia/actions/runs/46235357623) réussies ; Playwright **14/14 sans retry**.
- Artefact [15299716296](https://github.com/Nabouna32/Namesia/actions/runs/46235357623/artifacts/15299716296) téléchargé et inspecté : la NavigationBar n'apparaît plus dans les captures fullPage ; elle reste visible dans les captures premier écran et bas de page. Le protocole est validé sur ce HEAD.
- La capture Favoris 320 px confirme le titre « Retrouvez vos favoris partout » désormais en Title Large (graisse 400, métriques explicites) au lieu de la graisse native h2. Les cinq propriétés sont couvertes par contrat.
- Les documents Typographie, Mouvement/ripple, registre JSON et état projet sont synchronisés. Les audits globaux restent partiels. Aucun merge ni déploiement production.


## Renforcement du contrat de sécurité de la fixture Checkbox — 2026-11-29 07:56:59 (Europe/Paris)

- Le contrat statique vérifie désormais les expressions exactes de configuration : Next.js n'intègre le drapeau que si la valeur de build vaut true ; le workflow Cloudflare ne passe true que pour l'événement pull_request et false pour tous les autres événements, notamment push sur main ; la route appelle notFound() si le drapeau n'est pas true.
- Cette protection empêche une modification future du workflow d'exposer accidentellement la fixture en production sans faire échouer le contrat.
- Sur le HEAD `21ab48a76f6c6c119ead29fa14b1b7557e3b85b9`, CI #46235778709, sécurité #46235778713 et Preview #46235778693 sont réussies ; Playwright 14/14 sans retry. Le contrat exact de désactivation est donc confirmé. Aucun merge ni déploiement production.


## Confirmation du contrat de sécurité Checkbox — 2026-11-29 08:00:14 (Europe/Paris)

- Sur le HEAD `21ab48a76f6c6c119ead29fa14b1b7557e3b85b9`, CI [#46235778709](https://github.com/Nabouna32/Namesia/actions/runs/46235778709), sécurité [#46235778713](https://github.com/Nabouna32/Namesia/actions/runs/46235778713) et Preview [#46235778693](https://github.com/Nabouna32/Namesia/actions/runs/46235778693) réussies ; Playwright **14/14 sans retry**.
- Le contrat statique vérifie les expressions exactes : true uniquement pour pull_request, false pour main et tous les autres événements, et notFound() si le drapeau est désactivé.
- Artefact [15299881424](https://github.com/Nabouna32/Namesia/actions/runs/46235778693/artifacts/15299881424) inspecté : NavigationBar absente des captures fullPage, navigation conservée dans les captures viewport ; titre Favoris en Title Large.
- Aucun merge ni déploiement production.


## Reprise de l'audit Material 3 — 2026-11-29 10:23:23 (Europe/Paris)

- PR [#420](https://github.com/Nabouna32/Namesia/pull/420), liée à l'issue [#418](https://github.com/Nabouna32/Namesia/issues/418), reste ouverte en brouillon. Aucun merge ni déploiement production.
- La branche présente plus de 700 commits et 106 fichiers modifiés. Ce volume est un risque de revue/maintenance avant fusion ; aucun rebase, squash de branche ou réécriture n'a été tenté. L'issue [#424](https://github.com/Nabouna32/Namesia/issues/424) demande un arbitrage humain sur le mode de fusion.
- SHA code/tests validé : `eb9bc9fc37a8447b617101faf54ce9ea07471652`. Vérifications [#46246540733](https://github.com/Nabouna32/Namesia/actions/runs/46246540733) : 258/258 tests réussis, audit, typage et build réussis. Sécurité [#46246540882](https://github.com/Nabouna32/Namesia/actions/runs/46246540882) réussie.
- SHA documentaire validé : `a8f6017268fa575b20472452d6ac0b526c15baf3`. Vérifications [#46246910641](https://github.com/Nabouna32/Namesia/actions/runs/46246910641) réussies ; sécurité [#46246910624](https://github.com/Nabouna32/Namesia/actions/runs/46246910624) réussie ; Preview [#46246910602](https://github.com/Nabouna32/Namesia/actions/runs/46246910602) réussie, Playwright 14/14 sans retry. Les étapes de déploiement production ont été ignorées.
- Artefact [15304780537](https://github.com/Nabouna32/Namesia/actions/runs/46246910602/artifacts/15304780537) téléchargé et inspecté. À 768 × 420 px, le lien « Voir les tendances 2025 » reste entièrement au-dessus de la NavigationBar ; indicateur compact 48 × 40 px. Les captures 320/600/1280 px et thème sombre confirment la lisibilité et la séparation rail/contenu. Le retour catalogue et son chevron restent alignés en bas de fiche.
- Le défaut de recouvrement découvert sur l'artefact précédent a été corrigé par des espacements compacts de page-main et une assertion Playwright de bounding box. Les tests vérifient également la couche de focus et reduced motion.
- Les sources AndroidX épinglées couvrent 68 fichiers. FastSpatial (damping 0,9 / stiffness 1400) pilote la largeur ; DefaultEffects (damping 1,0 / stiffness 1600) pilote l'alpha et les couleurs. L'adaptation CSS linear() est documentée comme approximation qui ne conserve pas toute la vitesse du spring lors d'interruptions.
- NavigationBar et NavigationRail restent `non-audité` ; Mouvement/ripple et adaptive-layout restent `partiel`. Les captures statiques ne prouvent pas la trajectoire complète du ripple ni l'équivalence temporelle des springs. Prochaine preuve : séquence temporelle, interruptions répétées, matrice des états et thèmes.
- L'issue [#423](https://github.com/Nabouna32/Namesia/issues/423), qui clarifiait l'autorisation des outils d'inspection d'artefacts disponibles, est clôturée ; ses constats et la clarification d'usage sont conservés dans le fil.
- Le présent commit actualise uniquement ce statut ; la CI sur son SHA exact est requise avant toute fusion.
- Aucun test, build ou contrôle local n'a été utilisé comme preuve ; seule la CI GitHub Actions valide les SHA cités ci-dessus.


## Arbitrage de fidélité typographique — 29 novembre 2026

- Benjamin a explicitement validé l'option A de l'issue [#422](https://github.com/Nabouna32/Namesia/issues/422) : fidélité Material 3 stricte, sans emphase italique/colorée ajoutée aux titres.
- La règle globale `h1 em, h2 em` neutralise maintenant l'italique natif, rétablit l'héritage de couleur et de graisse du rôle typographique et n'ajoute plus de couleur primaire ni de graisse 500.
- Le contrat de test verrouille ces trois propriétés. La fiche Typographie documente la décision et sa portée.
- Validation CI/Preview du nouveau SHA requise ; aucun merge ni déploiement production.


## Cadrage Material 3 standard — 29 novembre 2026

- La cible de la PR #420 est **Material 3 standard**, avec AndroidX Compose Material 3 1.5.0 épinglé comme contrat d'implémentation vérifiable.
- La fidélité visuelle est un critère d'exécution, pas une variante distincte nommée « Pixel Fidelity ». Les références Pixel peuvent compléter le contrôle visuel lorsqu'elles sont identifiées et sourcées ; elles ne remplacent pas le contrat AndroidX.
- **Material 3 Expressive est reporté** à une étude ultérieure comme option distincte, avec son propre arbitrage, son périmètre, ses tokens, ses composants et ses preuves. Aucun choix Expressive n'entre dans le socle standard de cette PR.
- Référentiel canonique : [MATERIAL-3-AUDIT.md](design/MATERIAL-3-AUDIT.md), section « Périmètre de fidélité de la PR #420 ».


## Validation du cadrage Material 3 standard — 29 novembre 2026

- Le cadrage « Material 3 standard maintenant ; Material 3 Expressive étudié séparément plus tard » est consigné dans le référentiel d'audit et dans la section précédente de cet état du projet.
- HEAD de cadrage : `7618b6f4904c9477987c2f9f04df73404f64b270`.
- Vérifications [#46284466730](https://github.com/Nabouna32/Namesia/actions/runs/46284466730) : 258/258 tests réussis, audit de production et audit complet réussis, TypeScript et build réussis. La première tentative a rencontré un HTTP 503 temporaire sur la source Google Chromium Google Blue ; la relance du job a réussi.
- Sécurité [#46284466807](https://github.com/Nabouna32/Namesia/actions/runs/46284466807) : réussie.
- Preview [#46284466754](https://github.com/Nabouna32/Namesia/actions/runs/46284466754) : build Cloudflare et vérification de Preview réussis ; Playwright 15/15 sans retry. Les étapes de déploiement et de vérification production ont été ignorées.
- Artefact diagnostique [15320055472](https://github.com/Nabouna32/Namesia/actions/runs/46284466754/artifacts/15320055472) téléchargé et inspecté sur ses captures représentatives avec Python ; les constats sont consignés dans les audits Button, NavigationBar, NavigationRail et Adaptive Layout.
- La PR reste en brouillon. Aucun merge ni déploiement production.
- Ce commit documentaire doit recevoir sa propre CI sur le SHA exact avant toute fusion.


## Revue visuelle Playwright et correction responsive — 29 novembre 2026

- Artefact [15320055472](https://github.com/Nabouna32/Namesia/actions/runs/46284466754/artifacts/15320055472), HEAD de code `7618b6f4904c9477987c2f9f04df73404f64b270`, téléchargé et extrait ; 191 fichiers présents. Les captures représentatives accueil, catalogue, fiche, comparateur, NavigationBar et NavigationRail ont été inspectées.
- Défaut confirmé à 320 × 740 px : le libellé du bouton « Se connecter pour enregistrer » dépasse de la surface du bouton et est coupé par la carte de la fiche. Le test de débordement global ne le détectait pas, car le clipping de la carte empêche le document de déborder.
- Le retour au catalogue en bas de fiche n'a pas de décalage de baseline : l'icône et le libellé sont alignés à moins de 2 px selon l'assertion Playwright. Le retrait horizontal est le padding AndroidX attendu pour un TextButton avec icône (12 dp au début, 16 dp à la fin) ; il est conservé.
- Correction engagée : contenu des boutons autorisé à revenir à la ligne sous contrainte, largeur maximale limitée à l'espace disponible, conteneur Favoris réductible et assertion Playwright dédiée à 320 px ainsi qu'aux autres largeurs de fiche.
- Commits de code et test : `69942a54b9bd7bc23aa07a667b077ac2b7a7684f`, `2a2b51048325de39040afcb3a08c42e6d4b9161e`, `658bf6ee80e08f76c65b7314672c5b3a36797897`, `86063100a65cabf2b6c7505dc424770ffbe0e7a5`.
- Les captures de l'artefact antérieur ne valident pas la correction. La CI et le nouvel artefact du HEAD courant doivent confirmer le résultat.

## Revue visuelle responsive — 29 novembre 2026

- PR [#420](https://github.com/Nabouna32/Namesia/pull/420) : correction du bouton de connexion dans la fiche à 320 px confirmée visuellement sur l'artefact [15319836982](https://github.com/Nabouna32/Namesia/actions/runs/46285351183/artifacts/15319836982), produit sur le HEAD `b760797ed7934e81aba3159ce58555eb680c7689`.
- La capture `fiche-alice-mobile-etroit-premier-ecran.png` montre le libellé sur deux lignes, entièrement contenu dans le bouton et la fiche. La capture bas de page confirme le retour catalogue sans décalage vertical manifeste.
- `navigation-bar-favoris-ripple-pressed.png` et `navigation-rail-comparer-ripple-pressed.png` montrent une indication pressée visible ; `navigation-bar-landscape-compact.png` confirme le rendu horizontal compact à 768 × 420 px. Les captures statiques ne valident pas les timings ni les interruptions du ripple/spring. NavigationBar et NavigationRail restent `non-audité` ; la fondation ripple et l'adaptation restent `partiel`.
- Vérifications [#46285351133](https://github.com/Nabouna32/Namesia/actions/runs/46285351133) et sécurité [#46285351119](https://github.com/Nabouna32/Namesia/actions/runs/46285351119) réussies sur ce HEAD ; Preview [#46285351183](https://github.com/Nabouna32/Namesia/actions/runs/46285351183) réussie, Playwright **15/15 sans retry**. Build Cloudflare et contrôle HTTP Preview réussis. Les étapes de production ont été ignorées.
- Aucun merge ni déploiement de production. L'issue [#424](https://github.com/Nabouna32/Namesia/issues/424) reste l'arbitrage humain ouvert sur l'historique de la PR ; aucune réécriture de branche n'a été tentée.



## Recomposition de l'action Favoris — 29 novembre 2026

- Le CTA « Se connecter pour enregistrer » dans la fiche a été supprimé : il occupait trop de place et transformait une action secondaire en appel à l'inscription permanent.
- Les captures 320 px ont révélé un placeholder de recherche tronqué ; la recherche compacte de l'accueil affiche désormais « Rechercher » et le catalogue « Rechercher un prénom ». L'état vide Favoris est raccourci et distingue clairement la connexion, la création de compte et l'accès public sans compte.
- L'état désactivé des IconButton/IconToggleButton suit désormais la couleur de contenu héritée à 38 % d'opacité, même lorsque le toggle est sélectionné ; le token est centralisé et sourcé dans `StandardIconButtonTokens.DisabledOpacity`.
- Sans session, le visiteur voit un cœur seul dans un `IconButton`. Le clic affiche une Snackbar Material 3 : « Connectez-vous pour enregistrer ce prénom dans vos favoris. », avec l'action « Se connecter ». L'URL de retour conserve le chemin et les paramètres de la fiche.
- Avec une session, le cœur devient un vrai `IconToggleButton` AndroidX standard : état `aria-pressed`, icône pleine/contour, couleur Primary sélectionnée et mutation Supabase. L'API Expressive n'est pas utilisée.
- Le composant partagé `IconToggleButton` est ajouté, sourcé dans AndroidX 1.5.0 (`IconButton.kt`, `IconButtonDefaults.kt`, `IconButtonTokens.kt`) et indexé dans le registre d'audit. Les fiches IconButton, IconToggleButton, Snackbar et la bibliothèque M3 sont actualisées.
- La Snackbar est temporaire (10 secondes avec une action, 4 secondes sans action) et positionnée au-dessus de la NavigationBar sur compact ; sur medium/expanded, elle est centrée dans la zone de contenu. Cette gestion reste locale au parcours Favoris : aucun hôte Snackbar global n'est inventé.
- Contrats statiques et scénario Playwright mis à jour : cible 48 px, glyphe 24 px, message et action de connexion, conservation du retour. **Validation CI/Preview et inspection des nouvelles captures en attente sur le HEAD courant.**
- La page Compte ne montre plus les limites SMTP, les adresses de test, le fournisseur d'authentification ni les informations d'environnement Preview. Les parcours d'inscription et de récupération composent une Card outlined et des champs OutlinedTextField. Sur tablette et desktop, le titre et la carte sont centrés dans une colonne de 560 px maximum, mesurée dans la zone de contenu après déduction du rail ; sur mobile, la colonne utilise la largeur disponible. La délivrabilité des e-mails externes reste un sujet d'exploitation suivi dans [#402](https://github.com/Nabouna32/Namesia/issues/402), sans exposer cette dette technique aux visiteurs.
- Le guide [Composants et interactions](design/COMPONENTS-AND-INTERACTIONS.md) fixe la hiérarchie des parcours Compte, l’ordre des champs et actions, et la règle de ne jamais exposer de détails d’architecture aux visiteurs. Le contrat permanent de conception et de fidélité Material 3 est suivi dans [#428](https://github.com/Nabouna32/Namesia/issues/428) ; l’inventaire initial des éléments non-M3 est tenu dans [la bibliothèque de composants](design/COMPONENTS.md). L'interface reste active comme demandé ; la délivrabilité externe demeure suivie dans [#402](https://github.com/Nabouna32/Namesia/issues/402). Le hook Auth qui rend le réglage d'inscription opposable aux appels directs reste à activer via [#427](https://github.com/Nabouna32/Namesia/issues/427).
- Aucun merge ni déploiement de production.


## Validation du parcours Favoris et de la microcopy — 29 novembre 2026

- HEAD validé : `3ca279fe8a6cf0e449bc51fbbdc1ea4f858b9e61`.
- Vérifications [#46304635546](https://github.com/Nabouna32/Namesia/actions/runs/46304635546) : audit production, audit complet, tests, TypeScript et build réussis.
- Sécurité [#46304635541](https://github.com/Nabouna32/Namesia/actions/runs/46304635541) : réussie.
- Preview [#46304635566](https://github.com/Nabouna32/Namesia/actions/runs/46304635566) : build Cloudflare, contrôle HTTP, Playwright **15/15** et publication de l'URL réussis. Les étapes de production ont été ignorées.
- Artefact [15327328258](https://github.com/Nabouna32/Namesia/actions/runs/46304635566/artifacts/15327328258), 192 fichiers, inspecté : cœur seul + Snackbar à 320 px, recherche compacte et catalogue sans texte tronqué, état vide Favoris simplifié, captures claires/sombres et desktop.
- L'état sélectionné authentifié d'IconToggleButton, les parcours de compte (confirmation et récupération e-mail non validées de bout en bout sur Preview), le timing de Snackbar et la matrice complète des états restent partiels/non audités.
- PR #420 conservée en brouillon. Aucun merge ni déploiement de production.



## Reprise de la PR #426 — 30 novembre 2026

- PR [#426 — Finaliser l’identité Namesia et harmoniser l’interface Material 3](https://github.com/Nabouna32/Namesia/pull/426), branche `feat/issue-425-identite-n-en-ruban`, ouverte et non fusionnée. HEAD inspecté avant les corrections du shell : `a41a4e324cd86c8bdcd616baaca91e1e3d1676a7`.
- La PR comptait 384 commits et 99 fichiers modifiés avant les corrections décrites ci-dessous. L'arbitrage de stratégie de fusion est suivi dans l'issue [#429](https://github.com/Nabouna32/Namesia/issues/429) ; aucun merge, rebase ou réécriture de branche n'est effectué sans autorisation.
- L'artefact Preview [15415310047](https://github.com/Nabouna32/Namesia/actions/runs/46495369025/artifacts/15415310047), produit sur le HEAD ci-dessus, a été téléchargé, extrait avec Python et inventorié : 202 captures PNG. Une planche-contact de 11 captures et les vues pleine résolution de l'accueil, du compte, des favoris, des tendances et de l'accès Admin ont été examinées.
- Constat visuel confirmé : sur medium/expanded, le header était décalé de 80 px tandis que le rail remontait au sommet de la fenêtre, laissant une zone vide de 80 × 64 px en haut à gauche. Les captures de l'accueil, du compte, des favoris, des tendances et de l'administration ne montrent pas de débordement horizontal manifeste. Les pages Compte et Favoris ont une composition centrée et cohérente ; le classement Tendances reste dense mais lisible sur bureau et s'allonge naturellement sur mobile.
- Correction engagée dans cette PR : le TopAppBar s'étend sur toute la largeur ; le NavigationRail commence sous la barre de 64 px et conserve son décalage de contenu de 80 px. Le choix de shell est documenté dans [Navigation et responsive](design/NAVIGATION-AND-RESPONSIVE.md). Un test Playwright vérifie les géométries sur medium, tablette, expanded, desktop, mobile et paysage compact.
- La correction CSS, le test E2E et la documentation sont poussés sur la branche. **La CI du nouveau HEAD reste à confirmer** ; les 22 tests Playwright, l'audit, le build et la sécurité précédemment réussis sur le SHA antérieur ne valident pas ces nouveaux commits.
- Le contrat permanent reste suivi dans l'issue [#428](https://github.com/Nabouna32/Namesia/issues/428). Ripple, animations et plusieurs composants restent partiels/non audités ; une CI verte ne suffira pas à les déclarer conformes.
- L'issue [#418](https://github.com/Nabouna32/Namesia/issues/418) reste ouverte comme audit visuel itératif. Les prochaines priorités sont l'inspection des vues fiche/catalogue/comparateur en clair/sombre et la poursuite des preuves de mouvement, d'accessibilité et de responsive. Aucune refonte générale ni changement de promesse produit n'est engagé.


## PR #436 — Springs AndroidX de la navigation — 1er décembre 2026

- PR [#436 — Aligner les animations de navigation sur les ressorts AndroidX](https://github.com/Nabouna32/Namesia/pull/436), branche `audit/material3-navigation-springs`, issue de suivi [#418](https://github.com/Nabouna32/Namesia/issues/418), fusionnée dans `main` le 1er décembre 2026 au commit `4d55c553c8fc38cbf1607d11598da22a4087fc08`.
- Le moteur partagé `useMotionSpring` pilote maintenant les destinations NavigationBar/NavigationRail : FastSpatial pour la progression de l'indicateur, DefaultEffects pour son alpha et les couleurs. Le wrapper du ripple reste fixe ; les courbes CSS échantillonnées sont supprimées.
- Commit validé : `3699107370f1e405b4f02a4786379692d0832b9f`. Vérifications [#46600475504](https://github.com/Nabouna32/Namesia/actions/runs/46600475504) réussies : audits de dépendances, 277 tests de contrats, TypeScript et build.
- Preview [#46600475522](https://github.com/Nabouna32/Namesia/actions/runs/46600475522) réussie : build Cloudflare, contrôle HTTP et Playwright **23/23**. Les deux tests de captures diagnostiques sont ignorés sur le run ordinaire, car le label a été retiré.
- Le passage diagnostique ponctuel [#46600007837](https://github.com/Nabouna32/Namesia/actions/runs/46600007837) a publié [l'artefact 15463541259](https://github.com/Nabouna32/Namesia/actions/runs/46600007837/artifacts/15463541259) (214 fichiers). Il correspond au même code applicatif, avant une correction de sérialisation d'une assertion de couleur uniquement ; le scénario de ressort avait déjà réussi. Les images de cet artefact ne sont pas déclarées inspectées visuellement.
- Le label `diagnostic-playwright` a été retiré après ce passage. Les builds suivants ne produisent donc pas ces captures.
- La CI de `main` [#46602023511](https://github.com/Nabouna32/Namesia/actions/runs/46602023511) et le déploiement Cloudflare [#46602023454](https://github.com/Nabouna32/Namesia/actions/runs/46602023454) sont réussis ; le Worker et les contrôles post-déploiement sont confirmés. Sur le SHA final de la PR, Playwright a validé 23/23 sans retry. L'artefact diagnostique [15463541259](https://github.com/Nabouna32/Namesia/actions/runs/46600007837/artifacts/15463541259) n'a pas été inspecté visuellement depuis cet environnement. Les statuts NavigationBar/NavigationRail restent `non-audité` et la fondation Mouvement/ripple reste `partiel`. La revue visuelle TextField est terminée et sa PR #437 est fusionnée ; la preuve temporelle complète du ripple reste à traiter dans la PR #438.

## PR #437 — Mouvements AndroidX du TextField — 1er décembre 2026

- PR [#437 — Aligner les mouvements de TextField sur AndroidX](https://github.com/Nabouna32/Namesia/pull/437), branche `audit/textfield-androidx-motion`, liée à l'audit permanent [#418](https://github.com/Nabouna32/Namesia/issues/418). **Fusionnée** dans `main` par le commit `724e21f31135589f566c26096cf8d50694e18769`.
- SHA de code validé : `b210a454bda5b723f825c9c182b2828d45d03a49`. CI 277/277 tests, audit production/complet, sources AndroidX, TypeScript et build réussis ; Preview 23 tests Playwright réussis ; diagnostic 25/25 et artefact [15477633578](https://github.com/Nabouna32/Namesia/actions/runs/46630082409/artifacts/15477633578) inspecté (cinq captures).
- Le Filled TextField suit maintenant la hauteur interpolée du label : padding supérieur 32 → 24 px et inférieur 0 → 8 px. Les assertions E2E vérifient la relation pendant le ressort et à sa cible.
- Le commit de fusion a passé CI [#46631425279](https://github.com/Nabouna32/Namesia/actions/runs/46631425279), **277/277 tests**, audits, TypeScript et build. Le déploiement production [#46631425291](https://github.com/Nabouna32/Namesia/actions/runs/46631425291) a réussi, y compris les vérifications publiques et la frontière administrateur : GET sans session 401, POST sans Origin 403, POST avec Origin sans session 401.
- Cloudflare Worker `namesia` : dernier déploiement vérifié `d3d6b60a-ccdd-4649-89ed-ca8bafc0bb8b`, version `9ce7582e-73ed-48fb-b27c-5a98b85d4735` affectée à 100 %. Aucun déploiement manuel effectué.

## PR #438 — Cycle de vie des ripples simultanés — 1er décembre 2026

- PR [#438 — Terminer les ripples existants lors d'une nouvelle pression](https://github.com/Nabouna32/Namesia/pull/438), branche `audit/androidx-ripple-lifecycle`, liée à l'issue [#418](https://github.com/Nabouna32/Namesia/issues/418), **fusionnée** dans `main` au commit `cd430945a0ce3e032ce55e7398ccb09c1a301080`.
- SHA de code audité et capturé : `69305bd447040354851d9900f8ab96a99c9f0ce8`. AndroidX `CommonRipple.addRipple()` termine toutes les animations existantes avant d'ajouter une nouvelle pression ; Namesia termine désormais les ondes existantes sans les supprimer brutalement et accepte les pointeurs secondaires.
- CI sur le code audité [#46632687586](https://github.com/Nabouna32/Namesia/actions/runs/46632687586) : **277/277 tests**. Preview [#46632687530](https://github.com/Nabouna32/Namesia/actions/runs/46632687530) : **26/26 Playwright**. L'artefact [15480231051](https://github.com/Nabouna32/Namesia/actions/runs/46632687530/artifacts/15480231051) a été extrait et les captures de phases simultanées inspectées ; les images restent des instantanés et ne démontrent pas la trajectoire temporelle complète, l'alpha ou l'équivalence physique avec Compose.
- CI de fusion [#46722566317](https://github.com/Nabouna32/Namesia/actions/runs/46722566317) et déploiement de production [#46722566337](https://github.com/Nabouna32/Namesia/actions/runs/46722566337) réussis sur le commit de fusion exact. Aucun test ni build local n'a été exécuté.
- La fondation Mouvement/ripple reste partielle jusqu'à la comparaison des trajectoires temporelles, de l'alpha, du clipping et des interruptions rapides.

## PR #439 — Mise à jour Wrangler — 1er décembre 2026

- PR [#439 — Wrangler 4.166.0 vers 4.167.0](https://github.com/Nabouna32/Namesia/pull/439) fusionnée dans `main` au commit `0a57aa668f3137ba465c853060014d73aab15fac`.
- La mise à jour du manifeste et du lockfile aligne Wrangler, Miniflare, Workers Utils et Workerd sur les versions compatibles publiées avec Wrangler 4.167.0. Les notes de version ont été examinées ; aucun changement applicatif n'a été introduit.
- CI de vérification [#46722840929](https://github.com/Nabouna32/Namesia/actions/runs/46722840929) et déploiement Cloudflare [#46722840930](https://github.com/Nabouna32/Namesia/actions/runs/46722840930) réussis sur le SHA exact.

## PR #442 — Fondation Material 3 : formes

- PR [#442 — Compléter l’échelle des formes AndroidX](https://github.com/Nabouna32/Namesia/pull/442) fusionnée dans `main` au commit `9cb2fa3b20ac227d67710f782547d5aa62dc8971`.
- Code audité : `74b1f27263f92ce7a4b7a3c527c3baec70508741` ; HEAD final de PR : `9b37e720cda37ec8a29f7a42c4ada75cef7f7c4f` (dernier commit documentaire). CI [#46725824016](https://github.com/Nabouna32/Namesia/actions/runs/46725824016) : 277/277 tests, 78 sources AndroidX, audits, TypeScript et build réussis.
- Preview [#46725823634](https://github.com/Nabouna32/Namesia/actions/runs/46725823634) : contrôle HTTP et Open Graph réussis, 24 tests Playwright réussis ; deux diagnostics ignorés faute de label. Aucune capture inspectée ; la fondation reste partielle.
- CI de fusion [#46726434801](https://github.com/Nabouna32/Namesia/actions/runs/46726434801) et déploiement de production [#46726434845](https://github.com/Nabouna32/Namesia/actions/runs/46726434845) réussis. Worker `namesia` version 108 à 100 %.

## PR #443 — Mise à jour OpenNext, glob et minimatch

- PR [#443](https://github.com/Nabouna32/Namesia/pull/443) fusionnée dans `main` au commit `806d955688c874e502b1eb8187610a30254972ef` : `@opennextjs/cloudflare` 1.20.19, `@opennextjs/aws` 4.2.1, `glob` 14.0.7 et `minimatch` 11.0.10.
- CI [#46727196167](https://github.com/Nabouna32/Namesia/actions/runs/46727196167) : 277/277 tests, audits npm au seuil high, TypeScript et build réussis. Preview [#46727196252](https://github.com/Nabouna32/Namesia/actions/runs/46727196252) : Worker [pr-443-namesia.nabouna.workers.dev](https://pr-443-namesia.nabouna.workers.dev), contrôles HTTP/Open Graph réussis, 24 tests Playwright réussis ; deux diagnostics ignorés faute de label.
- CI de fusion [#46727876849](https://github.com/Nabouna32/Namesia/actions/runs/46727876849) et déploiement production [#46727876859](https://github.com/Nabouna32/Namesia/actions/runs/46727876859) réussis. Worker `namesia` version 109 à 100 %. Les PR Dependabot #440 et #441 ont été fermées comme doublons après vérification de l'identité de leurs deux fichiers de dépendances.

## Fondation Material 3 — Formes

- Les sources AndroidX épinglées `Shapes.kt`, `ShapeTokens.kt` et `ShapeKeyTokens.kt` sont désormais contrôlées ensemble. L'échelle CSS couvre none 0, extra-small 4, small 8, medium 12, large 16, large-increased 20, extra-large 28, extra-large-increased 32, extra-extra-large 48 px et full/pill.
- Les coins nuls du Filled TextField, du ListItem et des conteneurs NavigationBar/NavigationRail sont exprimés par `corner-none`. Le rayon 2 px du Checkbox reste l'exception composant source-vérifiée.
- CI [#46724505646](https://github.com/Nabouna32/Namesia/actions/runs/46724505646) validée sur le SHA de code `74b1f27263f92ce7a4b7a3c527c3baec70508741` : 277/277 tests, 78 sources AndroidX, audits, TypeScript et build réussis. Preview [#46724505493](https://github.com/Nabouna32/Namesia/actions/runs/46724505493) validée : Worker [pr-442-namesia.nabouna.workers.dev](https://pr-442-namesia.nabouna.workers.dev), contrôle HTTP réussi, 24 tests Playwright réussis et deux tests de captures diagnostiques ignorés faute de label. Aucune capture n'a été inspectée ; le statut reste **partiel** jusqu'à la revue visuelle. Fiche canonique : [SHAPES.md](design/material3/SHAPES.md).

## Correctifs de sécurité — terser et ws

- La PR #444 est fusionnée dans `main` au commit `2255851e1f2eb6c91f583ba41aa37f1683334c65`. Les vérifications [#46728988069](https://github.com/Nabouna32/Namesia/actions/runs/46728988069) et la Preview [#46728988924](https://github.com/Nabouna32/Namesia/actions/runs/46728988924) sont réussies sur le SHA de la PR ; la vérification [#46752147815](https://github.com/Nabouna32/Namesia/actions/runs/46752147815) et le déploiement de production [#46752147869](https://github.com/Nabouna32/Namesia/actions/runs/46752147869) sont également réussis sur le commit de fusion.
- Les overrides exacts `terser@5.51.3` et `ws@8.23.0` restent actifs dans `package.json` et les versions sont confirmées dans le lockfile. La résolution des dépendances est corrigée dans le graphe installé, mais l'état de clôture des alertes GitHub n'a pas encore pu être vérifié ; elles ne sont donc pas déclarées résolues.
- Les runs Dependabot [#46727924719](https://github.com/Nabouna32/Namesia/actions/runs/46727924719) et [#46727925285](https://github.com/Nabouna32/Namesia/actions/runs/46727925285) ont confirmé que les versions parentes actuelles imposent encore les versions vulnérables. Les chemins alternatifs proposés rétrogradent OpenNext vers `0.2.1` ou `0.5.6`, ce qui est rejeté.
- Le retrait des correctifs est suivi dans [l'issue #447](https://github.com/Nabouna32/Namesia/issues/447). Ne les retirer qu'après publication d'une chaîne stable compatible, régénération du lockfile, CI/Preview et confirmation de fermeture des alertes.
- Les PR #445 et #446 ont été fermées sans fusion : #445 contenait un arbre Git incomplet qui transformait presque tout le dépôt en suppressions ; #446 proposait un regroupement interdit par le contrat Dependabot déjà testé.


## PR #449 — mesure temporelle du ripple — 2 décembre 2026

- La PR [#449 — Mesurer la trajectoire temporelle du ripple](https://github.com/Nabouna32/Namesia/pull/449) est fusionnée dans `main` au commit `11ba8809be4776772f37fb378424d284157b284b`.
- La CI [#46855446638](https://github.com/Nabouna32/Namesia/actions/runs/46855446638) et la Preview Cloudflare [#46855446645](https://github.com/Nabouna32/Namesia/actions/runs/46855446645) ont réussi sur le SHA de PR `e93f25d845705b4745583bac0e20f68f8b740d41`. Le scénario Playwright mesure le centre, le rayon, l'alpha, le relâchement précoce, la disparition et le clipping de FilterChip.
- La CI post-fusion et le déploiement de production sur le commit `11ba8809be4776772f37fb378424d284157b284b` restent à confirmer. La fondation Mouvement/ripple conserve son statut `partiel`.
