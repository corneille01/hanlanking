import { ask } from "@/lib/ask";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { assignCourier, listCourierOrders } from "@/lib/server-fns-pickup";

export const Route = createFileRoute("/_authed/admin_/livreurs")({
  ssr: false,
  loader: () => listCourierOrders(),
  head: () => ({ meta: [{ title: "Livreurs" }, { name: "robots", content: "noindex" }] }),
  errorComponent: () => <p className="p-[var(--s4)]">Accès réservé ou chargement impossible.</p>,
  component: CouriersPage,
});

function CouriersPage() {
  const orders = Route.useLoaderData();
  const router = useRouter();
  return (
    <div className="mx-auto w-full max-w-[900px] p-[var(--s4)]">
      <Link to="/admin" className="btn btn-quiet">Retour à l'administration</Link>
      <Breadcrumbs items={[{"label": "Administration", "to": "/admin"}, {"label": "Livreurs"}]} />
      <h1 className="font-titre text-[1.6rem]">Affecter les livreurs</h1>
      {orders.length ? null : <p>Aucune livraison en attente.</p>}
      {orders.map((order) => (
        <form
          key={order.id}
          className="card mt-[var(--s3)] flex flex-wrap items-end gap-[var(--s2)] p-[var(--s3)]"
          onSubmit={async (event) => {
            event.preventDefault();
            const email = new FormData(event.currentTarget).get("email");
            try {
              await assignCourier({ data: { order_id: order.id, email } });
              await router.invalidate();
            } catch (caught) {
              await ask(caught.message, { confirm: "Fermer", cancel: "" });
            }
          }}
        >
          <label className="label grow">
            {order.reference} · {order.vendor_name}
            <input className="field" type="email" name="email" required defaultValue={order.courier_email || ""} placeholder="E-mail du compte livreur" />
          </label>
          <button className="btn btn-primary">Affecter</button>
          {order.dispute ? <p role="alert" className="w-full">Contestation : {order.dispute}</p> : null}
          {order.token ? (
            <p className="w-full break-all">
              Lien à envoyer à {order.recipient} : {window.location.origin}/reception/{order.id}?t={order.token}
            </p>
          ) : null}
        </form>
      ))}
    </div>
  );
}
