# Audit des données — HANLAN BÉNIN

Document d'audit demandé à la partie 39. **Aucune entité n'a été créée ni modifiée pour cet audit.**
Les constats portent sur les entités réellement présentes dans `base44/entities/` au moment de la rédaction.

## 1. Entités existantes

### User (intégrée à la plateforme)
- Champs : `id`, `email`, `full_name`, `role` (`admin` | `user`, défaut `user`).
- Relations : référencée par `customer_user_id` (Order), `user_id` (Notification, CrownEntry), `owner_email` (Vendor).
- Contraintes : rôle jamais attribué automatiquement ; un utilisateur ne peut pas changer son propre rôle.
- Permissions : gérées par la plateforme (seul un administrateur liste et modifie les autres comptes).
- Risques : une promotion en `admin` donne accès à toutes les données. À tracer hors application (App Users).

### Vendor
- Champs clés : `name`, `slug`, `commune`, `quartier`, `latitude`, `longitude`, `status`, `verified`, `owner_email`, `search_text`, `phone`, `proof_uri`, `min_order_xof`, `prep_minutes`, `offers_pickup`, `offers_delivery`.
- Relations : 1 Vendor → N Product (via `product.vendor_id`) ; 1 Vendor → N Order ; 1 Vendor → 1 User (via `owner_email`).
- Permissions (RLS) : lecture si `status = publie`, propriétaire ou admin ; écriture propriétaire ou admin ; suppression admin.
- Index utiles constatés dans le code : `slug`, `status`, `commune`, `search_text` (regex), `owner_email`.
- Risque identifié et corrigé : les coordonnées privées (`phone`, `email`, `owner_phone`, `proof_uri`) étaient transmises aux pages publiques. Elles sont désormais retirées côté serveur.
- Migration : ajout de champs sans rupture ; les fiches anciennes restent lisibles.

### Product
- Champs : `vendor_id`, `menu_part`, `name`, `price_xof`, `min_amount_xof`, `amount_step_xof`, `included_grams`, `stock_qty`, `reserved_qty`, `is_available`, `image_url`.
- Relations : N Product → 1 Vendor ; référencé par `order.stock_holds[].product_id`.
- Permissions : lecture publique, écriture admin (les fonctions serveur agissent pour le propriétaire après contrôle).
- Contrainte : `stock_qty = -1` signifie stock illimité.
- Risque : `reserved_qty` est une écriture non atomique (lire puis écrire). Deux commandes simultanées sur le dernier article peuvent se croiser.
- Recommandation : écriture conditionnelle (`updateMany` filtré sur la valeur lue) ou file d'attente par produit.

### Order
- Champs : `reference`, `access_code`, `idempotency_key`, statuts (`status`, `payment_status`, `delivery_status`), montants (`subtotal_xof`, `delivery_fee_xof`, `total_xof`, `delivery_*_xof`), `stock_holds`, `stock_hold_until`, `terms_version`, `terms_accepted_at`, `marketing_consent`, `crowns_earned`, `menu` (document imbriqué).
- Relations : 1 Order → 1 Vendor ; 1 Order → N Message ; 1 Order → N CrownEntry (via `order_id`).
- Permissions : lecture par le client propriétaire ou l'admin ; écriture admin (le serveur agit en rôle service après contrôle d'accès par code de suivi ou propriété).
- Index utiles : `idempotency_key`, `customer_user_id`, `vendor_id`, `status`, `payment_status`.
- Compatibilité : les anciens statuts (`en_attente`, `acceptee`, `remise`) restent acceptés.
- Risques : le document `menu` est figé à la commande (bon choix pour la preuve) mais duplique des noms de produits ; un renommage de produit ne réécrit pas l'historique.
- Migration : champs ajoutés avec valeurs par défaut implicites ; aucune donnée à reprendre.

### Message
- Champs : `order_id`, `sender_role`, `body`, `media_uri`, `attachment_uri`, `attachment_name`, `attachment_kind`, `edited_at`, `deleted`, `hidden_by_client`, `hidden_by_pro`, `read_by_*`.
- Permissions : lecture client propriétaire, professionnel propriétaire ou admin.
- Risque : la suppression « pour tous » conserve le texte en base (preuve). Ce choix doit être expliqué dans la politique de confidentialité, ce qui est fait.
- Migration : champs booléens ajoutés, valeurs absentes interprétées comme `false`.

### Notification
- Champs : `user_id`, `kind`, `audience`, `title`, `body`, `action_url`, `read`, `dedupe_key`.
- Contrainte : `dedupe_key` assure l'idempotence applicative (recherche avant insertion).
- Risque : pas de contrainte d'unicité en base ; deux appels simultanés peuvent créer un doublon.

