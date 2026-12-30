import { ask } from "@/lib/ask";
import { useCallback, useEffect, useState } from "react";
import { listDeliveryPayouts, markDeliveryPaid } from "@/lib/server-fns-delivery-payouts";
import { formatXof } from "@/lib/format";

export function DeliveryPayouts() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const load = useCallback(
    () => listDeliveryPayouts().then(setRows).catch((caught) => setError(caught.message)),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);

  async function pay(row) {
    const reference = await ask(`Référence du virement de ${formatXof(row.amount_xof)}`, { input: true });
    if (!reference) return;
    setError("");
    try {
      await markDeliveryPaid({ data: { id: row.id, reference } });
      await load();
    } catch (caught) {
      setError(caught.message);
    }
  }

  return (
    <section className="card mt-[var(--s4)] p-[var(--s4)]">
      <h2 className="font-titre text-lg">Reversements livraison</h2>
      {error ? <p role="alert" className="text-erreur">{error}</p> : null}
      {rows.length ? null : <p>Aucun reversement de livraison.</p>}
      <ul>
        {rows.map((row) => (
          <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 border-b py-2">
            <span>
              {row.order_reference} · {row.partner_name || row.courier_email} · {formatXof(row.amount_xof)}
              {" "}(commission {formatXof(row.commission_xof)}) · {row.status.replaceAll("_", " ")}
            </span>
            {row.status === "a_reverser" ? (
              <button type="button" className="btn btn-outline" onClick={() => pay(row)}>Marquer versé</button>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
