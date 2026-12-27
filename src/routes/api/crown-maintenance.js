import { createFileRoute } from "@tanstack/react-router";
import { requireUserRoute } from "@/lib/auth-middleware";
import { loadSettings, listOf } from "@/lib/crowns.server";
import { addDays, buildLots } from "@/lib/crown-lots";
import { CROWN_VALIDITY_DAYS, REMINDER_DAYS, formatCochons } from "@/lib/crowns";
import { notify } from "@/lib/notify.server";

// Un seul passage par jour traite au plus ce nombre de portefeuilles.
const MAX_USERS = 120;

/**
 * Entretien quotidien du programme Roi cochon, appelé par la tâche planifiée.
 * Deux opérations, toutes deux idempotentes :
 *  1. écrire au grand livre les cochons réellement expirés (kind « expiration ») ;
 *  2. envoyer les rappels progressifs (30, 15, 7, 3 puis 1 jour), un seul
 *     message par lot et par palier, dans la messagerie interne.
 */
export const Route = createFileRoute("/api/crown-maintenance")({
  server: {
    middleware: [requireUserRoute],
    handlers: {
      POST: async ({ context }) => {
        if (context.user?.role !== "admin") {
          return Response.json({ error: "Forbidden" }, { status: 403 });
        }

        const service = context.getBase44().asServiceRole;
        const settings = await loadSettings(service);
        if (settings.is_active === false) return Response.json({ skipped: "programme inactif" });

        const validityDays = Number(settings.validity_days || CROWN_VALIDITY_DAYS);
        const expiryEnabled = settings.expiry_enabled !== false;
        const horizon = addDays(new Date(), Math.max(...REMINDER_DAYS) + 1);

        // Seules les acquisitions dont l'échéance approche ou est passée sont
        // concernées : le reste du grand livre n'est pas relu.
        const page = await service.entities.CrownEntry.filter(
          { kind: "acquisition", expires_at: { $lte: horizon } },
          { sort: "expires_at", limit: 400 },
        );
        const userIds = [
          ...new Set(listOf(page).map((entry) => entry.user_id).filter(Boolean)),
        ].slice(0, MAX_USERS);

        let expiredLots = 0;
        let reminders = 0;

        for (const userId of userIds) {
          const ledger = await service.entities.CrownEntry.filter(
            { user_id: userId },
            { sort: "-created_date", limit: 300 },
          );
          const entries = listOf(ledger);
          const userEmail = entries.find((entry) => entry.user_email)?.user_email || "";
          const lots = buildLots(entries, { validityDays, expiryEnabled });

          for (const lot of lots) {
            if (lot.remaining <= 0) continue;

            if (lot.expired) {
              const key = `exp-${lot.id}`;
              const previous = await service.entities.CrownEntry.filter(
                { idempotency_key: key },
                { limit: 1 },
              );
              if (listOf(previous).length) continue;
              await service.entities.CrownEntry.create({
                user_id: userId,
                user_email: userEmail,
                points: -lot.remaining,
                kind: "expiration",
                reason: `Validité de ${validityDays} jours dépassée`,
                lot_id: lot.id,
                idempotency_key: key,
              });
              expiredLots += 1;
              continue;
            }

            const tier = REMINDER_DAYS.find((value) => lot.days_left <= value);
            if (!tier) continue;
            const sent = await notify(service, {
              user_id: userId,
              user_email: userEmail,
              kind: "recompense",
              title: `${formatCochons(lot.remaining)} cochons expirent dans ${lot.days_left} jour${
                lot.days_left > 1 ? "s" : ""
              }`,
              body: "Utilisez-les chez un professionnel participant avant leur expiration définitive.",
              action_url: "/couronnes",
              dedupe_key: `lot-${lot.id}-t${tier}`,
            });
            if (sent) reminders += 1;
          }
        }

        return Response.json({ users: userIds.length, expired_lots: expiredLots, reminders });
      },
    },
  },
});