import { Stars } from "@/components/reviews/Stars";
import { ReviewList } from "@/components/reviews/ReviewList";
import { ReviewForm } from "@/components/reviews/ReviewForm";

/** Bloc d'avis d'un professionnel : moyenne, liste et dépôt d'un avis. */
export function VendorReviews({ vendor, data }) {
  return (
    <section id="avis" aria-labelledby="avis-titre" className="mt-[var(--s6)] scroll-mt-[84px]">
      <div className="flex flex-wrap items-center justify-between gap-[var(--s2)]">
        <h2 id="avis-titre" className="font-titre text-[clamp(1.3rem,3vw,1.7rem)]">
          Avis des clients
        </h2>
        <Stars value={data.avg} count={data.count} />
      </div>
      <ReviewList
        reviews={data.reviews}
        canManage={Boolean(data.canManage)}
        viewerId={data.viewerId || ""}
      />
      {data.canManage ? (
        <p className="aide mt-[var(--s2)]">
          Vous pouvez modifier ou supprimer les avis de votre établissement, et vous seul.
        </p>
      ) : null}
      {data.canReview ? <ReviewForm vendorId={vendor.id} orderId={data.orderId} /> : null}
      {data.mine && !data.canReview ? (
        <p className="aide mt-[var(--s2)]">Vous avez déjà publié un avis pour ce professionnel.</p>
      ) : null}
    </section>
  );
}