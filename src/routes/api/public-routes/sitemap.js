import { createFileRoute } from "@tanstack/react-router";

/**
 * Plan de site XML : pages fixes + une URL par professionnel publié.
 * Accessible sans compte : /api/public-routes/sitemap
 */
export const Route = createFileRoute("/api/public-routes/sitemap")({
  server: {
    handlers: {
      GET: async ({ request, context }) => {
        const origin = new URL(request.url).origin;
        const staticPaths = [
          "/",
          "/vendeurs",
          "/le-hanlan",
          "/lexique",
          "/accessibilite",
          "/mentions-legales",
        ];

        let vendors = [];
        try {
          const page = await context.getBase44().entities.Vendor.filter(
            { status: "publie" },
            { limit: 500 },
          );
          vendors = Array.isArray(page) ? page : (page?.items ?? []);
        } catch {
          vendors = [];
        }

        const url = (path, lastmod) =>
          `  <url><loc>${origin}${path}</loc>${
            lastmod ? `<lastmod>${lastmod.slice(0, 10)}</lastmod>` : ""
          }<changefreq>weekly</changefreq></url>`;

        const body = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...staticPaths.map((path) => url(path)),
          ...vendors.map((vendor) => url(`/vendeurs/${vendor.slug}`, vendor.updated_date)),
          "</urlset>",
        ].join("\n");

        return new Response(body, {
          headers: {
            "content-type": "application/xml; charset=utf-8",
            "cache-control": "public, max-age=3600",
          },
        });
      },
    },
  },
});