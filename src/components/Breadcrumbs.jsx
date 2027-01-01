import { useEffect, useState } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { JsonLd } from "@/components/JsonLd";
import { HanlanText } from "@/components/HanlanTerm";

/**
 * Fil d'Ariane visible + données structurées BreadcrumbList.
 * `items` suit la hiérarchie réelle : { label, to?, params?, search? }.
 */
export function Breadcrumbs({ items, className = "" }) {
  const router = useRouter();
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const trail = [{ label: "Accueil", to: "/" }, ...items];

  const json = origin
    ? JSON.stringify({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: trail.map((item, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: item.label,
          ...(item.to
            ? {
                item: `${origin}${item.to === "/" ? "" : item.to}${
                  item.params?.slug ? `/${item.params.slug}` : ""
                }`,
              }
            : {}),
        })),
      })
    : "";

  return (
    <nav aria-label="Fil d'Ariane" className={className}>
      <ol className="flex flex-wrap items-center gap-x-[8px] gap-y-[4px] text-[0.9rem] font-semibold text-[var(--charbon)]">
        <li>
          <button
            type="button"
            onClick={() => (window.history.length > 1 ? router.history.back() : router.navigate({ to: "/" }))}
            className="mr-[var(--s2)] inline-flex items-center gap-[6px] font-bold text-[var(--kpete)]"
          >
            <i className="fa-solid fa-arrow-left" aria-hidden="true" />
            Retour
          </button>
        </li>
        {trail.map((item, index) => {
          const last = index === trail.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="flex items-center gap-x-[8px]">
              {item.to && !last ? (
                <Link
                  to={item.to}
                  params={item.params}
                  search={item.search}
                  className="underline decoration-[var(--trait)] decoration-1 underline-offset-4 hover:text-[var(--kpete)] hover:decoration-[var(--kpete)]"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={last ? "page" : undefined}
                  className={last ? "font-extrabold text-[var(--kpete)]" : undefined}
                >
                  <HanlanText>{item.label}</HanlanText>
                </span>
              )}
              {last ? null : (
                <i
                  className="fa-solid fa-chevron-right text-[0.62rem] text-[var(--trait)]"
                  aria-hidden="true"
                />
              )}
            </li>
          );
        })}
      </ol>
      <JsonLd json={json} />
    </nav>
  );
}
