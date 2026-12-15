import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { JsonLd } from "@/components/JsonLd";

/**
 * Fil d'Ariane visible + données structurées BreadcrumbList.
 * `items` suit la hiérarchie réelle : { label, to?, params?, search? }.
 */
export function Breadcrumbs({ items, className = "" }) {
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
      <ol className="flex flex-wrap items-center gap-x-[6px] gap-y-[2px] text-[0.82rem] text-[var(--gris)]">
        {trail.map((item, index) => {
          const last = index === trail.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="flex items-center gap-x-[6px]">
              {item.to && !last ? (
                <Link
                  to={item.to}
                  params={item.params}
                  search={item.search}
                  className="hover:underline"
                >
                  {item.label}
                </Link>
              ) : (
                <span aria-current={last ? "page" : undefined}>{item.label}</span>
              )}
              {last ? null : (
                <i className="fa-solid fa-chevron-right text-[0.6rem] opacity-60" aria-hidden="true" />
              )}
            </li>
          );
        })}
      </ol>
      <JsonLd json={json} />
    </nav>
  );
}