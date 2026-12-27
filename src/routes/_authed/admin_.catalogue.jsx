import { Breadcrumbs } from "@/components/Breadcrumbs";
import { useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { createCoupon, getCatalogAdmin, toggleItem } from "@/lib/server-fns-catalog";

export const Route = createFileRoute("/_authed/admin_/catalogue")({
  loader: () => getCatalogAdmin(),
  head: () => ({ meta: [{ title: "Catalogue et coupons" }, { name: "robots", content: "noindex" }] }),
  errorComponent: () => <p className="p-[var(--s4)]">Accès réservé ou chargement impossible.</p>,
  component: CatalogPage,
});

const FIELDS = [
  ["code", "Code", "text"],
  ["percent", "Remise en % (1 à 50)", "number"],
  ["min_xof", "Minimum (FCFA)", "number"],
  ["max_uses", "Utilisations maximum", "number"],
  ["expires_at", "Expire le", "date"],
];

function CatalogPage() {
  const { coupons, products } = Route.useLoaderData();
  const router = useRouter();
  const [error, setError] = useState("");

  async function run(action) {
    setError("");
    try {
      await action();
      await router.invalidate();
    } catch (caught) {
      setError(caught.message || "Échec.");
    }
  }

  const row = (kind, item, label, on) => (
    <li key={item.id} className="flex items-center justify-between gap-[var(--s2)] py-[var(--s2)]">
      <span>{label}{on ? "" : " · désactivé"}</span>
      <button type="button" className="btn btn-outline" onClick={() => run(() => toggleItem({ data: { kind, id: item.id, on: !on } }))}>
        {on ? "Désactiver" : "Activer"}
      </button>
    </li>
  );

  return (
    <div className="mx-auto w-full max-w-[900px] px-[var(--s4)] py-[var(--s6)]">
      <Link to="/admin" className="btn btn-quiet">Retour à l'administration</Link>
      {error ? <p role="alert" className="text-[var(--erreur)]">{error}</p> : null}
      <Breadcrumbs items={[{ label: "Administration", to: "/admin" }, { label: "Catalogue et coupons" }]} />
      <h1 className="font-titre text-[1.8rem]">Coupons</h1>
      <form
        className="grid gap-[var(--s2)] sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          const data = Object.fromEntries(new FormData(event.currentTarget));
          run(() => createCoupon({ data }));
        }}
      >
        {FIELDS.map(([name, label, type]) => (
          <label key={name} className="label">
            {label}
            <input className="field" name={name} type={type} required />
          </label>
        ))}
        <button className="btn btn-primary">Créer le coupon</button>
      </form>
      <ul>{coupons.map((c) => row("coupon", c, `${c.code} · ${c.percent} %`, c.active))}</ul>
      <h2 className="mt-[var(--s6)] font-titre text-[1.3rem]">Produits</h2>
      <ul>{products.map((p) => row("product", p, p.name, p.is_available !== false))}</ul>
    </div>
  );
}