### CrownEntry / CrownReward
- `CrownEntry` : `user_id`, `points` (signé), `kind`, `order_id`, `idempotency_key`, `code`.
- `CrownReward` : catalogue de récompenses.
- Contrainte : solde = somme des points, jamais un champ stocké (pas de dérive).
- Risque : la dépense vérifie le solde puis écrit ; deux utilisations simultanées peuvent dépasser le solde. Recommandation : clé d'idempotence par tentative (déjà en place) + relecture du solde avant écriture.

### DeliveryPartner
- Champs : `slug`, `is_enabled`, `api_ready`, `commission_percent`, `requirement`.
- Aucun tarif n'y est stocké : le tarif vient du partenaire ou d'une saisie.

### Report / Lexicon
- `Report` : signalements, statut `nouveau` / `en_cours` / `traite`, lecture admin uniquement.
- `Lexicon` : dictionnaire public, écriture admin.

## 2. Besoins de la partie 39 non couverts aujourd'hui

| Besoin | État | Recommandation |
|---|---|---|
| Sous-commandes | Absent | Commande principale + lignes par professionnel. Nécessaire avant d'ouvrir le panier multi-professionnels. |
| Paiements (entité dédiée) | Partiel : champs sur Order | Extraire une entité `Payment` (prestataire, référence, montant, statut, webhook reçu le) pour l'historique et la réconciliation. |
| Livraisons (entité dédiée) | Partiel : champs sur Order | Extraire `Delivery` si un partenaire API est branché (course, tarif, statut, preuve). |
| Médias | Absent | Les fichiers vivent dans le stockage privé/public, seules les références sont en base. Une entité `Media` aiderait à tracer propriétaire, type et date de suppression. |
| Géographie | Absent (référentiel en code) | `src/lib/benin-geo.js` couvre départements, communes et arrondissements. Une entité `Geography` serait utile seulement si l'administration doit les modifier. |
| Consentements | Partiel : `marketing_consent` sur Order | Une entité `Consent` (compte, finalité, version, date, preuve) est nécessaire pour être opposable dans le temps. |
| Documents juridiques | Absent (fichiers en code) | Les textes sont dans `src/lib/legal.js`. Une entité `LegalDocument` (version, date d'effet, contenu) permettrait de prouver la version acceptée. Aujourd'hui la version est enregistrée sur la commande. |
| Journal de sécurité | Absent | Entité `AuditLog` (acteur, action, cible, date, adresse) en écriture serveur seule. Indispensable pour la partie 37. |

Aucune de ces entités n'est créée à ce stade : elles demandent une décision et une migration planifiée.

## 3. Garanties réellement disponibles

- **Pas de transaction multi-documents.** Les enchaînements (réserver le stock puis créer la commande) sont compensés manuellement en cas d'échec (`releaseHolds`).
- **Idempotence applicative** : `Order.idempotency_key`, `CrownEntry.idempotency_key`, `Notification.dedupe_key`, `Order.id` Stripe. Elle protège du double clic, pas de deux appels strictement simultanés.
- **Pas d'index déclaratif** : les filtres reposent sur les champs interrogés. Les recherches texte utilisent `search_text` normalisé.
- **Permissions** : appliquées par les règles RLS et revérifiées dans chaque fonction serveur (`assertAdmin`, propriété de la commande, code de suivi).
- **Webhooks** : signature vérifiée, montant et devise comparés, événements de test ignorés.

## 4. Performance (partie 40)

Déjà en place :
- Pagination par `limit` sur toutes les listes ; agrégats serveur pour les compteurs.
- Chargement différé de la carte Leaflet (`lazy` + `ClientOnly`), images servies par le composant `Image` (redimensionnement, AVIF/WebP, srcset).
- Mises à jour en temps réel de la messagerie par abonnement, sans interrogation périodique.
- Vérification de paiement par rafraîchissement espacé (15 s) uniquement pendant une session en cours.
- Idempotence sur les écritures sensibles.

À prévoir :
- Pagination par curseur sur l'annuaire et l'historique des commandes (au-delà de quelques centaines de fiches).
- Cache court des listes de filtres (villes, quartiers) au lieu de recharger 200 fiches à chaque recherche.
- File d'attente pour les tâches longues (envoi de courriels, notifications de masse).
- Tâche planifiée pour le déclenchement des livreurs, au lieu du déclenchement à l'ouverture de la page.
- Journalisation des erreurs serveur vers un stockage consultable.
