import { useState } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { deleteVendor, setOrderStatus, setReportStatus, setVendorStatus } from "@/lib/server-fns";
import { ORDER_STATUS, REPORT_CATEGORY, REPORT_STATUS, VENDOR_STATUS } from "@/lib/order-status";
import { formatXof } from "@/lib/format";
import { ProProfilePanel } from "@/components/pro/ProProfilePanel";
import { ask } from "@/lib/ask";
import { StatusBadge } from "@/components/StatusBadge";
import { LexiconAdmin } from "@/components/admin/LexiconAdmin";
import { CrownAdmin } from "@/components/admin/CrownAdmin";
import { AdminStats } from "@/components/admin/AdminStats";
import { PaymentAlerts } from "@/components/admin/PaymentAlerts";
import PaymentSummary from "@/components/order/PaymentSummary";
import ReconcilePaymentButton from "@/components/order/ReconcilePaymentButton";
import { isPaymentConfirmed } from "@/lib/payment-status";

export function AdminDashboard({ data }) {
  const router = useRouter();
  const changeVendor = useServerFn(setVendorStatus);
  const changeReport = useServerFn(setReportStatus);
  const changeOrder = useServerFn(setOrderStatus);
  const removeVendor = useServerFn(deleteVendor);
  const [busy, setBusy] = useState("");
  const [editing, setEditing] = useState("");

  const pendingVendors = data.vendors.filter((vendor) => vendor.status === "en_attente");
  const openReports = data.reports.filter((report) => report.status !== "traite");

  const run = async (key, action, message) => {
    setBusy(key);
    try {
      await action();
      toast.success(message);
      await router.invalidate();
    } catch (caught) {
      toast.error(caught?.message || "L'action n'a pas pu être enregistrée.");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="mt-[var(--s5)] space-y-[var(--s6)]">
      <AdminStats stats={data.stats} />

      <div className="flex flex-wrap gap-[var(--s2)]">
        <Link to="/admin/statistiques" className="btn btn-primary">
          <i className="fa-solid fa-chart-line" aria-hidden="true" />
          Statistiques de la plateforme
        </Link>
        <Link to="/admin/paiements" className="btn btn-outline">
          <i className="fa-solid fa-satellite-dish" aria-hidden="true" />
          Surveillance des paiements en temps réel
        </Link>
        <Link to="/admin/livreurs" className="btn btn-outline">
          Livreurs
        </Link>
        <Link to="/affiches" className="btn btn-outline">
          QR codes de retrait
        </Link>
        <Link to="/admin/catalogue" className="btn btn-outline">
          Catalogue et coupons
        </Link>
        <Link to="/admin/comptes" className="btn btn-outline">
          <i className="fa-solid fa-users-gear" aria-hidden="true" />
          Gestion des comptes
        </Link>
      </div>

      <PaymentAlerts alerts={data.paymentAlerts || []} />

      <dl className="grid gap-[var(--s3)] sm:grid-cols-3">
        {[
          { label: "Profils à examiner", value: pendingVendors.length },
          { label: "Commandes récentes", value: data.orders.length },
          { label: "Signalements ouverts", value: openReports.length },
        ].map((item) => (
          <div key={item.label} className="card p-[var(--s4)]">
            <dt className="text-[0.85rem] text-[var(--gris)]">{item.label}</dt>
            <dd className="mt-[var(--s1)] font-titre text-[1.8rem] font-extrabold">{item.value}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="profils-titre">
        <h2 id="profils-titre" className="font-titre text-[1.3rem]">
          Profils à examiner
        </h2>
        {pendingVendors.length ? (
          <ul className="mt-[var(--s4)] space-y-[var(--s3)]">
            {pendingVendors.map((vendor) => (
              <li key={vendor.id} className="card p-[var(--s4)]">
                <p className="font-bold">
                  {vendor.name} - {vendor.commune}
                </p>
                <p className="mt-[var(--s1)] text-[0.9rem] text-[var(--gris)]">
                  {vendor.phone} - {vendor.owner_email}
                </p>
                <p className="multiligne mt-[var(--s2)] text-[0.9rem] text-[var(--gris)]">{vendor.description}</p>
                <div className="mt-[var(--s3)] flex flex-wrap gap-[var(--s2)]">
                  <button
                    type="button"
                    className="btn btn-primary h-[var(--cible-min)] px-[var(--s3)] text-[0.875rem]"
                    disabled={busy === vendor.id}
                    onClick={() =>
                      run(
                        vendor.id,
                        () =>
                          changeVendor({
                            data: { vendor_id: vendor.id, status: "publie", verified: true },
                          }),
                        "Profil publié et vérifié.",
                      )
                    }
                  >
                    Publier et vérifier
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline h-[var(--cible-min)] px-[var(--s3)] text-[0.875rem]"
                    disabled={busy === `${vendor.id}-pub`}
                    onClick={() =>
                      run(
                        `${vendor.id}-pub`,
                        () => changeVendor({ data: { vendor_id: vendor.id, status: "publie" } }),
                        "Profil publié sans badge.",
                      )
                    }
                  >
                    Publier sans badge
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger h-[var(--cible-min)] px-[var(--s3)] text-[0.875rem]"
                    disabled={busy === `${vendor.id}-ref`}
                    onClick={() =>
                      run(
                        `${vendor.id}-ref`,
                        () => changeVendor({ data: { vendor_id: vendor.id, status: "brouillon" } }),
                        "Demande renvoyée en brouillon.",
                      )
                    }
                  >
                    Refuser
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-[var(--s4)] border border-[var(--filet)] p-[var(--s4)] text-[var(--gris)]">
            Aucun profil en attente.
          </p>
        )}
      </section>

      <section aria-labelledby="signalements-titre">
        <h2 id="signalements-titre" className="font-titre text-[1.3rem]">
          Signalements
        </h2>
        {data.reports.length ? (
          <ul className="mt-[var(--s4)] space-y-[var(--s3)]">
            {data.reports.map((report) => {
              const status = REPORT_STATUS[report.status] || REPORT_STATUS.nouveau;
              return (
                <li key={report.id} className="card p-[var(--s4)]">
                  <div className="flex flex-wrap items-center justify-between gap-[var(--s3)]">
                    <p className="font-bold">
                      {report.vendor_name} - {REPORT_CATEGORY[report.category]}
                    </p>
                    <StatusBadge label={status.label} color={status.color} />
                  </div>
                  <p className="multiligne mt-[var(--s2)] text-[0.9rem]">{report.message}</p>
                  {report.contact ? (
                    <p className="mt-[var(--s1)] text-[0.85rem] text-[var(--gris)]">
                      Contact : {report.contact}
                    </p>
                  ) : null}
                  {report.status !== "traite" ? (
                    <button
                      type="button"
                      className="btn btn-outline mt-[var(--s3)] h-[var(--cible-min)] px-[var(--s3)] text-[0.875rem]"
                      disabled={busy === report.id}
                      onClick={() =>
                        run(
                          report.id,
                          () => changeReport({ data: { report_id: report.id, status: "traite" } }),
                          "Signalement traité.",
                        )
                      }
                    >
                      Marquer traité
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-[var(--s4)] border border-[var(--filet)] p-[var(--s4)] text-[var(--gris)]">
            Aucun signalement.
          </p>
        )}
      </section>

      <section aria-labelledby="commandes-admin-titre">
        <h2 id="commandes-admin-titre" className="font-titre text-[1.3rem]">
          Commandes récentes
        </h2>
        {data.orders.length ? (
          <ul className="mt-[var(--s4)] divide-y divide-[var(--filet)] border-y border-[var(--filet)]">
            {data.orders.map((order) => {
              const status = ORDER_STATUS[order.status] || ORDER_STATUS.en_attente;
              return (
                <li key={order.id} className="flex flex-wrap items-center justify-between gap-[var(--s3)] py-[var(--s3)]">
                  <div>
                    <p className="font-bold">
                      {order.reference} - {order.vendor_name}
                    </p>
                    <p className="text-[0.9rem] text-[var(--gris)]">
                      {order.mode === "retrait" ? "Retrait" : "Livraison"} - {formatXof(order.total_xof)} -{" "}
                      {order.customer_name}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-[var(--s2)]">
                    <StatusBadge label={status.label} color={status.color} />
                    <PaymentSummary order={order} />
                    {order.payment_provider === "stripe" ? <ReconcilePaymentButton orderId={order.id} /> : null}
                    <select
                      className="field h-[var(--cible-min)] w-auto text-[0.875rem]"
                      value={order.status}
                      aria-label={`Statut de la commande ${order.reference}`}
                      onChange={(event) =>
                        run(
                          order.id,
                          () =>
                            changeOrder({
                              data: { order_id: order.id, status: event.target.value },
                            }),
                          "Statut mis à jour.",
                        )
                      }
                    >
                      {Object.entries(ORDER_STATUS).map(([value, item]) => (
                        <option key={value} value={value} disabled={value !== order.status && (["en_attente", "en_attente_paiement", "paiement_en_cours", "payee", "remboursee"].includes(value) || (!isPaymentConfirmed(order) && value !== "annulee"))}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-[var(--s4)] border border-[var(--filet)] p-[var(--s4)] text-[var(--gris)]">
            Aucune commande enregistrée.
          </p>
        )}
      </section>

      <section aria-labelledby="tous-profils-titre">
        <h2 id="tous-profils-titre" className="font-titre text-[1.3rem]">
          Tous les profils
        </h2>
        <ul className="mt-[var(--s4)] divide-y divide-[var(--filet)] border-y border-[var(--filet)]">
          {data.vendors.map((vendor) => {
            const status = VENDOR_STATUS[vendor.status] || VENDOR_STATUS.en_attente;
            return (
              <li key={vendor.id} className="flex flex-wrap items-center justify-between gap-[var(--s3)] py-[var(--s3)]">
                <div>
                  <p className="font-bold">{vendor.name}</p>
                  <p className="text-[0.85rem] text-[var(--gris)]">
                    {vendor.commune} - {vendor.is_demo ? "démonstration" : "réel"}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-[var(--s2)]">
                  {vendor.verified ? <StatusBadge label="Vérifié" color="var(--lagune)" /> : null}
                  <StatusBadge label={status.label} color={status.color} />
                  <button
                    type="button"
                    className="btn btn-quiet h-[var(--cible-min)] px-[var(--s3)] text-[0.875rem]"
                    disabled={busy === `${vendor.id}-toggle`}
                    onClick={() =>
                      run(
                        `${vendor.id}-toggle`,
                        () =>
                          changeVendor({
                            data: {
                              vendor_id: vendor.id,
                              status: vendor.status === "suspendu" ? "publie" : "suspendu",
                            },
                          }),
                        vendor.status === "suspendu" ? "Profil réactivé." : "Profil suspendu.",
                      )
                    }
                  >
                    {vendor.status === "suspendu" ? "Réactiver" : "Suspendre"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline h-[var(--cible-min)] px-[var(--s3)] text-[0.875rem]"
                    aria-expanded={editing === vendor.id}
                    onClick={() => setEditing(editing === vendor.id ? "" : vendor.id)}
                  >
                    {editing === vendor.id ? "Fermer" : "Modifier"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger h-[var(--cible-min)] px-[var(--s3)] text-[0.875rem]"
                    disabled={busy === `${vendor.id}-del`}
                    onClick={async () => {
                      const sure = await ask(
                        `Supprimer définitivement « ${vendor.name} », avec sa carte et ses récompenses ?`,
                        { confirm: "Supprimer" },
                      );
                      if (!sure) return;
                      run(
                        `${vendor.id}-del`,
                        () => removeVendor({ data: { vendor_id: vendor.id } }),
                        "Point de vente supprimé.",
                      );
                    }}
                  >
                    Supprimer
                  </button>
                </div>
                {editing === vendor.id ? (
                  <div className="w-full">
                    <ProProfilePanel vendor={vendor} />
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>

      <CrownAdmin />

      <LexiconAdmin terms={data.lexicon || []} />
    </div>
  );
}