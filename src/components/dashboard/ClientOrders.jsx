import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { formatXof } from "@/lib/format";
import { downloadCsv } from "@/lib/download";
import { exportMyOrders } from "@/lib/server-fns-customer";
import { ORDER_STATUS } from "@/lib/order-status";
import { StatusBadge } from "@/components/StatusBadge";

const dateOf = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "Europe/Paris",
      })
    : "—";

const PAYMENT_LABEL = {
  a_regler: "À régler",
  en_cours: "En cours",
  regle: "Réglé",
  echoue: "Échoué",
  annule: "Annulé",
  rembourse: "Remboursé",
  partiellement_rembourse: "Partiellement remboursé",
  conteste: "Contesté",
};

/** Historique des commandes, des paiements et des remboursements. */
export function ClientOrders({ orders, from, to }) {
  const exportOrders = useServerFn(exportMyOrders);
  const [busy, setBusy] = useState(false);

  const runExport = async () => {
    setBusy(true);
    try {
      const result = await exportOrders({
        data: { from: from || undefined, to: to || undefined },
      });
      downloadCsv(result.filename, result.csv);
      toast.success(`${result.rows} commande(s) exportée(s).`);
    } catch (caught) {
      toast.error(caught?.message || "L'export n'a pas pu être préparé.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-[var(--s5)]">
      <div className="flex flex-wrap items-center justify-between gap-[var(--s2)]">
        <h2 className="font-titre text-[1.15rem]">Mes commandes et paiements</h2>
        <button
          type="button"
          className="btn btn-outline text-[0.85rem]"
          onClick={runExport}
          disabled={busy || !orders.length}
        >
          <i className="fa-solid fa-file-csv" aria-hidden="true" />
          {busy ? "Préparation…" : "Exporter (CSV)"}
        </button>
      </div>
      {orders.length ? (
        <ul className="mt-[var(--s3)] divide-y divide-[var(--filet)] border-y border-[var(--filet)]">
          {orders.map((order) => {
            const status = ORDER_STATUS[order.status] || ORDER_STATUS.en_attente;
            return (
              <li
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-[var(--s3)] py-[var(--s3)]"
              >
                <div className="min-w-0">
                  <p className="font-bold">
                    {order.reference} · {order.vendor_name}
                  </p>
                  <p className="text-[0.85rem] text-[var(--gris)]">
                    {dateOf(order.created_date)} · {order.mode === "retrait" ? "Retrait" : "Livraison"} ·{" "}
                    {formatXof(order.total_xof)}
                  </p>
                  <p className="text-[0.8rem] text-[var(--gris)]">
                    Paiement : {PAYMENT_LABEL[order.payment_status] || "—"}
                    {order.refunded_xof > 0
                      ? ` · ${formatXof(order.refunded_xof)} remboursés`
                      : ""}
                    {order.crowns_earned > 0 ? ` · ${order.crowns_earned} cochons` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-[var(--s2)]">
                  <StatusBadge label={status.label} color={status.color} />
                  <Link
                    to="/commandes/$orderId"
                    params={{ orderId: order.id }}
                    search={{ code: order.access_code }}
                    className="btn btn-outline text-[0.85rem]"
                  >
                    <i className="fa-solid fa-location-dot" aria-hidden="true" />
                    Suivre
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-[var(--s3)] border border-[var(--filet)] p-[var(--s4)] text-[var(--gris)]">
          Aucune commande sur cette période.
        </p>
      )}
    </section>
  );
}