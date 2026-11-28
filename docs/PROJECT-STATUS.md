# État du projet — Namesia

- **Statut :** PRÉ-LANCEMENT / DÉVELOPPEMENT
- **Version :** 3.5
- **Mis à jour le :** 2026-11-28 16:49:01 (Europe/Paris)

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
  - Lots déjà réalisés : sémantique des chevrons internes et flèches externes vérifiées ; fiche en medium sur une colonne ; grille symbolique auto-adaptative ; états vides des favoris, surfaces de fiche et compte composés avec `Card` outlined ; comparateur simplifié et styles isolés dans `NameComparator.module.css` ; filtres du catalogue composés avec `Card` et isolés dans `NameSearch.module.css` ; barre supérieure medium rééquilibrée pour préserver l'action de compte ; suppression de la métadonnée « Lettre X » redondante sur la fiche et le comparateur ; conteneur de recherche du hero composé avec `Card` outlined et styles de composition isolés dans `app/home.module.css`.
  - La CI est verte sur le HEAD `1bff71ba9b8e71ab17a502d62352a3eeca24f3c9` (run [#46143082329](https://github.com/Nabouna32/Namesia/actions/runs/46143082329)) et la Preview Cloudflare avec contrôles Playwright est verte sur ce même SHA (run [#46143082342](https://github.com/Nabouna32/Namesia/actions/runs/46143082342)). L'artefact de diagnostics `diagnostics-playwright-pr-420` est disponible ; les captures nécessitent encore une revue visuelle explicite, car la réussite Playwright ne valide pas à elle seule la qualité de composition.
  - La PR #421 (Wrangler 4.164.0 → 4.166.0) a été fusionnée dans `main` au commit `2f2ff66daab702fe4fefd1bd33c6e60d69853322`. Cette mise à jour a été intégrée à la branche de la PR #420 par le commit de synchronisation `4b6788b91cf530f8178cdbefada15da3796c02c5`, avec `main` comme second parent ; la branche n'est plus en retard sur `main`. Le lot de composition du hero a ensuite été ajouté au commit `1d2bd041ba3995d946f51be8c20c1e1066974aec`, puis son contrat de test corrigé dans `cebec6ac09be9aec391717022d08a5328970ac3b`. La CI est verte sur ce HEAD (run [#46158565553](https://github.com/Nabouna32/Namesia/actions/runs/46158565553)) ; la Preview Cloudflare et les cinq parcours Playwright sont également verts (run [#46158565548](https://github.com/Nabouna32/Namesia/actions/runs/46158565548)). Les 77 fichiers de diagnostic sont disponibles dans l’artefact [diagnostics-playwright-pr-420](https://github.com/Nabouna32/Namesia/actions/runs/46158565548/artifacts/15268906753). La revue visuelle des 77 captures Playwright a confirmé un défaut sur le lien de retour en bas de fiche : l'icône et le libellé apparaissent sur deux lignes malgré le contrôle géométrique initialement vert. Le correctif renforce le slot de contenu partagé de `Button` et le test Playwright pour vérifier explicitement une ligne horizontale unique. La CI et la Preview doivent être relancées sur le nouveau HEAD ; aucune production n'a été déployée.
- Les issues #406, #408, #411 et #413 sont clôturées.
- L'issue [#402](https://github.com/Nabouna32/Namesia/issues/402) reste ouverte pour la configuration du SMTP transactionnel après acquisition d'un domaine.
- L'issue [#404](https://github.com/Nabouna32/Namesia/issues/404) reste ouverte pour la suppression du compte et la gestion complète des données personnelles.
- L'issue [#405](https://github.com/Nabouna32/Namesia/issues/405) attend l'arbitrage sur l'activation et la rétention de l'historique.

## Règles d'exploitation

- Une seule PR de travail ouverte à la fois.
- Vérifications, tests, type-check et build exclusivement via GitHub Actions ; aucun contrôle local.
- Ne pas annoncer une vérification réussie avant le résultat CI correspondant.
- Ne jamais fusionner ni déployer avant validation de la CI et des prérequis de mise en service.
