import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useRouter } from "@tanstack/react-router";
import { cancelCourier, getDeliveryPartners, requestCourier } from "@/lib/server-fns";
import { DELIVERY_STATUS } from "@/lib/delivery";
import { StatusBadge } from "@/components/StatusBadge";
import { DeliveryFees } from "@/components/order/DeliveryFees";
import { DeliveryProActions } from "@/components/order/DeliveryProActions";
import { SingleSelectSheet } from "@/components/forms/SingleSelectSheet";

/**
 * Livraison d'une commande : choix du partenaire, demande de livreur et suivi.
 * La demande est refusée côté serveur tant que la commande n'est pas payée.
 */
export function DeliveryPanel({ order, code, role }) {
  const loadPartners = useServerFn(getDeliveryPartners);
  const ask = useServerFn(requestCourier);
  const cancel = useServerFn(cancelCourier);
  const router = useRouter();
  const [partners, setPartners] = useState([]);
  const [slug, setSlug] = useState(order.delivery_partner || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadPartners()
      .then((result) => setPartners(result?.partners || []))
      .catch(() => null);
  }, []);

  if (order.mode !== "livraison") return null;

  const status = DELIVERY_STATUS[order.delivery_status] || DELIVERY_STATUS.non_demande;
  const paid = order.payment_status === "regle";
  const closed = order.delivery_status === "livree" || order.delivery_status === "annulee";
  const isStaff = role === "pro" || role === "admin";

  const run = async (action) => {
    setError("");
    setBusy(true);
    try {
      await action();
      router.invalidate();
    } catch (caught) {
      setError(caught?.message || "Action impossible.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card p-[var(--s4)]">
      <div className="flex flex-wrap items-center justify-between gap-[var(--s2)]">
        <h2 className="font-titre text-[1.15rem]">Livraison</h2>
        <StatusBadge label={status.label} color={status.color} />
      </div>

      {order.delivery_partner_name ? (
        <p className="mt-[var(--s2)] text-[0.9rem] text-[var(--gris)]">
          Partenaire : {order.delivery_partner_name}
        </p>
      ) : null}

      {order.courier_search_at && order.delivery_status !== "non_demande" ? (
        <p className="mt-[var(--s2)] text-[0.9rem]">
          <i className="fa-regular fa-clock mr-[var(--s2)]" aria-hidden="true" />
          Recherche du livreur prévue à{" "}
          {new Date(order.courier_search_at).toLocaleTimeString("fr-FR", {
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "Africa/Porto-Novo",
          })}
          .
        </p>
      ) : null}

      <DeliveryFees order={order} showSplit={isStaff} />

      {!paid ? (
        <p className="mt-[var(--s3)] text-[0.9rem] text-[var(--erreur)]">
          Le livreur ne peut être réservé qu'une fois la commande payée.
        </p>
      ) : null}

      {!closed && order.delivery_status === "non_demande" && paid ? (
        <div className="mt-[var(--s3)]">
          <label className="label" htmlFor="partner">
            Partenaire de livraison
          </label>
          <SingleSelectSheet
            id="partner"
            label="Partenaire de livraison"
            placeholder="Choisir…"
            value={slug}
            onChange={setSlug}
            options={[
              { value: "", label: "Choisir…" },
              ...partners.map((partner) => ({
                value: partner.slug,
                label: `${partner.name}${partner.api_ready ? "" : " (sur demande)"}`,
              })),
            ]}
          />
          <button
            type="button"
            className="btn btn-primary mt-[var(--s2)] w-full"
            disabled={busy || !slug}
            onClick={() => run(() => ask({ data: { order_id: order.id, code, partner_slug: slug } }))}
          >
            Demander un livreur
          </button>
          <p className="aide mt-[var(--s2)]">
            Le tarif est celui annoncé par le partenaire : il n'est jamais estimé par la plateforme.
          </p>
        </div>
      ) : null}

      {!closed && order.delivery_status !== "non_demande" ? (
        <button
          type="button"
          className="btn btn-danger mt-[var(--s3)] w-full text-[0.9rem]"
          disabled={busy}
          onClick={() => run(() => cancel({ data: { order_id: order.id, code } }))}
        >
          Annuler la livraison
        </button>
      ) : null}

      {isStaff ? <DeliveryProActions order={order} /> : null}

      {error ? (
        <p className="mt-[var(--s2)] text-[0.9rem] text-[var(--erreur)]" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}