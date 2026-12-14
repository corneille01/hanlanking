import { useState } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { setOrderStatus, setProductAvailability, setVendorOpen } from "@/lib/server-fns";
import { ORDER_STATUS, VENDOR_STATUS, nextStatus } from "@/lib/order-status";
import { formatXof } from "@/lib/format";
import { StatusBadge } from "@/components/StatusBadge";
import { OrderThread } from "@/components/order/OrderThread";

export function ProDashboard({ data }) {
  const { vendor, products, orders } = data;
  const router = useRouter();
  const toggleOpen = useServerFn(setVendorOpen);
  const toggleProduct = useServerFn(setProductAvailability);
  const changeStatus = useServerFn(setOrderStatus);
  const [busy, setBusy] = useState("");
  const [openThread, setOpenThread] = useState("");

  const status = VENDOR_STATUS[vendor.status] || VENDOR_STATUS.en_attente;
  const pendingOrders = orders.filter((order) =>
    ["en_attente", "acceptee", "en_preparation", "prete"].includes(order.status),
  );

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
      <section className="card flex flex-wrap items-center justify-between gap-[var(--s4)] p-[var(--s5)]">
        <div>
          <div className="flex flex-wrap items-center gap-[var(--s3)]">
            <h2 className="font-titre text-[1.4rem]">{vendor.name}</h2>
            <StatusBadge label={status.label} color={status.color} />
            {vendor.verified ? <StatusBadge label="Profil vérifié" color="var(--lagune)" /> : null}
          </div>
          <p className="mt-[var(--s2)] text-[0.95rem] text-[var(--gris)]">
            {vendor.commune}
            {vendor.quartier ? ` · ${vendor.quartier}` : ""} · {pendingOrders.length} commande
            {pendingOrders.length > 1 ? "s" : ""} à traiter
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-[var(--s2)]">
          <button
            type="button"
            className={vendor.is_open ? "btn btn-gari" : "btn btn-outline"}
            aria-pressed={Boolean(vendor.is_open)}
            disabled={busy === "open"}
            onClick={() =>
              run(
                "open",
                () => toggleOpen({ data: { is_open: !vendor.is_open } }),
                vendor.is_open ? "Les commandes sont fermées." : "Vous prenez les commandes.",
              )
            }
          >
            <i className="fa-solid fa-fire" aria-hidden="true" />
            {vendor.is_open ? "Prendre les commandes : oui" : "Prendre les commandes : non"}
          </button>
          {vendor.status === "publie" ? (
            <Link
              to="/vendeurs/$slug"
              params={{ slug: vendor.slug }}
              className="btn btn-outline text-[0.9rem]"
            >
              Voir ma fiche
            </Link>
          ) : null}
        </div>
      </section>

      {vendor.status !== "publie" ? (
        <p className="border border-[var(--gari)] p-[var(--s4)] text-[0.95rem]">
          <i className="fa-solid fa-hourglass-half mr-[var(--s2)]" aria-hidden="true" />
          Votre fiche est en cours d'examen. Elle deviendra publique après validation par un
          modérateur.
        </p>
      ) : null}

      <section aria-labelledby="commandes-titre">
        <h2 id="commandes-titre" className="font-titre text-[1.3rem]">
          Commandes
        </h2>
        {orders.length ? (
          <ul className="mt-[var(--s4)] space-y-[var(--s3)]">
            {orders.map((order) => {
              const orderStatus = ORDER_STATUS[order.status] || ORDER_STATUS.en_attente;
              const following = nextStatus(order.status);
              return (
                <li key={order.id} className="card p-[var(--s4)]">
                  <div className="flex flex-wrap items-center justify-between gap-[var(--s3)]">
                    <div>
                      <p className="font-bold">
                        {order.reference} · {formatXof(order.total_xof)}
                      </p>
                      <p className="text-[0.9rem] text-[var(--gris)]">
                        {order.mode === "retrait" ? "Retrait" : "Livraison"} · {order.customer_name} ·{" "}
                        {order.customer_phone}
                      </p>
                    </div>
                    <StatusBadge label={orderStatus.label} color={orderStatus.color} />
                  </div>
                  <ul className="mt-[var(--s3)] text-[0.9rem] text-[var(--gris)]">
                    {(order.items || []).map((item, index) => (
                      <li key={`${item.product_id}-${index}`}>
                        {item.qty} × {item.name}
                        {item.options?.length ? ` (${item.options.map((o) => o.name).join(", ")})` : ""}
                      </li>
                    ))}
                  </ul>
                  {order.customer_note ? (
                    <p className="mt-[var(--s2)] text-[0.9rem]">
                      <strong>Précision :</strong> {order.customer_note}
                    </p>
                  ) : null}
                  {order.courier_name ? (
                    <p className="mt-[var(--s2)] text-[0.9rem]">
                      <strong>Livreur du client :</strong> {order.courier_name} · {order.courier_phone}
                    </p>
                  ) : null}
                  <div className="mt-[var(--s3)] flex flex-wrap gap-[var(--s2)]">
                    <button
                      type="button"
                      className="btn btn-outline h-[40px] px-[var(--s3)] text-[0.85rem]"
                      onClick={() => setOpenThread(openThread === order.id ? "" : order.id)}
                    >
                      <i className="fa-solid fa-comment-dots" aria-hidden="true" />
                      {openThread === order.id ? "Fermer la conversation" : "Conversation"}
                    </button>
                    {following ? (
                      <button
                        type="button"
                        className="btn btn-primary h-[40px] px-[var(--s3)] text-[0.85rem]"
                        disabled={busy === order.id}
                        onClick={() =>
                          run(
                            order.id,
                            () => changeStatus({ data: { order_id: order.id, status: following } }),
                            "Statut de la commande mis à jour.",
                          )
                        }
                      >
                        Marquer « {ORDER_STATUS[following].label} »
                      </button>
                    ) : null}
                    {order.status !== "annulee" && order.status !== "remise" ? (
                      <button
                        type="button"
                        className="btn btn-danger h-[40px] px-[var(--s3)] text-[0.85rem]"
                        disabled={busy === `${order.id}-cancel`}
                        onClick={() =>
                          run(
                            `${order.id}-cancel`,
                            () => changeStatus({ data: { order_id: order.id, status: "annulee" } }),
                            "Commande annulée.",
                          )
                        }
                      >
                        Annuler
                      </button>
                    ) : null}
                  </div>
                  {openThread === order.id ? (
                    <div className="mt-[var(--s3)]">
                      <OrderThread
                        orderId={order.id}
                        side="pro"
                        vendorName={vendor.name}
                      />
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-[var(--s4)] border border-[var(--filet)] p-[var(--s4)] text-[var(--gris)]">
            Aucune commande pour le moment.
          </p>
        )}
      </section>

      <section aria-labelledby="carte-pro-titre">
        <h2 id="carte-pro-titre" className="font-titre text-[1.3rem]">
          Ma carte
        </h2>
        {products.length ? (
          <ul className="mt-[var(--s4)] divide-y divide-[var(--filet)] border-y border-[var(--filet)]">
            {products.map((product) => (
              <li key={product.id} className="flex flex-wrap items-center justify-between gap-[var(--s3)] py-[var(--s3)]">
                <div>
                  <p className="font-bold">{product.name}</p>
                  <p className="text-[0.9rem] text-[var(--gris)]">
                    {formatXof(product.price_xof)} ·{" "}
                    {product.is_available === false ? "indisponible" : "disponible"}
                  </p>
                </div>
                <button
                  type="button"
                  className={product.is_available === false ? "btn btn-outline h-[40px] px-[var(--s3)] text-[0.85rem]" : "btn btn-gari h-[40px] px-[var(--s3)] text-[0.85rem]"}
                  disabled={busy === product.id}
                  onClick={() =>
                    run(
                      product.id,
                      () =>
                        toggleProduct({
                          data: { product_id: product.id, is_available: product.is_available === false },
                        }),
                      product.is_available === false
                        ? "Article remis en vente."
                        : "Article marqué indisponible.",
                    )
                  }
                >
                  {product.is_available === false ? "Rendre disponible" : "Marquer indisponible"}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-[var(--s4)] border border-[var(--filet)] p-[var(--s4)] text-[var(--gris)]">
            Votre carte n'est pas encore renseignée. Elle est préparée avec l'équipe lors de la
            validation du profil.
          </p>
        )}
      </section>
    </div>
  );
}