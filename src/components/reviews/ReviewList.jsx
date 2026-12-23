import { Stars } from "@/components/reviews/Stars";

export function ReviewList({ reviews }) {
  if (!reviews.length) {
    return (
      <p className="mt-[var(--s3)] border border-[var(--filet)] p-[var(--s4)] text-[var(--gris)]">
        Aucun avis pour le moment. Les avis viennent uniquement de clients ayant commandé et réglé
        chez ce professionnel.
      </p>
    );
  }

  return (
    <ul className="mt-[var(--s3)] divide-y divide-[var(--filet)] border-y border-[var(--filet)]">
      {reviews.map((review) => (
        <li key={review.id} className="py-[var(--s3)]">
          <div className="flex flex-wrap items-center justify-between gap-[var(--s2)]">
            <p className="font-bold">{review.user_name || "Client"}</p>
            <Stars value={review.rating} size="0.8rem" showLabel={false} />
          </div>
          {review.comment ? (
            <p className="mt-[var(--s1)] text-[0.92rem] text-[var(--gris)]">{review.comment}</p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}