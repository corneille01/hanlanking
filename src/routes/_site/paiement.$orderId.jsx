import { CheckoutSteps } from "@/components/order/CheckoutSteps";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { getOrder } from "@/lib/server-fns";
import { formatXof } from "@/lib/format";
import OrderPaymentSection from "@/components/order/OrderPaymentSection";

export const Route = createFileRoute("/_site/paiement/$orderId")({
  ssr: false,
  validateSearch: (search) => ({
    code: typeof search.code === "string" && search.code ? search.code : undefined,
  }),
  loaderDeps: ({ search }) => ({ code: search.code }),
  loader: async ({ params, deps }) => {
    const order = await getOrder({ data: { id: params.orderId, code: deps.code } });
    if (!order) throw notFound();
    return order;
  },
  head: () => ({ meta: [{ title: "Paiement — HANLAN BÉNIN" }, { name: "robots", content: "noindex" }] }),
  component: PaymentPage,
});

function PaymentPage() {
  const order = Route.useLoaderData();
  const { code } = Route.useSearch();
  const subtotal = Number(order.subtotal_xof || 0);
  const discount = Number(order.discount_xof || 0);
  const delivery = Math.max(0, Number(order.total_xof || 0) - subtotal + discount);
  const line = (label, value) => (
    <div className="flex justify-between gap-[var(--s3)] py-1">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );

  return (
    <div className="u-container py-[var(--s6)]">
      <Breadcrumbs
        items={[
          {
            label: `Commande ${order.reference}`,
            ...(code
              ? {
                  to: "/commandes/$orderId",
                  params: { orderId: order.id },
                  search: { code },
                }
              : {}),
          },
          { label: "Paiement" },
        ]}
      />
      <CheckoutSteps current={3} paid={order.payment_status === "regle"} />
      <h1 className="font-titre text-[clamp(1.8rem,4vw,2.4rem)]">Paiement</h1>
      <p>Commande {order.reference} · {order.vendor_name}</p>
      <div className="mt-[var(--s4)] grid items-start gap-[var(--s4)] md:grid-cols-2">
        <section className="card p-4">
          <h2 className="font-titre text-lg">Récapitulatif</h2>
          <dl>
            {line("Sous-total", formatXof(subtotal))}
            {discount > 0 ? line("Remise", `- ${formatXof(discount)}`) : null}
            {delivery > 0 ? line("Livraison", formatXof(delivery)) : null}
            <div className="mt-2 border-t border-[var(--filet)] pt-2 font-bold">
              {line("Total à payer", formatXof(order.total_xof))}
            </div>
          </dl>
        </section>
        <div className="min-w-0 space-y-3">
          <OrderPaymentSection order={order} code={code} />
          <Link to="/commandes/$orderId" params={{ orderId: order.id }} search={{ code }} className="btn btn-quiet w-full">
            Suivre ma commande
          </Link>
        </div>
      </div>
    </div>
  );
}
