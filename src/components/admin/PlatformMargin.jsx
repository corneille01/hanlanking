import { useEffect, useState } from "react";
import { getMargin } from "@/lib/server-fns-margin";
import { formatXof } from "@/lib/format";

export function PlatformMargin() {
  const [margin, setMargin] = useState(null);
  useEffect(() => {
    getMargin().then(setMargin).catch(() => {});
  }, []);
  if (!margin) return null;
  return (
    <section className="card mt-[var(--s4)] p-[var(--s4)]">
      <h2 className="font-titre text-lg">Marge de la plateforme</h2>
      <p>Commissions : {formatXof(margin.commissions)}</p>
      <p>Frais de paiement estimés : {formatXof(margin.fees)}</p>
      <p className="font-bold">Marge nette estimée : {formatXof(margin.net)}</p>
    </section>
  );
}
