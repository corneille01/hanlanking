import { formatXof } from "@/lib/format";
import { HanlanTerm } from "@/components/HanlanTerm";

/** Détail d'un tarif de livraison : le client voit son prix, le professionnel la répartition. */
export function DeliveryFees({ order, showSplit = false }) {
  const client = Math.round(Number(order.delivery_client_fee_xof) || 0);
  const partner = Math.round(Number(order.delivery_partner_fee_xof) || 0);
  if (!client && !partner) return null;

  return (
    <dl className="mt-[var(--s3)] space-y-[var(--s2)] border-t border-[var(--filet)] pt-[var(--s3)] text-[0.9rem]">
      <div className="flex justify-between gap-[var(--s3)]">
        <dt className="text-[var(--gris)]">Prix client</dt>
        <dd className="font-bold">{formatXof(client)}</dd>
      </div>
      {showSplit ? (
        <>
          <div className="flex justify-between gap-[var(--s3)]">
            <dt className="text-[var(--gris)]">Tarif partenaire</dt>
            <dd>{formatXof(partner)}</dd>
          </div>
          <div className="flex justify-between gap-[var(--s3)]">
            <dt className="text-[var(--gris)]">
              Commission <HanlanTerm />
            </dt>
            <dd>{formatXof(order.delivery_commission_xof)}</dd>
          </div>
          <div className="flex justify-between gap-[var(--s3)]">
            <dt className="text-[var(--gris)]">Dû au partenaire</dt>
            <dd>{formatXof(order.delivery_partner_due_xof)}</dd>
          </div>
        </>
      ) : null}
    </dl>
  );
}
