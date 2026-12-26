import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Image } from "@/components/ui/image";
import { claimCrownOffer } from "@/lib/server-fns-crowns";
import { CROWN_CATEGORIES } from "@/lib/crowns";

/** Une récompense proposée par un professionnel, échangeable contre des cochons. */
export function CrownOfferCard({ offer, balance, expired }) {
  const claim = useServerFn(claimCrownOffer);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  const category = CROWN_CATEGORIES[offer.category] || CROWN_CATEGORIES.boisson;
  const remaining = Math.max(
    0,
    Number(offer.quantity_total || 0) - Number(offer.quantity_claimed || 0),
  );
  const affordable = balance >= Number(offer.cost_points || 0);

  const take = async () => {
    setError("");
    setBusy(true);
    try {
      const key =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${offer.id}-${Date.now()}`;
      const result = await claim({ data: { offer_id: offer.id, idempotency_key: key } });
      setCode(result.code);
      router.invalidate();
    } catch (caught) {
      setError(caught?.message || "Échange impossible.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="card flex flex-col gap-[var(--s2)] p-[var(--s4)] text-center">
      <div className="mx-auto h-[96px] w-[96px] overflow-hidden border border-[var(--filet)] bg-[var(--cendre-2)]">
        {offer.image_url ? (
          <Image
            src={offer.image_url}
            alt={offer.image_alt || offer.product_name}
            fittingType="fill"
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-[1.6rem] text-[var(--kpete)]">
            <i className={`fa-solid ${category.icon}`} aria-hidden="true" />
          </span>
        )}
      </div>

      <p className="font-titre text-[1.05rem] font-bold">{offer.product_name}</p>
      <p className="text-[0.85rem] text-[var(--gris)]">
        {category.short} · {offer.vendor_name}
      </p>
      <p className="text-[0.9rem] font-bold">
        <i className="fa-solid fa-crown mr-[var(--s2)] text-[var(--gari)]" aria-hidden="true" />
        {offer.cost_points} cochons
      </p>
      <p className="text-[0.8rem] text-[var(--gris)]">
        {remaining} portion{remaining > 1 ? "s" : ""} réservée{remaining > 1 ? "s" : ""} au programme
      </p>

      {code ? (
        <div className="border border-[var(--piment)] p-[var(--s2)]">
          <p className="text-[0.8rem] text-[var(--gris)]">Code à présenter chez le professionnel</p>
          <p className="font-mono text-[1.3rem] font-bold">{code}</p>
        </div>
      ) : (
        <button
          type="button"
          className="btn btn-outline w-full text-[0.9rem]"
          onClick={take}
          disabled={busy || !affordable || expired}
        >
          {expired ? "Cochons expirés" : affordable ? "Échanger" : "Solde insuffisant"}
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