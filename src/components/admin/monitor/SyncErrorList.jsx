const STATE_LABEL = { error: "Erreur", rejected: "Rejeté" };

const PROVIDER = { stripe: "Stripe", kkiapay: "Kkiapay" };

const when = (value) => {
  const time = Date.parse(value || "");
  if (!Number.isFinite(time)) return "";
  return new Date(time).toLocaleString("fr-FR", {
    timeZone: "Africa/Lagos",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

/** Notifications du prestataire reçues mais non appliquées à une commande. */
export function SyncErrorList({ events }) {
  return (
    <section aria-labelledby="erreurs-sync-titre">
      <h2 id="erreurs-sync-titre" className="font-titre text-[1.3rem]">
        Erreurs de synchronisation Stripe
      </h2>
      {events.length ? (
        <ul className="mt-[var(--s3)] divide-y divide-[var(--filet)] border-y border-[var(--filet)]">
          {events.map((event) => (
            <li key={event.id} className="py-[var(--s3)]">
              <p className="font-bold">
                {PROVIDER[event.provider] || event.provider} - {event.event_type}
              </p>
              <p className="text-[0.9rem] text-[var(--gris)]">
                {STATE_LABEL[event.state] || event.state} - {when(event.created_date)}
              </p>
              {event.message ? (
                <p className="mt-[var(--s1)] text-[0.9rem]">{event.message}</p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-[var(--s3)] border border-[var(--filet)] p-[var(--s4)] text-[var(--gris)]">
          Aucune erreur de synchronisation enregistrée.
        </p>
      )}
    </section>
  );
}