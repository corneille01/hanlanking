import { ask } from "@/lib/ask";
import { useEffect, useState } from "react";
import { Link, useRouter, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { deleteVendor, setOrderStatus, setVendorOpen } from "@/lib/server-fns";
import { base44 } from "@/api/base44Client";
import { ORDER_STATUS, VENDOR_STATUS, nextStatus } from "@/lib/order-status";
import { formatXof } from "@/lib/format";
import { StatusBadge } from "@/components/StatusBadge";
import { OrderThread } from "@/components/order/OrderThread";
import { ProMenuEditor } from "@/components/pro/ProMenuEditor";
import { ProProfilePanel } from "@/components/pro/ProProfilePanel";
import { ProStats } from "@/components/pro/ProStats";
import { ProCrowns } from "@/components/pro/ProCrowns";
import { InfoHint } from "@/components/InfoHint";

export function ProDashboard({ data }) {
  const { vendor, products, orders } = data;
  const router = useRouter();
  const toggleOpen = useServerFn(setVendorOpen);
  const removeVendor = useServerFn(deleteVendor);
  const navigate = useNavigate();
  const changeStatus = useServerFn(setOrderStatus);
  const [busy, setBusy] = useState("");
  const [openThread, setOpenThread] = useState("");
  const [tab, setTab] = useState("commandes");
  // Vue locale : l'écran réagit immédiatement, puis se recale sur le serveur.
  const [ordersView, setOrdersView] = useState(orders);
  const [isOpen, setIsOpen] = useState(Boolean(vendor.is_open));

  useEffect(() => {
    setOrdersView(orders);
  }, [orders]);
  useEffect(() => base44.entities.Notification.subscribe((event) => {
    if (event.type === "create" && event.data?.user_email === vendor.owner_email && event.data?.action_url === "/pro") router.invalidate();
  }), [vendor.owner_email, router]);

  useEffect(() => {
    setIsOpen(Boolean(vendor.is_open));
  }, [vendor]);

  const status = VENDOR_STATUS[vendor.status] || VENDOR_STATUS.en_attente;
  const pendingCount = Number(data.stats?.toPrepare || 0) + Number(data.stats?.ready || 0);

  const run = async (key, action, message, rollback) => {
    setBusy(key);
    try {
      await action();
      toast.success(message);
      await router.invalidate();
    } catch (caught) {
      rollback?.();
      toast.error(caught?.message || "L'action n'a pas pu être enregistrée.");
    } finally {
      setBusy("");
    }
  };

  const deleteVendors = async (list) => {
    const what = list.length > 1 ? `vos ${list.length} points de vente` : `« ${list[0].name} »`;
    const sure = await ask(
      `Supprimer définitivement ${what}, avec la carte et les récompenses ? Cette action est irréversible.`,
      { confirm: "Supprimer" },
    );
    if (!sure) return;
    setBusy("delete");
    let done = 0;
    try {
      for (const item of list) {
        await removeVendor({ data: { vendor_id: item.id } });
        done += 1;
      }
      toast.success(list.length > 1 ? "Points de vente supprimés." : "Point de vente supprimé.");
    } catch (caught) {
      toast.error(caught?.message || "La suppression a échoué.");
    } finally {
      setBusy("");
      if (done) {
        await navigate({ to: "/pro", search: {} });
        await router.invalidate();
      }
    }
  };

  const setOrderStatusLocally = (orderId, nextStatusValue) =>
    setOrdersView((current) =>
      current.map((item) => (item.id === orderId ? { ...item, status: nextStatusValue } : item)),
    );

  const TABS = [
    { key: "commandes", label: "Commandes", icon: "fa-receipt" },
    { key: "carte", label: "Ma carte", icon: "fa-utensils" },
    { key: "fiche", label: "Ma fiche", icon: "fa-store" },
    { key: "cochons", label: "Roi cochon", icon: "fa-crown" },
  ];

  return (
    <div className="mt-[var(--s5)] space-y-[var(--s5)]">
      {data.vendors?.length > 1 ? (
        <section className="card p-[var(--s4)]" aria-label="Mes points de vente">
          <p className="font-bold">Mes points de vente ({data.vendors.length})</p>
          <div className="mt-[var(--s3)] flex flex-wrap justify-center gap-[var(--s2)]">
            {data.vendors.map((item) => (
              <Link
                key={item.id}
                to="/pro"
                search={{ pdv: item.id }}
                className={
                  item.id === vendor.id
                    ? "btn btn-primary text-[0.9rem]"
                    : "btn btn-outline text-[0.9rem]"
                }
              >
                <i className="fa-solid fa-store" aria-hidden="true" />
                {item.name}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="card flex flex-wrap items-center justify-between gap-[var(--s4)] p-[var(--s5)]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-[var(--s3)]">
            <h2 className="break-words font-titre text-[1.4rem]">{vendor.name}</h2>
            <StatusBadge label={status.label} color={status.color} />
            {vendor.verified ? <StatusBadge label="Profil vérifié" color="var(--lagune)" /> : null}
          </div>
          <p className="justifie mt-[var(--s2)] break-words text-[0.95rem] text-[var(--gris)]">
            {vendor.commune}
            {vendor.quartier ? ` - ${vendor.quartier}` : ""} - {pendingCount} commande
            {pendingCount > 1 ? "s" : ""} à traiter
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-[var(--s2)]">
          <span className="inline-flex items-center gap-[var(--s1)]">
            <Link to="/pro/nouveau" className="btn btn-gari text-[0.9rem]">
              <i className="fa-solid fa-plus" aria-hidden="true" />
              Enregistrer un PDV
            </Link>
            <InfoHint label="Qu'est-ce qu'un PDV ?">
              Un PDV est un point de vente : un établissement précis, avec sa propre adresse, sa
              carte, ses commandes et ses statistiques.
            </InfoHint>
          </span>
          <Link
            to="/pro/statistiques"
            search={{ pdv: vendor.id }}
            className="btn btn-outline text-[0.9rem]"
          >
            <i className="fa-solid fa-chart-line" aria-hidden="true" />
            Mes statistiques
          </Link>
          <button
            type="button"
            className={isOpen ? "btn btn-gari" : "btn btn-outline"}
            aria-pressed={isOpen}
            disabled={busy === "open" || vendor.status === "suspendu"}
            onClick={() => {
              const next = !isOpen;
              setIsOpen(next);
              run(
                "open",
                () => toggleOpen({ data: { is_open: next, vendor_id: vendor.id } }),
                next ? "Vous prenez les commandes." : "Les commandes sont fermées.",
                () => setIsOpen(!next),
              );
            }}
          >
            <i className="fa-solid fa-fire" aria-hidden="true" />
            {isOpen && vendor.status !== "suspendu" ? "Prendre les commandes : oui" : "Prendre les commandes : non"}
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
        <p className="justifie border border-[var(--gari)] p-[var(--s4)] text-[0.95rem]">
          <i className="fa-solid fa-hourglass-half mr-[var(--s2)]" aria-hidden="true" />
          {vendor.status === "suspendu"
            ? "Votre fiche est suspendue : elle n'est plus visible et ne prend plus de commandes. Contactez la modération."
            : "Votre fiche est en cours d'examen. Elle deviendra publique après validation par un modérateur."}
        </p>
      ) : null}

      <ProStats stats={data.stats} />

      {data.totals ? (
        <section className="card p-[var(--s4)]" aria-label="Résultats cumulés">
          <h2 className="font-titre text-[1.1rem]">Tous mes établissements</h2>
          <p className="aide mt-[var(--s2)]">
            Résultats cumulés de vos {data.totals.vendors} points de vente, sur les commandes dont le
            paiement est confirmé.
          </p>
          <div className="mt-[var(--s3)] grid grid-cols-2 gap-[var(--s3)] sm:grid-cols-4">
            <div>
              <p className="text-[0.8rem] text-[var(--gris)]">Chiffre d'affaires</p>
              <p className="font-titre font-bold">{formatXof(data.totals.revenue_xof)}</p>
            </div>
            <div>
              <p className="text-[0.8rem] text-[var(--gris)]">Commandes payées</p>
              <p className="font-titre font-bold">{data.totals.paid}</p>
            </div>
            <div>
              <p className="text-[0.8rem] text-[var(--gris)]">À préparer</p>
              <p className="font-titre font-bold">{data.totals.toPrepare}</p>
            </div>
            <div>
              <p className="text-[0.8rem] text-[var(--gris)]">Prêtes</p>
              <p className="font-titre font-bold">{data.totals.ready}</p>
            </div>
          </div>
        </section>
      ) : null}

      <div className="flex flex-wrap gap-[var(--s2)]" role="tablist" aria-label="Espace professionnel">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            className={tab === item.key ? "btn btn-primary text-[0.9rem]" : "btn btn-outline text-[0.9rem]"}
            onClick={() => setTab(item.key)}
          >
            <i className={`fa-solid ${item.icon}`} aria-hidden="true" />
            {item.label}
          </button>
        ))}
      </div>

      {tab === "commandes" ? (
        <section aria-labelledby="commandes-titre">
          <h2 id="commandes-titre" className="font-titre text-[1.3rem]">
            Commandes
          </h2>
          <p className="aide justifie mt-[var(--s2)]">
            Vous ne voyez ici que les commandes dont le paiement a été confirmé par le prestataire.
            {data.stats?.awaitingPayment
              ? ` ${data.stats.awaitingPayment} commande(s) attendent encore le paiement du client.`
              : ""}
          </p>
          {ordersView.length ? (
            <ul className="mt-[var(--s4)] space-y-[var(--s3)]">
              {ordersView.map((order) => {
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
                          {order.mode === "retrait" ? "Retrait" : "Livraison"} - {order.customer_name} -{" "}
                          {order.customer_phone}
                        </p>
                      </div>
                      <StatusBadge label={orderStatus.label} color={orderStatus.color} />
                    </div>
                    <ul className="mt-[var(--s3)] divide-y divide-[var(--filet)] text-[0.9rem]">
                      {(order.menu?.lines || []).map((line, index) => (
                        <li
                          key={`${line.label}-${index}`}
                          className="flex justify-between gap-[var(--s3)] py-[2px] text-[var(--gris)]"
                        >
                          <span className="min-w-0 break-words">
                            {line.label}
                            {line.detail ? ` · ${line.detail}` : ""}
                          </span>
                          <span className="whitespace-nowrap">{formatXof(line.amount_xof)}</span>
                        </li>
                      ))}
                    </ul>
                    {/* Récapitulatif façon reçu : le professionnel voit ce qui a
                        été payé, ligne par ligne, avant de préparer. */}
                    <div className="mt-[var(--s2)] space-y-[var(--s1)] border-t border-[var(--filet)] pt-[var(--s2)] text-[0.9rem]">
                      <div className="flex justify-between gap-[var(--s3)]">
                        <span className="text-[var(--gris)]">Sous-total</span>
                        <span>{formatXof(order.subtotal_xof)}</span>
                      </div>
                      {Number(order.delivery_client_fee_xof) > 0 ? (
                        <div className="flex justify-between gap-[var(--s3)]">
                          <span className="text-[var(--gris)]">Livraison</span>
                          <span>{formatXof(order.delivery_client_fee_xof)}</span>
                        </div>
                      ) : null}
                      <div className="flex justify-between gap-[var(--s3)] font-bold">
                        <span>Total payé</span>
                        <span>{formatXof(order.total_xof)}</span>
                      </div>
                      <p className="aide">
                        {order.payment_provider
                          ? `Réglé par ${order.payment_provider}`
                          : "Paiement confirmé"}
                        {order.is_gift ? ` - cadeau pour ${order.recipient_name}` : ""}
                      </p>
                    </div>
                    {order.customer_note ? (
                      <p className="mt-[var(--s2)] text-[0.9rem]">
                        <strong>Précision :</strong> {order.customer_note}
                      </p>
                    ) : null}
                    {order.courier_name ? (
                      <p className="mt-[var(--s2)] text-[0.9rem]">
                        <strong>Livreur du client :</strong> {order.courier_name} ·{" "}
                        {order.courier_phone}
                      </p>
                    ) : null}
                    <div className="mt-[var(--s3)] flex flex-wrap gap-[var(--s2)]">
                      <button
                        type="button"
                        className="btn btn-outline h-[var(--cible-min)] px-[var(--s3)] text-[0.875rem]"
                        onClick={() => setOpenThread(openThread === order.id ? "" : order.id)}
                      >
                        <i className="fa-solid fa-comment-dots" aria-hidden="true" />
                        {openThread === order.id ? "Fermer la conversation" : "Conversation"}
                      </button>
                      {order.mode === "livraison" ? (
                        <Link
                          to="/commandes/$orderId"
                          params={{ orderId: order.id }}
                          search={{ code: order.access_code }}
                          className="btn btn-outline h-[var(--cible-min)] px-[var(--s3)] text-[0.875rem]"
                        >
                          <i className="fa-solid fa-motorcycle" aria-hidden="true" />
                          Livraison
                        </Link>
                      ) : null}
                      {following ? (
                        <button
                          type="button"
                          className="btn btn-primary h-[var(--cible-min)] px-[var(--s3)] text-[0.875rem]"
                          disabled={busy === order.id}
                          onClick={async () => {
                            // Clôturer une commande exige le code présenté par le client.
                            let code = "";
                            if (following === "remise" || following === "livree") {
                              code =
                                (await ask(`Code de retrait présenté par le client pour ${order.reference} :`, { input: true })) || "";
                              if (!code.trim()) return;
                            }
                            const previous = order.status;
                            setOrderStatusLocally(order.id, following);
                            run(
                              order.id,
                              () =>
                                changeStatus({
                                  data: { order_id: order.id, status: following, pickup_code: code },
                                }),
                              "Statut de la commande mis à jour.",
                              () => setOrderStatusLocally(order.id, previous),
                            );
                          }}
                        >
                          {following === "acceptee" ? "Accepter la commande" : `Marquer « ${ORDER_STATUS[following].label} »`}
                        </button>
                      ) : null}
                      {order.status !== "annulee" && order.status !== "remise" ? (
                        <button
                          type="button"
                          className="btn btn-danger h-[var(--cible-min)] px-[var(--s3)] text-[0.875rem]"
                          disabled={busy === `${order.id}-cancel`}
                          onClick={() => {
                            const previous = order.status;
                            setOrderStatusLocally(order.id, "annulee");
                            run(
                              `${order.id}-cancel`,
                              () => changeStatus({ data: { order_id: order.id, status: "annulee" } }),
                              "Commande annulée.",
                              () => setOrderStatusLocally(order.id, previous),
                            );
                          }}
                        >
                          Annuler
                        </button>
                      ) : null}
                    </div>
                    {openThread === order.id ? (
                      <div className="mt-[var(--s3)]">
                        <OrderThread orderId={order.id} side="pro" vendorName={vendor.name} />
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
      ) : null}

      {tab === "carte" ? (
        <section aria-labelledby="carte-pro-titre">
          <h2 id="carte-pro-titre" className="font-titre text-[1.3rem]">
            Ma carte
          </h2>
          <p className="aide justifie mt-[var(--s2)]">
            Les prix enregistrés ici s'affichent immédiatement sur votre fiche publique.
          </p>
          <div className="mt-[var(--s4)]">
            <ProMenuEditor key={vendor.id} products={products} vendorId={vendor.id} />
          </div>
        </section>
      ) : null}

      {tab === "cochons" ? (
        <section aria-labelledby="cochons-pro-titre">
          <h2 id="cochons-pro-titre" className="font-titre text-[1.3rem]">
            Mon Roi cochon
          </h2>
          <p className="aide justifie mt-[var(--s2)]">
            Vous choisissez les produits de votre carte offerts en récompense et les quantités
            réservées. La plateforme fixe le coût en cochons.
          </p>
          <div className="mt-[var(--s4)]">
            <ProCrowns key={vendor.id} vendorId={vendor.id} />
          </div>
        </section>
      ) : null}

      {tab === "fiche" ? (
        <section aria-labelledby="fiche-pro-titre">
          <h2 id="fiche-pro-titre" className="font-titre text-[1.3rem]">
            Ma fiche
          </h2>
          <div className="mt-[var(--s4)]">
            <ProProfilePanel key={vendor.id} vendor={vendor} />
          </div>
          <div className="mt-[var(--s5)] flex flex-wrap gap-[var(--s2)] border-t border-[var(--filet)] pt-[var(--s4)]">
            <button
              type="button"
              className="btn btn-danger text-[0.875rem]"
              disabled={busy === "delete"}
              onClick={() => deleteVendors([vendor])}
            >
              Supprimer ce point de vente
            </button>
            {data.vendors.length > 1 ? (
              <button
                type="button"
                className="btn btn-danger text-[0.875rem]"
                disabled={busy === "delete"}
                onClick={() => deleteVendors(data.vendors)}
              >
                Supprimer tous mes points de vente
              </button>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}