import { createFileRoute } from "@tanstack/react-router";

/**
 * robots.txt : indexation ouverte des pages publiques, sitemap déclaré.
 * Accessible sans compte : /api/public-routes/robots
 */
export const Route = createFileRoute("/api/public-routes/robots")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const origin = new URL(request.url).origin;
        const body = [
          "User-agent: *",
          "Allow: /",
          "Disallow: /panier",
          "Disallow: /commande",
          "Disallow: /commandes/",
          "Disallow: /compte",
          "Disallow: /pro",
          "Disallow: /admin",
          "Disallow: /login",
          "Disallow: /register",
          "Disallow: /reset-password",
          "Disallow: /forgot-password",
          "Disallow: /mfa",
          "",
          `Sitemap: ${origin}/api/public-routes/sitemap`,
          "",
        ].join("\n");

        return new Response(body, {
          headers: {
            "content-type": "text/plain; charset=utf-8",
            "cache-control": "public, max-age=3600",
          },
        });
      },
    },
  },
});