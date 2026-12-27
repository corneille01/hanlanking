import { Link } from "@tanstack/react-router";

/** Portefeuille Roi cochon et prochaines récompenses accessibles. */
export function ClientCrowns({ crowns }) {
  return (
    <section className="card mt-[var(--s5)] p-[var(--s4)]">
      <div className="flex flex-wrap items-center justify-between gap-[var(--s2)]">
        <h2 className="font-titre text-[1.1rem]">Mon Roi cochon</h2>
        <Link to="/couronnes" className="btn btn-outline text-[0.85rem]">
          <i className="fa-solid fa-crown" aria-hidden="true" />
          Voir mes récompenses
        </Link>
      </div>

      <div className="mt-[var(--s3)] grid grid-cols-2 gap-[var(--s2)] sm:grid-cols-4">
        <div>
          <p className="text-[0.8rem] text-[var(--gris)]">Solde</p>
          <p className="font-titre text-[1.15rem] font-bold">{crowns.balance}</p>
        </div>
        <div>
          <p className="text-[0.8rem] text-[var(--gris)]">Gagnés</p>
          <p className="font-titre text-[1.15rem] font-bold">{crowns.earned}</p>
        </div>
        <div>
          <p className="text-[0.8rem] text-[var(--gris)]">Utilisés</p>
          <p className="font-titre text-[1.15rem] font-bold">{crowns.used}</p>
        </div>
        <div>
          <p className="text-[0.8rem] text-[var(--gris)]">Expirés</p>
          <p className="font-titre text-[1.15rem] font-bold">{crowns.expired}</p>
        </div>
      </div>

      {crowns.next.length ? (
        <ul className="mt-[var(--s4)] space-y-[var(--s3)]">
          {crowns.next.map((reward) => {
            const cost = reward.cost || 1;
            const percent = Math.min(100, Math.round((crowns.balance / cost) * 100));
            return (
              <li key={reward.id}>
                <div className="flex flex-wrap items-center justify-between gap-[var(--s2)] text-[0.9rem]">
                  <span className="font-bold">{reward.name}</span>
                  <span className="text-[var(--gris)]">
                    {crowns.balance} / {cost} cochons
                  </span>
                </div>
                <div
                  className="mt-[var(--s1)] h-[8px] w-full bg-[var(--cendre-2)]"
                  role="progressbar"
                  aria-valuenow={percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Progression vers ${reward.name}`}
                >
                  <div className="h-full bg-[var(--gari)]" style={{ width: `${percent}%` }} />
                </div>
                <p className="mt-[var(--s1)] text-[0.8rem] text-[var(--gris)]">
                  Encore {reward.missing} cochon{reward.missing > 1 ? "s" : ""}.
                </p>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="aide mt-[var(--s3)]">
          Aucune récompense à portée pour le moment. Chaque commande payée fait gagner des cochons.
        </p>
      )}
    </section>
  );
}