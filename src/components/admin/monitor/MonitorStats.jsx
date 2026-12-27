const CARDS = [
  { key: "critical", label: "Incohérences critiques", tone: "var(--erreur)" },
  { key: "alerts", label: "Alertes de paiement ouvertes", tone: "var(--gari)" },
  { key: "pending", label: "Commandes en attente de paiement", tone: "var(--lagune)" },
  { key: "errors", label: "Erreurs de synchronisation Stripe", tone: "var(--erreur)" },
];

export function MonitorStats({ stats }) {
  return (
    <dl className="grid gap-[var(--s3)] sm:grid-cols-2 lg:grid-cols-4">
      {CARDS.map((card) => (
        <div key={card.key} className="card p-[var(--s4)]">
          <dt className="text-[0.85rem] text-[var(--gris)]">{card.label}</dt>
          <dd
            className="mt-[var(--s1)] font-titre text-[1.8rem] font-extrabold"
            style={{ color: stats[card.key] > 0 ? card.tone : "var(--charbon)" }}
          >
            {stats[card.key] || 0}
          </dd>
        </div>
      ))}
    </dl>
  );
}