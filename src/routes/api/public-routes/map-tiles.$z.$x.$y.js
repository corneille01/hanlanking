import { createFileRoute } from "@tanstack/react-router";

// Les images passent par HANLAN, avec une identité stable et le cache du
// fournisseur, au lieu de relancer chaque tuile depuis le réseau du téléphone.
export const Route = createFileRoute("/api/public-routes/map-tiles/$z/$x/$y")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const values = [params.z, params.x, params.y];
        if (!values.every((value) => /^\d{1,7}$/.test(value))) {
          return new Response("Coordonnées invalides", { status: 400 });
        }
        const [z, x, y] = values.map(Number);
        if (z > 19 || x >= 2 ** z || y >= 2 ** z) {
          return new Response("Coordonnées invalides", { status: 400 });
        }
        const headers = new Headers({
          "User-Agent": "HANLAN/1.0 (+https://hanlan.base44.app/contact)",
          Referer: "https://hanlan.base44.app/",
        });
        for (const name of ["If-None-Match", "If-Modified-Since"]) {
          if (request.headers.has(name)) headers.set(name, request.headers.get(name));
        }
        const upstream = await fetch(`https://tile.openstreetmap.org/${z}/${x}/${y}.png`, { headers });
        if (upstream.headers.has("x-blocked") || (!upstream.ok && upstream.status !== 304)) {
          return new Response("Fond de carte temporairement indisponible", {
            status: 503, headers: { "Cache-Control": "no-store" },
          });
        }
        const responseHeaders = new Headers({
          "Content-Type": "image/png",
          "Cache-Control": upstream.headers.get("cache-control") || "public, max-age=604800",
          "X-Content-Type-Options": "nosniff",
        });
        for (const name of ["etag", "last-modified", "expires"]) {
          if (upstream.headers.has(name)) responseHeaders.set(name, upstream.headers.get(name));
        }
        return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
      },
    },
  },
});