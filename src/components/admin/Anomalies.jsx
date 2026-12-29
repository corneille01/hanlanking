import { useEffect, useState } from "react";
import { getAnomalies } from "@/lib/server-fns-margin";

export function Anomalies() {
  const [rows, setRows] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    getAnomalies().then(setRows).catch(() => setFailed(true));
  }, []);
  return (
    <section className="card mt-[var(--s4)] p-[var(--s4)]">
      <h2 className="font-titre text-lg">Rapprochement</h2>
      {failed ? <p role="alert">Contrôle impossible.</p> : null}
      {rows && !rows.length ? <p>Aucune anomalie détectée.</p> : null}
      <ul>
        {(rows || []).map((row) => <li key={row.key}>{row.reference} · {row.issue}</li>)}
      </ul>
    </section>
  );
}
