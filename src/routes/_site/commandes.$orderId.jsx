import { useEffect } from "react";
import { createFileRoute, Link, notFound, useRouter } from "@tanstack/react-router";
import { getOrder } from "@/lib/server-fns";
import { formatXof } from "@/lib/format";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ORDER_STATUS } from "@/lib/order-status";
import { StatusBadge } from "@/components/StatusBadge";
import { OrderThread } from "@/components/order/OrderThread";
import { OrderTimeline } from "@/components/order/OrderTimeline";
import { PayOnlineButton } from "@/components/order/PayOnlineButton";
import { DeliveryPanel } from "@/components/order/DeliveryPanel";

export const Route = createFileRoute("/_site/commandes/$orderId")({
  validateSearch: (search) => ({
    code: typeof search.code === "string" && search.code ? search.code : undefined,
  }),
  loaderDeps: ({ search }) => ({ code: search.code }),
  loader: async ({ params, deps }) => {
    const order = await getOrder({ data: { id: params.orderId, code: deps.code } });
    if (!order) throw notFound();
    return order;
  },
  head: () => ({ meta: [{ title: "Suivi de commande — HANLAN BÉNIN" }] }),
  component: OrderPage,
});

function OrderPage() {
  const order = Route.useLoaderData();
  const { code } = Route.useSearch();
  const router = useRouter();
  const status = ORDER_STATUS[order.status] || ORDER_STATUS.en_attente_paiement;
  const awaitingPayment = order.payment_status === "en_cours";

  // La confirmation vient du prestataire : la page se rafraîchit jusqu'à
  // recevoir l'information, sans jamais décider elle-même du paiement.
  useEffect(() => {
    if (!awaitingPayment) return undefined;
    const timer = setInterval(() => router.invalidate(), 15000);
    return () => clearInterval(timer);
  }, [awaitingPayment]);

  return (
    <div className="u-container py-[var(--s6)]">
      <Breadcrumbs
        items={[
          { label: "Mes commandes", to: "/compte" },
          { label: `Commande ${order.reference}` },
        ]}
      />
      <p className="mt-[var(--s3)] text-[0.9rem] text-[var(--gris)]">Commande {order.reference}</p>
      <h1 className="mt-[var(--s2)] font-titre text-[clamp(1.8rem,4vw,2.4rem)]">
        {order.status === "remise" || order.status === "livree"
          ? "Commande remise"
          : "Commande enregistrée"}
      </h1>
      <div className="mt-[var(--s3)] flex flex-wrap items-center gap-[var(--s3)]">
        <StatusBadge label={status.label} color={status.color} />
        <span className="text-[0.9rem] text-[var(--gris)]">
          {order.mode === "retrait" ? "Retrait sur place" : "Livraison"} - {order.vendor_name}
        </span>
      </div>

      {order.is_gift ? (
        <section className="card mt-[var(--s4)] border-[var(--gari)] p-[var(--s4)] text-center">
          <h2 className="font-titre text-[1.1rem]">
            <i className="fa-solid fa-gift mr-[var(--s2)] text-[var(--kpete)]" aria-hidden="true" />
            Cadeau pour {order.recipient_name}
          </h2>
          {order.gift_message ? (
            <p className="justifie mesure mx-auto mt-[var(--s2)] text-[0.95rem]">
              « {order.gift_message} »
            </p>
          ) : null}
          <p className="aide mt-[var(--s2)]">
            Transmettez le code de retrait à {order.recipient_name}
            {order.recipient_phone ? ` (${order.recipient_phone})` : ""} : c'est cette personne qui
            se présente chez le professionnel.
          </p>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(
              `Cadeau HANLAN pour ${order.recipient_name} : ${order.reference} chez ${order.vendor_name}. Code de retrait : ${order.pickup_code}.${
                order.gift_message ? ` Message : ${order.gift_message}` : ""
              }`,
            )}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-outline mt-[var(--s3)]"
          >
            <i className="fa-brands fa-whatsapp" aria-hidden="true" />
            Envoyer le cadeau par WhatsApp
          </a>
        </section>
      ) : null}

      <div className="mt-[var(--s5)] grid gap-[var(--s5)] lg:grid-cols-[1.4fr_1fr] lg:items-start">
        <div className="space-y-[var(--s4)]">
          <section className="card p-[var(--s4)]">
            <h2 className="font-titre text-[1.15rem]">Votre code de retrait</h2>
            <p className="mt-[var(--s2)] font-mono text-[2rem] font-bold tracking-[0.2em]">
              {order.pickup_code}
            </p>
            <p className="aide mt-[var(--s2)]">
              Code à usage unique. Il peut être présenté par vous, par un proche ou par le livreur
              que vous avez choisi. Ne le partagez qu'avec la personne qui retire.
            </p>
          </section>

          <section className="card p-[var(--s4)]">
            <h2 className="font-titre text-[1.15rem]">Où en est la commande</h2>
            <OrderTimeline status={order.status} />
          </section>

          <DeliveryPanel order={order} code={code} role={order.viewer_role} />

          {order.payment_status !== "regle" &&
          order.status !== "annulee" &&
          order.status !== "remboursee" ? (
            <section className="card p-[var(--s4)]">
              <h2 className="font-titre text-[1.15rem]">Paiement</h2>
              <p className="mt-[var(--s2)] text-[0.95rem]">
                {awaitingPayment
                  ? "Paiement en cours de vérification par le prestataire. Cette page se met à jour automatiquement. Vous pouvez relancer le paiement si le formulaire ne s'est pas ouvert."
                  : "Vous pouvez régler cette commande par carte bancaire, en toute sécurité."}
              </p>
              <div className="mt-[var(--s3)]">
                <PayOnlineButton orderId={order.id} code={code} />
              </div>
              <p className="aide mt-[var(--s2)]">
                Le paiement n'est confirmé que par le prestataire, jamais par le navigateur. Le
                professionnel est prévenu dès réception.
              </p>
            </section>
          ) : null}

          <section className="card p-[var(--s4)]">
            <h2 className="font-titre text-[1.15rem]">Détail</h2>
            <ul className="mt-[var(--s3)] divide-y divide-[var(--filet)] text-[0.95rem]">
              {(order.menu?.lines || []).map((line, index) => (
                <li
                  key={`${line.label}-${index}`}
                  className="flex items-start justify-between gap-[var(--s3)] py-[var(--s2)]"
                >
                  <span>
                    {line.label}
                    {line.detail ? (
                      <span className="block text-[0.8rem] text-[var(--gris)]">{line.detail}</span>
                    ) : null}
                  </span>
                  <span className="whitespace-nowrap font-bold">{formatXof(line.amount_xof)}</span>
                </li>
              ))}
            </ul>
            {order.menu?.lines?.length ? null : (
              <p className="aide mt-[var(--s2)]">
                Le détail de cette composition n'est pas disponible.
              </p>
            )}
            <div className="mt-[var(--s3)] space-y-[var(--s2)] border-t border-[var(--filet)] pt-[var(--s3)] text-[0.95rem]">
              <div className="flex justify-between">
                <span className="text-[var(--gris)]">Sous-total</span>
                <span className="font-bold">{formatXof(order.subtotal_xof)}</span>
              </div>
              <div className="flex justify-between gap-[var(--s3)]">
                <span className="text-[var(--gris)]">Livraison</span>
                <span className="text-right text-[var(--gris)]">
                  Par votre livreur, sans frais prélevés par la plateforme
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold">Total</span>
                <span className="font-bold">{formatXof(order.total_xof)}</span>
              </div>
              {order.crowns_earned > 0 ? (
                <p className="text-[0.9rem] text-[var(--piment)]">
                  <i className="fa-solid fa-crown mr-[var(--s2)]" aria-hidden="true" />
                  {order.crowns_earned} cochons crédités sur votre compte Roi cochon.
                </p>
              ) : null}
              <p className="aide">
                Paiement{" "}
                {order.payment_method === "en_ligne"
                  ? "en ligne"
                  : order.payment_method === "au_retrait"
                    ? "au retrait"
                    : "à la livraison"}
                {" · "}
                {order.payment_status === "regle"
                  ? "réglé"
                  : order.payment_status === "rembourse"
                    ? "remboursé"
                    : order.payment_status === "en_cours"
                      ? "en cours de vérification"
                      : "à régler"}
                .
                {order.payment_method === "en_ligne"
                  ? ""
                  : " Aucun paiement en ligne n'a été effectué."}
              </p>
            </div>
          </section>

          <OrderThread
            orderId={order.id}
            code={code}
            vendorName={order.vendor_name}
          />
        </div>

        <aside className="card space-y-[var(--s3)] p-[var(--s4)]">
          <h2 className="font-titre text-[1.15rem]">Informations pratiques</h2>
          <p className="text-[0.95rem]">
            <strong>Client :</strong> {order.customer_name}
            <br />
            <strong>Téléphone :</strong> {order.customer_phone}
          </p>
          {order.is_gift ? (
            <p className="text-[0.95rem]">
              <strong>Bénéficiaire du cadeau :</strong> {order.recipient_name}
              {order.recipient_phone ? ` · ${order.recipient_phone}` : ""}
            </p>
          ) : null}
          {order.pickup_contact ? (
            <p className="text-[0.95rem]">
              <strong>Retiré par :</strong> {order.pickup_contact}
            </p>
          ) : null}
          {order.courier_name ? (
            <p className="text-[0.95rem]">
              <strong>Livreur :</strong> {order.courier_name}
              {order.courier_phone ? ` · ${order.courier_phone}` : ""}
            </p>
          ) : null}
          {order.delivery_quartier ? (
            <p className="text-[0.95rem]">
              <strong>Livraison :</strong> {order.delivery_quartier}
              {order.delivery_landmark ? ` — ${order.delivery_landmark}` : ""}
            </p>
          ) : null}
          {order.scheduled_for ? (
            <p className="text-[0.95rem]">
              <strong>Créneau :</strong> {order.scheduled_for}
            </p>
          ) : null}
          <p className="aide">
            <i className="fa-solid fa-comment-dots mr-[var(--s2)]" aria-hidden="true" />
            Les coordonnées du professionnel ne sont pas publiées : écrivez-lui dans la conversation
            ci-contre.
          </p>
          <Link
            to="/assistant"
            search={{ order: order.reference, code }}
            className="btn btn-primary w-full text-[0.9rem]"
          >
            <i className="fa-solid fa-comments mr-[var(--s2)]" aria-hidden="true" />
            Demander à l'assistant
          </Link>
          <Link to="/vendeurs" className="btn btn-quiet w-full text-[0.9rem]">
            Continuer mes achats
          </Link>
          <p className="aide">
            Conservez cette page ou son adresse pour suivre la commande. Le code de suivi y est
            rattaché.
          </p>
        </aside>
      </div>
    </div>
  );
}