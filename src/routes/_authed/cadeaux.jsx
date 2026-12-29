import { Breadcrumbs } from "@/components/Breadcrumbs";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { listGifts } from "@/lib/server-fns-gifts";
import { ShareGift } from "@/components/order/ShareGift";
import { formatXof } from "@/lib/format";

export const Route = createFileRoute("/_authed/cadeaux")({
  loader: () => listGifts(),
  head: () => ({ meta: [{ title: "Commandes offertes" }, { name: "robots", content: "noindex" }] }),
  component: GiftsPage,
});

function GiftsPage() {
  const data = Route.useLoaderData();
  const [tab, setTab] = useState("received");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const gifts = data[tab].filter((g) => {
    const day = g.date.slice(0, 10);
    return (!from || day >= from) && (!to || day <= to);
  });

  return (
    <div className="mx-auto w-full max-w-[700px] p-[var(--s4)]">
      <Breadcrumbs items={[{"label": "Mon compte", "to": "/compte"}, {"label": "Commandes offertes"}]} />
      <h1 className="font-titre text-[1.6rem]">Commandes offertes</h1>
      <div className="mt-[var(--s3)] grid grid-cols-2 gap-[var(--s2)]">
        {[["received", "Reçues"], ["sent", "Offertes"]].map(([key, label]) => (
          <button key={key} type="button" className={`btn w-full justify-center ${tab === key ? "btn-primary" : "btn-outline"}`} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
        <label className="label min-w-0">Du<input className="field w-full min-w-0" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="label min-w-0">Au<input className="field w-full min-w-0" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
      </div>
      {gifts.length ? null : <p className="mt-[var(--s4)]">Aucune commande sur cette période.</p>}
      {gifts.map((g) => (
        <article key={g.id} className="card mt-[var(--s3)] space-y-1 p-[var(--s3)]">
          <p className="font-bold">{g.reference} · {new Date(g.date).toLocaleDateString("fr-FR")}</p>
          <p>{g.vendor_name} · {formatXof(g.total_xof)} · {g.status.replaceAll("_", " ")}</p>
          <p>{tab === "received" ? `De ${g.from}` : `Pour ${g.recipient_name}`}</p>
          {g.items.length ? <p>{g.items.join(", ")}</p> : null}
          {g.message ? <p className="multiligne">« {g.message} »</p> : null}
          {tab === "sent" ? <ShareGift orderId={g.id} current={g.recipient_email} /> : null}
          {tab === "received" && g.awaiting ? (
            <Link to="/reception/$orderId" params={{ orderId: g.id }} className="btn btn-primary w-full">Confirmer la réception</Link>
          ) : null}
        </article>
      ))}
    </div>
  );
}
