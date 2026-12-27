import { createFileRoute } from "@tanstack/react-router";
import { requireUserRoute } from "@/lib/auth-middleware";
import {
  computeRankingFor,
  dayWindow,
  shiftDate,
  storeRanking,
  todayInBenin,
} from "@/lib/server-fns-ranking";

/**
 * Calcul du classement quotidien. Appelé par le traitement planifié à
 * 00 h 00 min 01 s (heure du Bénin). Un classement déjà publié pour la journée
 * n'est jamais écrasé par un appel automatique : les cartes restent stables.
 */
export const Route = createFileRoute("/api/ranking-daily")({
  server: {
    middleware: [requireUserRoute],
    handlers: {
      POST: async ({ context }) => {
        if (context.user?.role !== "admin") {
          return Response.json({ error: "Action réservée à l'administration." }, { status: 403 });
        }
        const service = context.getBase44().asServiceRole;
        const today = todayInBenin();

        const existing = await service.entities.DailyRanking.filter(
          { date: today },
          { limit: 1 },
        );
        const found = Array.isArray(existing) ? existing[0] : existing?.items?.[0];
        if (found) {
          return Response.json({
            skipped: true,
            date: today,
            entries: (found.entries || []).length,
          });
        }

        try {
          const result = await computeRankingFor(service, today, "auto");
          const saved = await storeRanking(service, result, "auto");
          return Response.json({
            ok: true,
            date: today,
            entries: (saved.entries || []).length,
            considered: result.considered,
          });
        } catch (error) {
          const message = String(error?.message || error).slice(0, 480);
          console.error("Classement quotidien", message);
          // L'échec est conservé pour être consulté par l'administration.
          await storeRanking(
            service,
            {
              date: today,
              window: dayWindow(shiftDate(today, -1)),
              settings: { min_reviews: 3 },
              entries: [],
              eligible: 0,
              considered: 0,
              status: "erreur",
              error: message,
            },
            "auto",
          ).catch(() => null);
          return Response.json({ error: message }, { status: 500 });
        }
      },
    },
  },
});