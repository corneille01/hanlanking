/**
 * Textes juridiques de la plateforme.
 * Rédigés comme des projets de documents : ils décrivent le fonctionnement réel
 * de l'application et signalent ce qui doit être validé par un juriste.
 * Aucun de ces textes ne constitue une validation juridique.
 */

export const LEGAL_VERSION = "2026-12-23";

export const LEGAL_ORDER = [
  "cgu",
  "cgv",
  "confidentialite",
  "cookies",
  "livraison",
  "retours",
  "reclamations",
];

export const LEGAL_DOCUMENTS = {
  cgu: {
    title: "Conditions générales d'utilisation",
    summary:
      "Ce que permet la plateforme, ce qu'elle ne fait pas, et les règles que chaque utilisateur accepte.",
    sections: [
      {
        heading: "Objet",
        body: [
          "HANLAN BÉNIN est une plateforme de mise en relation entre des clients et des professionnels de la filière hanlan au Bénin. Elle permet de consulter des fiches, de composer une commande, de la transmettre à un professionnel et d'en suivre l'avancement.",
          "La plateforme n'est ni un restaurant, ni un établissement de préparation alimentaire. Elle ne prépare pas les plats, ne les stocke pas et ne les transporte pas elle-même.",
        ],
      },
      {
        heading: "Compte et accès",
        body: [
          "La consultation de l'annuaire est libre. La commande peut être passée avec ou sans compte ; un compte est nécessaire pour retrouver ses commandes, sa messagerie et son Roi cochon.",
          "Le rôle d'un compte (client, professionnel, administrateur) est attribué par la plateforme. Il n'est jamais accordé automatiquement à une adresse électronique du seul fait de sa connexion.",
        ],
      },
      {
        heading: "Règles d'usage",
        body: [
          "Chaque utilisateur s'engage à fournir des informations exactes, à ne pas usurper l'identité d'un professionnel, à ne pas publier de contenu illicite ou trompeur et à ne pas perturber le fonctionnement du service.",
          "Les échanges entre client et professionnel passent par la messagerie de la plateforme. Les coordonnées téléphoniques des professionnels ne sont pas publiées.",
        ],
      },
      {
        heading: "Contenus publiés par les professionnels",
        body: [
          "Les prix, horaires, disponibilités et compositions sont déclarés par le professionnel sous sa responsabilité. La plateforme affiche la date de dernière mise à jour et distingue les profils simplement référencés des profils vérifiés.",
          "Un badge vérifié atteste d'un contrôle d'identité, d'existence de l'activité, d'adresse et de téléphone. Il ne vaut ni certification sanitaire, ni agrément vétérinaire.",
        ],
      },
      {
        heading: "Suspension et responsabilité",
        body: [
          "La plateforme peut suspendre une fiche ou un compte en cas de manquement, de signalement sérieux ou de risque pour les utilisateurs.",
          "La responsabilité de la plateforme est limitée à la mise en relation. La préparation, la qualité sanitaire et la conformité des denrées relèvent du professionnel, sous le contrôle des autorités compétentes.",
        ],
      },
    ],
    lawyer: [
      "Qualification exacte du service (intermédiation, place de marché) au regard du droit béninois.",
      "Clauses de responsabilité et de suspension à rédiger avec un conseil.",
      "Articulation avec les obligations d'information précontractuelle.",
    ],
  },

  cgv: {
    title: "Conditions générales de vente",
    summary:
      "Prix, commande, paiement, exécution et garanties applicables aux commandes passées sur la plateforme.",
    sections: [
      {
        heading: "Champ d'application",
        body: [
          "Ces conditions s'appliquent à toute commande passée sur HANLAN BÉNIN. Le professionnel reste le vendeur du repas ; la plateforme facilite la commande et le suivi.",
          "La version applicable est celle affichée au moment de la validation. La version acceptée et sa date sont enregistrées avec la commande.",
        ],
      },
      {
        heading: "Prix",
        body: [
          "Les prix sont affichés en francs CFA (FCFA), toutes taxes comprises lorsque la réglementation l'exige. Le montant définitif est recalculé par la plateforme au moment de l'enregistrement, à partir des prix publiés par le professionnel.",
          "Les frais de livraison éventuels sont indiqués séparément avant validation. Aucun frais n'est ajouté après l'enregistrement sans accord du client.",
        ],
      },
      {
        heading: "Commande",
        body: [
          "La commande est enregistrée après vérification du minimum éventuel, de la disponibilité et de l'exactitude du panier. Un code de suivi est remis au client.",
          "Une commande non payée ne donne lieu à aucune réservation de livreur.",
        ],
      },
      {
        heading: "Paiement",
        body: [
          "Le paiement peut être effectué en ligne par carte bancaire, au retrait ou à la remise. Les paiements en ligne sont traités par un prestataire agréé ; la plateforme ne conserve aucune donnée de carte.",
          "Un paiement en ligne n'est réputé reçu qu'après confirmation du prestataire.",
        ],
      },
      {
        heading: "Exécution",
        body: [
          "Le professionnel prépare la commande dans le délai qu'il a déclaré. Le client est informé lorsque la commande est prête, en retrait comme en livraison.",
          "En cas d'indisponibilité, le professionnel ou la plateforme propose une solution ou annule la commande et en informe le client.",
        ],
      },
      {
        heading: "Garanties et droit de rétractation",
        body: [
          "Les denrées alimentaires préparées et périssables ne bénéficient pas, en règle générale, du droit de rétractation. Cette exclusion doit être confirmée au regard du droit béninois et des textes applicables aux ventes à distance.",
          "En cas de produit non conforme, manquant ou détérioré, le client dispose du délai indiqué dans la politique de retour pour demander une solution.",
        ],
      },
    ],
    lawyer: [
      "Validité et formulation de l'exclusion du droit de rétractation pour les aliments préparés.",
      "Mentions obligatoires de la vente à distance applicables au Bénin.",
      "Répartition des responsabilités entre la plateforme et le professionnel vendeur.",
    ],
  },

  confidentialite: {
    title: "Politique de confidentialité et protection des données",
    summary:
      "Quelles données sont collectées, pourquoi, combien de temps, et comment exercer ses droits.",
    sections: [
      {
        heading: "Responsable du traitement",
        body: [
          "Le responsable du traitement est l'éditeur de la plateforme, dont l'identité complète doit être publiée dans les mentions légales avant l'ouverture au public.",
          "Un référent ou délégué à la protection des données doit être désigné et son contact publié.",
        ],
      },
      {
        heading: "Données collectées",
        body: [
          "Compte : adresse électronique, nom, rôle et préférences.",
          "Commande : nom, téléphone, quartier et repère de livraison, contenu du panier, statuts et historique.",
          "Messagerie : messages, fichiers audio, vidéo et pièces jointes échangés au sujet d'une commande.",
          "Professionnels : identité du responsable, coordonnées, justificatifs d'activité et de localisation.",
          "Technique : journaux de connexion et de sécurité nécessaires au fonctionnement.",
        ],
      },
      {
        heading: "Finalités et bases",
        body: [
          "Exécution de la commande et de la relation client, sécurité du service, prévention de la fraude, respect d'obligations comptables et légales.",
          "Les communications commerciales reposent sur le consentement explicite, recueilli séparément et jamais précoché. Le refus n'empêche pas de commander.",
        ],
      },
      {
        heading: "Durées et destinataires",
        body: [
          "Les données de commande sont conservées le temps nécessaire à l'exécution, puis pour la durée des obligations comptables et de preuve applicables.",
          "Les messages et pièces jointes sont conservés dans un stockage privé, accessibles par lien temporaire aux seules parties concernées et à l'administration.",
          "Les destinataires sont le professionnel concerné, le prestataire de paiement, l'hébergeur et, le cas échéant, les autorités compétentes.",
        ],
      },
      {
        heading: "Droits des personnes",
        body: [
          "Chacun peut demander l'accès à ses données, leur rectification, leur effacement, la limitation du traitement et s'opposer aux communications commerciales.",
          "Une demande peut être adressée par le canal de contact publié. Une réponse doit être apportée dans le délai prévu par les textes applicables.",
        ],
      },
      {
        heading: "Cadre applicable",
        body: [
          "Le traitement est conçu pour respecter le Code du numérique du Bénin et les décisions de l'autorité de protection des données compétente.",
          "Le Règlement général sur la protection des données de l'Union européenne s'applique en complément lorsque des personnes situées dans l'Union sont concernées : il impose alors une base légale, une information renforcée et, pour certains transferts, des garanties appropriées.",
        ],
      },
    ],
    lawyer: [
      "Déclaration ou autorisation éventuelle auprès de l'autorité béninoise de protection des données.",
      "Base légale et formalités pour les transferts hors du Bénin (hébergement).",
      "Durées de conservation définitives et procédure de réponse aux demandes de droits.",
      "Applicabilité du RGPD et désignation d'un représentant dans l'Union si nécessaire.",
    ],
  },

  cookies: {
    title: "Cookies et stockage local",
    summary: "Aucun traceur publicitaire n'est déposé ; le panier est conservé dans le navigateur.",
    sections: [
      {
        heading: "Ce qui est stocké aujourd'hui",
        body: [
          "Le panier, les favoris et quelques préférences d'affichage sont conservés dans le stockage local de votre navigateur. Ces informations restent sur votre appareil et servent uniquement à ne pas perdre votre travail entre deux pages.",
          "Ces éléments sont strictement nécessaires au service demandé et ne nécessitent pas de consentement préalable.",
        ],
      },
      {
        heading: "Ce qui n'est pas utilisé",
        body: [
          "La plateforme ne dépose aucun cookie publicitaire, aucun pixel de réseau social et aucun traceur de reciblage.",
          "Aucune mesure d'audience tierce n'est active à ce jour.",
        ],
      },
      {
        heading: "Si une mesure d'audience est ajoutée",
        body: [
          "Tout traceur non nécessaire devra faire l'objet d'une information claire et d'un consentement préalable, refusable aussi facilement qu'il est accepté, avec un choix conservé et modifiable.",
        ],
      },
      {
        heading: "Supprimer ces données",
        body: [
          "Vous pouvez effacer le stockage local depuis les réglages de votre navigateur. Le panier et les favoris seront alors perdus, sans incidence sur les commandes déjà enregistrées.",
        ],
      },
    ],
    lawyer: [
      "Formulation du bandeau de consentement si une mesure d'audience est ajoutée.",
      "Durée de conservation admise pour les traceurs et les preuves de consentement.",
    ],
  },

  livraison: {
    title: "Politique de livraison",
    summary: "Retrait sur place, remise à votre livreur et partenaires de livraison.",
    sections: [
      {
        heading: "Deux modes",
        body: [
          "Retrait sur place : vous venez chercher la commande, ou vous envoyez une personne de confiance avec le code de retrait.",
          "Remise à votre livreur : vous mandatez votre propre livreur. La plateforme ne prélève aucun frais dans ce cas et ne transporte pas la commande.",
        ],
      },
      {
        heading: "Partenaires de livraison",
        body: [
          "Des partenaires de livraison peuvent être proposés lorsque leur service est ouvert et contracté. Aucun tarif n'est estimé par la plateforme : le prix affiché est celui annoncé par le partenaire, auquel s'ajoute la commission de la plateforme lorsqu'elle existe.",
          "En l'absence de partenariat actif, la commande est retirée sur place ou remise à votre livreur.",
        ],
      },
      {
        heading: "Délais",
        body: [
          "Le délai de préparation est celui déclaré par le professionnel. La recherche d'un livreur démarre avant la fin de la préparation et jamais pour une commande non payée.",
          "Un retard doit être signalé au client dans la conversation de la commande. Un retard important peut donner lieu à annulation et remboursement des frais de livraison.",
        ],
      },
      {
        heading: "Zones et refus",
        body: [
          "Les zones desservies sont indiquées par chaque professionnel et chaque partenaire. Une commande hors zone peut être refusée avant paiement.",
        ],
      },
    ],
    lawyer: [
      "Responsabilité en cas de perte ou de détérioration pendant le transport confié à un tiers.",
      "Obligations d'information sur les frais et les délais.",
    ],
  },

  retours: {
    title: "Retours, remboursements et réclamations",
    summary: "Ce qui peut être remboursé, dans quel délai et sur quelle preuve.",
    sections: [
      {
        heading: "Principe",
        body: [
          "Les plats préparés sont des denrées périssables : ils ne peuvent pas être retournés une fois remis, sauf erreur ou non-conformité.",
        ],
      },
      {
        heading: "Cas pris en charge",
        body: [
          "Commande non reçue, article manquant, contenu différent de la commande enregistrée, produit détérioré à la remise.",
          "La demande se fait depuis la page de la commande, dans les plus brefs délais et au plus tard le jour de la remise. Une photographie peut être demandée comme preuve.",
        ],
      },
      {
        heading: "Traitement",
        body: [
          "La plateforme examine la demande avec le professionnel. Selon le cas : préparation d'un complément, avoir, remboursement partiel ou total.",
          "Un remboursement de frais de livraison intervient lorsque la livraison n'a pas été effectuée ou a échoué du fait du partenaire.",
        ],
      },
      {
        heading: "Délais de remboursement",
        body: [
          "Le remboursement est engagé dès la décision. Le délai d'apparition sur le moyen de paiement dépend du prestataire et de la banque du client.",
        ],
      },
      {
        heading: "Conservation des preuves",
        body: [
          "Les échanges et les pièces jointes liés à une réclamation sont conservés le temps nécessaire au traitement et à la preuve, même si un message a été supprimé de l'affichage.",
        ],
      },
    ],
    lawyer: [
      "Délai de réclamation opposable et conformité aux règles de garantie applicables.",
      "Modalités de remboursement et obligations comptables correspondantes.",
    ],
  },

  reclamations: {
    title: "Réclamations et médiation",
    summary: "Comment signaler un problème et comment la demande est traitée.",
    sections: [
      {
        heading: "Comment signaler",
        body: [
          "Depuis la page de la commande, par la messagerie intégrée, ou depuis une fiche professionnelle avec le formulaire de signalement.",
          "Un signalement de fiche permet de remonter une donnée erronée, un établissement fermé, un contenu inapproprié ou une usurpation.",
        ],
      },
      {
        heading: "Traitement",
        body: [
          "Chaque demande reçoit un statut : nouveau, en cours, traité. L'administration peut suspendre une fiche pendant l'examen.",
          "Le demandeur est informé de la suite donnée par la conversation de la commande.",
        ],
      },
      {
        heading: "Escalade",
        body: [
          "En cas de désaccord persistant, le client peut saisir l'autorité de protection des données pour les questions de données personnelles, ou les autorités sanitaires et de consommation compétentes pour la qualité des denrées.",
          "Un dispositif de médiation de la consommation doit être désigné et publié avant l'ouverture au public.",
        ],
      },
    ],
    lawyer: [
      "Désignation d'un médiateur et mentions obligatoires correspondantes.",
      "Articulation avec les autorités béninoises compétentes (consommation, santé, données).",
    ],
  },
};