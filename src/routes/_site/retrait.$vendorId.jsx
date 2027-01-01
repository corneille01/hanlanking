import { Check } from "lucide-react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { confirmPickup, listPickups } from "@/lib/server-fns-pickup";
import { readOrderAccess } from "@/lib/order-access";

export const Route = createFileRoute("/_site/retrait/$vendorId")({
  ssr: false,
  validateSearch: (search) => ({ s: String(search.s || "") }),
  loaderDeps: ({ search }) => ({ s: search.s }),
  loader: ({ params, deps }) =>
    listPickups({ data: { vendor_id: params.vendorId, s: deps.s, codes: readOrderAccess() } }),
  head: () => ({ meta: [{ title: "Retrait — HANLAN BÉNIN" }, { name: "robots", content: "noindex" }] }),
  errorComponent: () => <p className="p-[var(--s4)]" role="alert">QR code invalide ou chargement impossible.</p>,
  component: PickupPage,
});

function PickupPage() {
  const { vendor_name, signed_in, orders } = Route.useLoaderData();
  const [done, setDone] = useState(null);

  return (
    <div className="mx-auto w-full max-w-[480px] p-[var(--s4)]">
      <Breadcrumbs
        items={[
          { label: "Professionnels", to: "/vendeurs" },
          { label: `Retrait · ${vendor_name}` },
        ]}
      />
      <h1 className="font-titre text-[1.6rem]">Retrait · {vendor_name}</h1>
      {done ? (
        <div className="card mt-[var(--s4)] p-[var(--s4)] text-center" role="status">
          <p className="font-titre text-[1.6rem]"><Check aria-hidden="true" className="mr-2 inline h-5 w-5 text-[var(--piment)]" />Retrait confirmé</p>
          <p className="text-[1.4rem] font-bold">{done.reference}</p>
          <p>{new Date(done.picked_up_at).toLocaleString("fr-FR", { timeZone: "Africa/Porto-Novo" })}</p>
        </div>
      ) : orders.length ? (
        orders.map((order) => <PickupCard key={order.id} order={order} onDone={setDone} />)
      ) : (
        <p className="mt-[var(--s4)]">
          Aucune commande trouvée. Ouvrez d'abord le lien de suivi de votre commande sur ce téléphone
          {signed_in ? "." : " ou "}
          {signed_in ? null : <Link to="/login" className="underline">connectez-vous</Link>}
        </p>
      )}
    </div>
  );
}

function PickupCard({ order, onDone }) {
  const { vendorId } = Route.useParams();
  const { s } = Route.useSearch();
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    setBusy(true);
    setError("");
    try {
      onDone(await confirmPickup({
        data: { vendor_id: vendorId, s, codes: readOrderAccess(), order_id: order.id, checked: true },
      }));
    } catch (caught) {
      setError(caught.message || "Confirmation impossible.");
      setBusy(false);
    }
  }

  return (
    <section className="card mt-[var(--s4)] space-y-3 p-[var(--s4)]">
      <p className="text-[1.4rem] font-bold">{order.reference}</p>
      {order.ready ? (
        <>
          <label className="flex items-center gap-3">
            <input type="checkbox" className="h-6 w-6" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
            J'ai récupéré cette commande.
          </label>
          <button type="button" className="btn btn-primary w-full" disabled={!checked || busy} onClick={confirm}>
            {busy ? "Confirmation…" : "Confirmer le retrait"}
          </button>
        </>
      ) : (
        <>
          <p>Cette commande n'est pas encore disponible au retrait.</p>
          <button type="button" className="btn btn-outline w-full" onClick={() => window.location.reload()}>Actualiser</button>
        </>
      )}
      {error ? <p role="alert" className="text-erreur">{error}</p> : null}
    </section>
  );
}
