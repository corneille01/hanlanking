import { Link } from "@tanstack/react-router";
import { formatXof } from "@/lib/format";
import { StatusBadge } from "@/components/StatusBadge";
import ReconcilePaymentButton from "@/components/order/ReconcilePaymentButton";

const PENDING_LABEL = {
  a_regler: { label: "En attente de paiement", color: "var(--gari)" },
  en_cours: { label: "Vérification en cours", color: "var(--lagune)" },
};

const PROVIDER = { stripe: "Stripe", kkiapay: "Kkiapay" };

const age = (value) => {
  const time = Date.parse(value || "");
  if (!Number.isFinite(time)) return "";
  const minutes = Math.round((Date.now() - time) / 60000);
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.round(minutes / 60);
  return hours < 24 ? `il y a ${hours} h` : `il y a ${Math.round(hours / 24)} j`;
};

/** Commandes dont le paiement n'est pas encore confirmé par le prestataire. */
export function PendingOrderList({ orders }) {
  return (
    <section aria-labelledby="attente-paiement-titre">
      <h2 id="attente-paiement-titre" className="font-titre text-[1.3rem]">
        Commandes en attente de paiement
      </h2>
      {orders.length ? (
        <ul className="mt-[var(--s3)] space-y-[var(--s3)]">
          {orders.map((order) => {
            const status = PENDING_LABEL[order.payment_status] || PENDING_LABEL.a_regler;
            return (
              <li key={order.id} className="card p-[var(--s4)]">
                <div className="flex flex-wrap items-center justify-between gap-[var(--s2)]">
                  <div className="min-w-0">
                    <p className="font-bold">
                      {order.reference} - {formatXof(order.total_xof)}
                    </p>
                    <p className="text-[0.9rem] text-[var(--gris)]">
                      {order.vendor_name} - {order.customer_name} - {age(order.created_date)}
                    </p>
                  </div>
                  <StatusBadge label={status.label} color={status.color} />
                </div>
                <p className="aide mt-[var(--s1)]">
                  Prestataire : {PROVIDER[order.payment_provider] || "non sélectionné"}
                  {order.payment_issue ? ` - ${order.payment_issue}` : ""}
                </p>
                <div className="mt-[var(--s3)] flex flex-wrap gap-[var(--s2)]">
                  <Link
                    to="/commandes/$orderId"
                    params={{ orderId: order.id }}
                    className="btn btn-outline h-[var(--cible-min)] px-[var(--s3)] text-[0.875rem]"
                  >
                    Voir la commande
                  </Link>
                  {order.payment_provider === "stripe" ? (
                    <ReconcilePaymentButton orderId={order.id} />
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-[var(--s3)] border border-[var(--filet)] p-[var(--s4)] text-[var(--gris)]">
          Aucune commande en attente de paiement.
        </p>
      )}
    </section>
  );
}