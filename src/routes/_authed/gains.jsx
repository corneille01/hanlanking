import { useState } from "react";
import { AppSelect } from "@/components/forms/AppSelect";
import { createFileRoute } from "@tanstack/react-router";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { getEarnings } from "@/lib/server-fns-earnings";
import { formatXof } from "@/lib/format";

export const Route = createFileRoute("/_authed/gains")({
  loader: () => getEarnings(),
  head: () => ({ meta: [{ title: "Mes gains" }, { name: "robots", content: "noindex" }] }),
  component: EarningsPage,
});

function EarningsPage() {
  const all = Route.useLoaderData();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [place, setPlace] = useState("");
  const places = [...new Set(all.map((row) => row.place))];
  const rows = all
    .filter((row) => {
      const day = String(row.date).slice(0, 10);
      return (!from || day >= from) && (!to || day <= to) && (!place || row.place === place);
    })
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const sum = (status, key = "amount") =>
    rows.filter((row) => !status || row.status === status).reduce((total, row) => total + row[key], 0);
  const cards = [
    ["À recevoir", sum("a_reverser")],
    ["Déjà versé", sum("envoye")],
    ["Commissions déduites", sum("", "commission")],
  ];

  return (
    <div className="mx-auto w-full max-w-[900px] p-[var(--s4)]">
      <Breadcrumbs items={[{ label: "Mon compte", to: "/compte" }, { label: "Mes gains" }]} />
      <h1 className="font-titre text-[1.6rem]">Mes gains</h1>
      <div className="mt-[var(--s3)] grid gap-[var(--s2)] sm:grid-cols-3">
        <label className="label min-w-0">Du<input type="date" className="field w-full min-w-0" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="label min-w-0">Au<input type="date" className="field w-full min-w-0" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        <label className="label min-w-0">
          Point de vente
          <AppSelect className="field w-full" value={place} onChange={(e) => setPlace(e.target.value)}>
            <option value="">Tous</option>
            {places.map((name) => <option key={name}>{name}</option>)}
          </AppSelect>
        </label>
      </div>
      <div className="mt-[var(--s3)] grid gap-[var(--s2)] sm:grid-cols-3">
        {cards.map(([label, value]) => (
          <div key={label} className="card p-[var(--s3)]">
            <p>{label}</p>
            <p className="text-[1.3rem] font-bold">{formatXof(value)}</p>
          </div>
        ))}
      </div>
      {rows.length ? null : <p className="mt-[var(--s4)]">Aucun reversement sur cette période.</p>}
      <ul className="mt-[var(--s3)]">
        {rows.map((row) => (
          <li key={row.id} className="flex flex-wrap justify-between gap-2 border-b py-2">
            <span>{new Date(row.date).toLocaleDateString("fr-FR")} · {row.reference} · {row.place}</span>
            <span className="font-bold">{formatXof(row.amount)} · {String(row.status).replaceAll("_", " ")}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
