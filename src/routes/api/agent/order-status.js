import { createFileRoute } from "@tanstack/react-router";
import { ORDER_STATUS } from "@/lib/order-status";
import { resolveAgentOrder } from "@/lib/agent-order.server";

const DELIVERY_LABEL = {
  non_demande: "Aucune livraison demandée",
  a_rechercher: "Recherche du livreur à venir",
  recherche_en_cours: "Recherche du livreur en cours",
  attribue: "Livreur attribué",
  en_recuperation: "Le livreur récupère la commande",
  en_livraison: "Commande en route",
  livree: "Commande livrée",
  annulee: "Livraison annulée",
  echouee: "Livraison échouée",
};

const PAYMENT_LABEL = {
  a_regler: "en attente de votre paiement",
  en_cours: "en cours de traitement par le prestataire",
  regle: "paiement confirmé",
  echoue: "paiement échoué",
  annule: "paiement annulé",
  rembourse: "remboursé",
  partiellement_rembourse: "partiellement remboursé",
  conteste: "contestation bancaire en cours",
};

const NEXT_STEP = {
  en_attente_paiement: "Finalisez le paiement pour lancer la préparation.",
  paiement_en_cours: "Le prestataire vérifie le paiement, la commande suit son cours.",
  payee: "Paiement confirmé, le professionnel va préparer la commande.",
  en_attente: "Le professionnel doit accepter la commande.",
  acceptee: "La commande est acceptée par le professionnel.",
  en_preparation: "La commande est en préparation.",
  prete: "La commande est prête : présentez le code de retrait.",
  livreur_recherche: "La recherche du livreur est lancée.",
  livreur_attribue: "Un livreur est attribué à la commande.",
  en_recuperation: "Le livreur récupère la commande chez le professionnel.",
  en_livraison: "La commande est en route.",
  livree: "Commande livrée.",
  remise: "Commande remise.",
  annulee: "Commande annulée.",
  remboursee: "Commande remboursée.",
};

export const Route = createFileRoute("/api/agent/order-status")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const body = await request.json().catch(() => ({}));
        try {
          const { order, byCode } = await resolveAgentOrder(context, body);
          const status = ORDER_STATUS[order.status] || ORDER_STATUS.en_attente_paiement;

          return Response.json({
            reference: order.reference,
            statut: status.label,
            statut_cle: order.status,
            reception:
              order.mode === "retrait" ? "Retrait sur place" : "Remise au livreur du client",
            professionnel: order.vendor_name,
            paiement: {
              moyen: order.payment_method,
              etat: PAYMENT_LABEL[order.payment_status] || order.payment_status,
            },
            sous_total_xof: Number(order.subtotal_xof) || 0,
            total_xof: Number(order.total_xof) || 0,
            code_retrait: byCode ? order.pickup_code : null,
            livreur: order.courier_name
              ? { nom: order.courier_name, telephone: order.courier_phone || null }
              : null,
            livraison: {
              partenaire: order.delivery_partner_name || null,
              statut_cle: order.delivery_status || "non_demande",
              etat: DELIVERY_LABEL[order.delivery_status] || DELIVERY_LABEL.non_demande,
              tarif_client_xof: Number(order.delivery_client_fee_xof) || 0,
              recherche_prevue: order.courier_search_at || null,
              attribue_le: order.courier_assigned_at || null,
            },
            composition: (order.menu?.lines || []).map((line) => line.label),
            prochaine_etape: NEXT_STEP[order.status] || "",
            creee_le: order.created_date,
          });
        } catch (error) {
          return Response.json(
            { error: error.message || "La commande n'a pas pu être consultée." },
            { status: error.status || 500 },
          );
        }
      },
    },
  },
});