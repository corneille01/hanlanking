import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useRouter } from "@tanstack/react-router";
import { redeemCrownReward } from "@/lib/server-fns";

/** Une récompense à échanger contre des Couronnes. L'écriture est protégée des doublons. */
export function RewardCard({ reward, balance }) {
  const redeem = useServerFn(redeemCrownReward);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  const take = async () => {
    setError("");
    setCode("");
    setBusy(true);
    try {
      const key =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${reward.id}-${Date.now()}`;
      const result = await redeem({ data: { reward_id: reward.id, idempotency_key: key } });
      setCode(result.code);
      router.invalidate();
    } catch (caught) {
      setError(caught?.message || "Utilisation impossible.");
    } finally {
      setBusy(false);
    }
  };

  const affordable = balance >= reward.cost_points;

  return (
    <li className="card flex flex-col gap-[var(--s2)] p-[var(--s4)]">
      <p className="font-titre text-[1.05rem] font-bold">{reward.name}</p>
      {reward.description ? (
        <p className="text-[0.9rem] text-[var(--gris)]">{reward.description}</p>
      ) : null}
      <p className="text-[0.9rem]">
        <i className="fa-solid fa-crown mr-[var(--s2)] text-[var(--gari)]" aria-hidden="true" />
        {reward.cost_points} Couronnes
      </p>
      {code ? (
        <p className="text-[0.9rem]">
          Code de récompense : <strong className="font-mono">{code}</strong>
        </p>
      ) : (
        <button
          type="button"
          className="btn btn-outline w-full text-[0.9rem]"
          onClick={take}
          disabled={busy || !affordable}
        >
          {affordable ? "Utiliser" : "Solde insuffisant"}
        </button>
      )}
      {error ? (
        <p className="text-[0.85rem] text-[var(--erreur)]" role="alert">
          {error}
        </p>
      ) : null}
    </li>
  );
}