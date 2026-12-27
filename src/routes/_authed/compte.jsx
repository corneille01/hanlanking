import { createFileRoute, Link } from "@tanstack/react-router";
import { listMyOrders } from "@/lib/server-fns";
import { formatXof } from "@/lib/format";
import { ORDER_STATUS } from "@/lib/order-status";
import { StatusBadge } from "@/components/StatusBadge";
import { EmptyState } from "@/components/EmptyState";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import DeleteAccountSection from "@/components/account/DeleteAccountSection";
import { InfoHint } from "@/components/InfoHint";

export const Route = createFileRoute("/_authed/compte")({
  loader: () => listMyOrders(),
  head: () => ({ meta: [{ title: "Mon compte — HANLAN BÉNIN" }] }),
  component: AccountPage,
});

function AccountPage() {
  const { orders } = Route.useLoaderData();
  const { user } = Route.useRouteContext();

  return (
    <div className="mx-auto w-full max-w-[900px] px-[var(--s4)] py-[var(--s6)]">
      <Breadcrumbs items={[{ label: "Mon compte" }]} />
      <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.7rem,4vw,2.3rem)]">Mon compte</h1>
      <p className="mt-[var(--s2)] text-[var(--gris)]">{user?.email}</p>

      {/* Deux boutons par ligne sur téléphone, le troisième (ou le dernier)
          centré sur la ligne suivante ; alignement normal dès la tablette. */}
      <div className="mt-[var(--s5)] flex flex-wrap justify-center gap-[var(--s2)]">
        <Link to="/" className="btn btn-outline w-[calc(50%-4px)] text-[0.9rem] sm:w-auto">
          <i className="fa-solid fa-house" aria-hidden="true" />
          Retour à l'accueil
        </Link>
        <Link
          to="/tableau-de-bord"
          className="btn btn-primary w-[calc(50%-4px)] text-[0.9rem] sm:w-auto"
        >
          <i className="fa-solid fa-chart-line" aria-hidden="true" />
          Mon tableau de bord
        </Link>
        <Link to="/couronnes" className="btn btn-gari w-[calc(50%-4px)] text-[0.9rem] sm:w-auto">
          <i className="fa-solid fa-crown" aria-hidden="true" />
          Mon Roi cochon
        </Link>
        <Link to="/pro" className="btn btn-outline w-[calc(50%-4px)] text-[0.9rem] sm:w-auto">
          <i className="fa-solid fa-shop" aria-hidden="true" />
          Espace pro
        </Link>
        <span className="flex w-full items-center justify-center gap-[var(--s1)] sm:w-auto">
          <Link
            to="/pro/nouveau"
            className="btn btn-gari text-[0.9rem] sm:w-auto"
          >
            <i className="fa-solid fa-plus" aria-hidden="true" />
            Enregistrer un PDV
          </Link>
          <InfoHint label="Qu'est-ce qu'un PDV ?">
            Un PDV est un point de vente : un établissement précis, avec sa propre adresse, sa
            carte, ses commandes et ses statistiques.
          </InfoHint>
        </span>
        {user?.role === "admin" ? (
          <Link to="/admin" className="btn btn-outline w-[calc(50%-4px)] text-[0.9rem] sm:w-auto">
            <i className="fa-solid fa-users-gear" aria-hidden="true" />
            Administration
          </Link>
        ) : null}
      </div>

      <h2 className="mt-[var(--s7)] font-titre text-[1.4rem]">Mes commandes</h2>
      {orders.length ? (
        <ul className="mt-[var(--s4)] divide-y divide-[var(--filet)] border-y border-[var(--filet)]">
          {orders.map((order) => {
            const status = ORDER_STATUS[order.status] || ORDER_STATUS.en_attente;
            return (
              <li key={order.id} className="flex flex-wrap items-center justify-between gap-[var(--s3)] py-[var(--s4)]">
                <div>
                  <p className="font-bold">
                    {order.reference} · {order.vendor_name}
                  </p>
                  <p className="text-[0.9rem] text-[var(--gris)]">
                    {order.mode === "retrait" ? "Retrait" : "Livraison"} · {formatXof(order.total_xof)}
                  </p>
                </div>
                <div className="flex items-center gap-[var(--s3)]">
                  <StatusBadge label={status.label} color={status.color} />
                  <Link
                    to="/commandes/$orderId"
                    params={{ orderId: order.id }}
                    search={{ code: order.access_code }}
                    className="btn btn-outline h-[var(--cible-min)] px-[var(--s3)] text-[0.875rem]"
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
        <div className="mt-[var(--s4)]">
          <EmptyState
            title="Aucune commande pour le moment"
            text="Vos commandes passées avec ce compte apparaîtront ici."
            action={
              <Link to="/vendeurs" className="btn btn-primary">
                <i className="fa-solid fa-store" aria-hidden="true" />
                Découvrir les professionnels
              </Link>
            }
          />
        </div>
      )}

      <DeleteAccountSection />
    </div>
  );
}