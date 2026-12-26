import { Link } from "@tanstack/react-router";
import { Image } from "@/components/ui/image";
import { OpenTag } from "@/components/OpenTag";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { FavoriteButton } from "@/components/FavoriteButton";

export function VendorCard({ vendor, distance = null }) {
  return (
    <article className="group card flex h-full flex-col">
      <div className="relative">
        <Link to="/vendeurs/$slug" params={{ slug: vendor.slug }} aria-label={`Voir la fiche de ${vendor.name}`}>
          <div className="aspect-[4/3] overflow-hidden bg-[var(--cendre-2)]">
            <Image
              src={vendor.image_url}
              alt={vendor.image_alt || vendor.name}
              fittingType="fill"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            {vendor.is_demo ? (
              <span className="absolute right-0 top-0 bg-[var(--gari)] px-[var(--s2)] py-[var(--s1)] text-[0.7rem] font-bold text-[var(--sur-gari)]">
                Démo
              </span>
            ) : null}
          </div>
        </Link>
        <div className="absolute left-[var(--s2)] top-[var(--s2)]">
          <FavoriteButton vendorId={vendor.id} name={vendor.name} />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-[var(--s4)]">
        <div className="flex items-start justify-between gap-[var(--s3)]">
          <h3 className="font-titre text-[1.15rem] leading-tight">
            <Link to="/vendeurs/$slug" params={{ slug: vendor.slug }} className="hover:underline">
              {vendor.name}
            </Link>
          </h3>
          {vendor.verified ? <VerifiedBadge compact /> : null}
        </div>
        <p className="mt-[var(--s1)] text-[0.9rem] text-[var(--gris)]">
          {vendor.commune}
          {vendor.quartier ? ` · ${vendor.quartier}` : ""}
          {distance ? ` · à ${distance}` : ""}
        </p>
        <div className="mt-[var(--s3)] flex flex-wrap items-center gap-x-[var(--s4)] gap-y-[var(--s2)]">
          <OpenTag open={vendor.is_open} />
          {vendor.crown_earn ? (
            <span className="inline-flex items-center gap-[4px] text-[0.8rem] font-bold text-[var(--kpete)]">
              <i className="fa-solid fa-crown text-[var(--gari)]" aria-hidden="true" />
              Cochons couronnés
            </span>
          ) : null}
          <span className="text-[0.85rem] text-[var(--gris)]">
            {vendor.offers_delivery ? "Retrait et livraison" : "Retrait sur place"}
          </span>
        </div>
        <div className="mt-auto pt-[var(--s4)]">
          <p className="text-[0.9rem] text-[var(--gris)]">
            {vendor.price_from_xof
              ? `dès ${new Intl.NumberFormat("fr-FR").format(vendor.price_from_xof)} FCFA`
              : "carte à consulter"}
          </p>
          <Link
            to="/vendeurs/$slug"
            params={{ slug: vendor.slug }}
            className="btn btn-outline mt-[var(--s2)] h-[44px] w-full justify-center text-[0.9rem]"
          >
            Voir la fiche
            <i className="fa-solid fa-arrow-right text-[0.75em]" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}