import { Link } from "@tanstack/react-router";
import { formatCochons } from "@/lib/crowns";
import { formatXof } from "@/lib/format";

/**
 * Progression vers la prochaine récompense. Tous les chiffres viennent du
 * barème réel (coût de la récompense, FCFA par cochon) : aucun montant inventé.
 */
export function CrownProgress({ progress }) {
  if (!progress) {
    return (
      <div className="card mt-[var(--s4)] p-[var(--s4)]">
        <p className="font-titre text-[1.05rem] font-bold">Prochaine récompense</p>
        <p className="aide mt-[var(--s2)]">
          Aucune récompense n'est proposée pour le moment par les professionnels participants.
        </p>
      </div>
    );
  }

  const reached = progress.missing === 0;

  return (
    <div className="card mt-[var(--s4)] p-[var(--s4)] text-center">
      <p className="font-titre text-[1.05rem] font-bold">
        {reached ? "Récompense disponible" : "Prochaine récompense"}
      </p>
      <p className="mt-[var(--s1)] text-[0.95rem]">
        {progress.reward}
        {progress.vendor ? ` chez ${progress.vendor}` : ""} ·{" "}
        {formatCochons(progress.cost)} cochons
      </p>

      <div
        className="mt-[var(--s3)] h-[10px] w-full bg-[var(--cendre-2)]"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress.percent}
        aria-label="Progression vers la prochaine récompense"
      >
        <div
          className="h-full"
          style={{
            width: `${progress.percent}%`,
            background: reached ? "var(--piment)" : "var(--gari)",
          }}
        />
      </div>

      <p className="mt-[var(--s2)] text-[0.95rem] font-bold">
        {reached
          ? "Tu peux la réclamer dès maintenant."
          : `Tu es à ${progress.percent} % de ta prochaine récompense !`}
      </p>
      {reached ? null : (
        <p className="aide mt-[var(--s1)]">
          Encore {formatCochons(progress.missing)} cochon
          {progress.missing > 1 ? "s" : ""}, soit {formatXof(progress.missing_xof)} d'achats, et
          elle est à toi.
        </p>
      )}

      {reached ? (
        <Link to="/couronnes" hash="recompenses" className="btn btn-primary mt-[var(--s3)]">
          Choisir ma récompense
        </Link>
      ) : null}
    </div>
  );
}