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

    const [entriesPage, usersPage, pendingClaims, offersPage] = await Promise.all([
      service.entities.CrownEntry.list({ sort: "-created_date", limit: 400 }),
      service.entities.User.list("-created_date", 500),
      service.entities.CrownClaim.count({ status: "a_recuperer" }),
      service.entities.CrownOffer.list({ sort: "-created_date", limit: 200 }),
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
      offers: listOf(offersPage).map((offer) => {
        const unit = Number(offer.unit_cost_xof || 0);
        const engaged = unit * Number(offer.quantity_total || 0);
        const distributed = unit * Number(offer.quantity_claimed || 0);
        return {
          id: offer.id,
          vendor_name: offer.vendor_name,
          product_name: offer.product_name,
          category: offer.category,
          funding_model: offer.funding_model || "professionnel",
          funding_share_percent: Number(offer.funding_share_percent || 0),
          sponsor_name: offer.sponsor_name || "",
          unit_cost_xof: unit,
          quantity_total: Number(offer.quantity_total || 0),
          quantity_claimed: Number(offer.quantity_claimed || 0),
          is_active: offer.is_active !== false,
          engaged_xof: engaged,
          distributed_xof: distributed,
          remaining_xof: Math.max(0, engaged - distributed),
        };
      }),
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

/**
 * Financement d'une offre. HANLAN n'engage un budget que par cette action
 * explicite de l'administration : rien n'est jamais pris en charge seul.
 */
export const saveOfferFunding = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      offer_id: z.string().min(1).max(80),
      funding_model: z.enum(["professionnel", "hanlan", "partage", "sponsor"]),
      funding_share_percent: z.number().int().min(0).max(100),
      sponsor_name: z.string().max(80).optional(),
      unit_cost_xof: z.number().int().min(0).max(100000),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const service = context.getBase44().asServiceRole;
    const offer = await service.entities.CrownOffer.get(data.offer_id).catch(() => null);
    if (!offer) throw refuse("Récompense introuvable.", 404);

    const updated = await service.entities.CrownOffer.update(offer.id, {
      funding_model: data.funding_model,
      funding_share_percent:
        data.funding_model === "partage" ? data.funding_share_percent : 0,
      sponsor_name: data.funding_model === "sponsor" ? data.sponsor_name || "" : "",
      unit_cost_xof: data.unit_cost_xof,
      history: [
        ...(Array.isArray(offer.history) ? offer.history : []),
        {
          at: new Date().toISOString(),
          by: context.user.email,
          action: "financement",
          detail: `${data.funding_model} · ${data.unit_cost_xof} FCFA/unité`,
        },
      ],
    });

    return { offer: updated };
  });