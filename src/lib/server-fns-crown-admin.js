import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { buildLots } from "@/lib/crown-lots";
import { costsOf, listOf, loadSettings, refuse } from "@/lib/crowns.server";

const assertAdmin = (context) => {
  if (context.user?.role !== "admin") throw refuse("Action réservée à l'administration.");
};

const DATE_FR = { timeZone: "Africa/Porto-Novo" };

/** Réglages du programme, lots qui expirent, points expirés et historique. */
export const getCrownAdmin = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    assertAdmin(context);
    const service = context.getBase44().asServiceRole;
    const settings = await loadSettings(service);

    const [entriesPage, usersPage, pendingClaims] = await Promise.all([
      service.entities.CrownEntry.list({ sort: "-created_date", limit: 400 }),
      service.entities.User.list("-created_date", 500),
      service.entities.CrownClaim.count({ status: "a_recuperer" }),
    ]);

    const entries = listOf(entriesPage);
    const names = new Map(listOf(usersPage).map((user) => [user.id, user.full_name || user.email]));

    const byUser = new Map();
    for (const entry of entries) {
      const key = entry.user_id || entry.user_email || "inconnu";
      if (!byUser.has(key)) byUser.set(key, []);
      byUser.get(key).push(entry);
    }

    const expiring = [];
    const expired = [];
    for (const [userId, list] of byUser) {
      const lots = buildLots(list, {
        validityMonths: settings.validity_months,
        expiryEnabled: settings.expiry_enabled,
      });
      const user = names.get(userId) || list[0]?.user_email || "Compte";
      for (const lot of lots) {
        if (lot.remaining <= 0) continue;
        if (lot.expired) expired.push({ ...lot, user });
        else if (lot.days_left <= 30) expiring.push({ ...lot, user });
      }
    }

    return {
      settings,
      costs: costsOf(settings),
      expiring: expiring.sort((a, b) => a.days_left - b.days_left).slice(0, 40),
      expired: expired
        .sort((a, b) => new Date(b.expires_at) - new Date(a.expires_at))
        .slice(0, 40),
      history: entries.slice(0, 60).map((entry) => ({
        id: entry.id,
        points: entry.points,
        kind: entry.kind,
        reason: entry.reason,
        created_date: entry.created_date,
        user: names.get(entry.user_id) || entry.user_email || "Compte",
      })),
      pendingClaims,
      date_label: new Date().toLocaleDateString("fr-FR", DATE_FR),
    };
  });

export const saveCrownSettings = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      validity_months: z.number().int().min(1).max(60),
      expiry_enabled: z.boolean(),
      extend_on_order: z.boolean(),
      per_xof: z.number().int().min(100).max(100000),
      cap: z.number().int().min(10).max(100000),
      cost_boisson: z.number().int().min(1).max(1000),
      cost_akassa: z.number().int().min(1).max(1000),
      cost_piron: z.number().int().min(1).max(1000),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const service = context.getBase44().asServiceRole;
    const settings = await loadSettings(service);
    const updated = await service.entities.CrownSetting.update(settings.id, data);
    return { settings: updated, costs: costsOf({ ...settings, ...data }) };
  });