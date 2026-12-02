# ADR-0056 — Mesure agrégée et privée de la recherche

- **Statut :** active
- **Version :** 1.4
- **Décision prise le :** 2026-12-02 14:43:45 (Europe/Paris)
- **Mis à jour le :** 2026-12-02 15:07:11 (Europe/Paris)
- **Décideur :** décision technique autonome dans le cadre de la mission déléguée par le propriétaire

## Contexte

La vision produit prévoit de mesurer la qualité de la recherche pour repérer les recherches sans résultat, les clics vers les fiches et les reformulations. Cette mesure ne doit pas transformer Namesia en outil de suivi des visiteurs : les pages vues, les parcours individuels, les profils d'usage et la collecte des termes de recherche sont exclus.

## Options examinées

1. Ne mesurer aucune interaction : confidentialité maximale, mais aucune donnée pour identifier les lacunes du catalogue.
2. Enregistrer les requêtes, comptes, sessions ou identifiants pseudonymes : mesure plus précise, mais collecte disproportionnée et contraire aux principes de Namesia.
3. Enregistrer uniquement des compteurs quotidiens par type d'événement, sans valeur de recherche ni identifiant : mesure moins détaillée, mais suffisante pour repérer les problèmes de couverture.

## Décision

L'option 3 est retenue.

- Le navigateur envoie uniquement un type d'événement après 500 ms sans modification de la recherche, depuis la page complète du catalogue et uniquement sur l'origine de production.
- Les événements sont limités à `search_performed`, `search_zero_results`, `search_result_clicked` et `search_reformulated`.
- Aucun terme saisi, slug cliqué, identifiant utilisateur, adresse IP, cookie, session, référent ou URL consultée n'est transmis ou stocké dans la table de mesure.
- Le navigateur omet les cookies et le référent. L'API vérifie l'origine canonique, borne le corps et transmet explicitement l'en-tête `Origin` à Supabase.
- Le Worker applique avant Supabase le binding Rate Limiting natif de Cloudflare à clé constante `search-metrics` (120 événements par 60 secondes et par localisation), sans identifier les visiteurs.
- PostgreSQL conserve dans `private.search_metrics_daily` uniquement quatre compteurs par jour UTC, plafonnés à un million par type. RLS interdit tout accès direct à la table ; les mutations passent par une fonction privée contrôlée par l'origine et la lecture est réservée aux administrateurs.
- Un compteur privé global `private.search_metrics_rate_limit` limite tous les appels, y compris les appels directs à la RPC publique, à 300 événements par minute. Il ne conserve que la minute UTC et un nombre, sans identifiant individuel.
- Les statistiques affichent des volumes, pas un taux de conversion : les clics ne sont pas reliés à une recherche individuelle.

## Conséquences

- Les indicateurs permettent de repérer les jours avec beaucoup de recherches sans résultat et les reformulations, sans révéler ce que les visiteurs ont recherché.
- Les compteurs restent approximatifs : la limite Cloudflare est appliquée séparément par localisation et peut être dépassée ; un client HTTP direct peut aussi falsifier l'en-tête `Origin`. Le plafond SQL global borne tous les appels à 300 par minute, mais un client peut encore influencer les chiffres dans cette enveloppe. Aucun mécanisme de suivi individuel ou de déduplication inter-pages n'est ajouté.
- Une limite stricte mondiale directement au niveau du Worker exigerait un Durable Object ; le plafond SQL global borne déjà tous les appels, y compris directs, sans ajouter cette ressource ni de données individuelles.
- La limite Cloudflare ne s'applique qu'aux requêtes qui traversent le Worker Namesia. Les appels directs à la RPC publique contournent ce binding, mais restent soumis au plafond PostgreSQL global de 300 événements par minute. Les chiffres peuvent encore être influencés dans cette enveloppe ; ils restent qualitatifs, pas antifraude.
- Le stockage est limité à quatre lignes par jour ; les données ne contiennent aucun identifiant personnel.
- Toute évolution vers la conservation des termes, des sessions, des adresses IP ou des parcours nécessite une nouvelle décision explicite et un examen de confidentialité.

## Réexamen

Réexaminer cette décision si les indicateurs agrégés ne permettent plus d'identifier les lacunes de recherche. Ne pas augmenter la granularité par défaut.