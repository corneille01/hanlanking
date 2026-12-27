import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { addDays, availablePoints, buildLots } from "@/lib/crown-lots";
import { costsOf, listOf, loadSettings, refuse, writeAudit } from "@/lib/crowns.server";
import { roundPoints } from "@/lib/crowns";

const assertAdmin = (context) => {
  if (context.user?.role !== "admin") throw refuse("Action réservée à l'administration.");
};

const DATE_FR = { timeZone: "Africa/Porto-Novo" };

/** Paramètres, participants, clients, lots, offres et journal d'audit. */
export const getCrownAdmin = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    assertAdmin(context);
    const service = context.getBase44().asServiceRole;
    const settings = await loadSettings(service);

    const [entriesPage, usersPage, pendingClaims, offersPage, vendorsPage, auditPage] =
      await Promise.all([
        service.entities.CrownEntry.list({ sort: "-created_date", limit: 400 }),
        service.entities.User.list("-created_date", 500),
        service.entities.CrownClaim.count({ status: "a_recuperer" }),
        service.entities.CrownOffer.list({ sort: "-created_date", limit: 200 }),
        service.entities.Vendor.list({ sort: "-created_date", limit: 200 }),
        service.entities.CrownAuditLog.list({ sort: "-created_date", limit: 40 }),
      ]);

    const entries = listOf(entriesPage);
    const offers = listOf(offersPage);
    const names = new Map(listOf(usersPage).map((user) => [user.id, user.full_name || user.email]));

    const byUser = new Map();
    for (const entry of entries) {
      const key = entry.user_id || entry.user_email || "inconnu";
      if (!byUser.has(key)) byUser.set(key, []);
      byUser.get(key).push(entry);
    }

    const expiring = [];
    const expired = [];
    const clients = [];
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
      clients.push({
        id: userId,
        user,
        balance: availablePoints(lots),
        movements: list.length,
      });
    }

    const participants = listOf(vendorsPage)
      .filter((vendor) => vendor.crown_earn === true || vendor.crown_redeem === true)
      .map((vendor) => {
        const own = offers.filter((offer) => offer.vendor_id === vendor.id);
        return {
          id: vendor.id,
          name: vendor.name,
          commune: vendor.commune || "",
          status: vendor.status,
          crown_earn: vendor.crown_earn === true,
          crown_redeem: vendor.crown_redeem === true,
          offers_active: own.filter((offer) => offer.is_active !== false).length,
          quota_total: own.reduce((sum, offer) => sum + Number(offer.quantity_total || 0), 0),
          quota_claimed: own.reduce((sum, offer) => sum + Number(offer.quantity_claimed || 0), 0),
        };
      });

    return {
      settings,
      costs: costsOf(settings),
      participants,
      clients: clients.sort((a, b) => b.balance - a.balance),
      expiring: expiring.sort((a, b) => a.days_left - b.days_left).slice(0, 40),
      expired: expired.sort((a, b) => new Date(b.expires_at) - new Date(a.expires_at)).slice(0, 40),
      history: entries.slice(0, 60).map((entry) => ({
        id: entry.id,
        points: entry.points,
        kind: entry.kind,
        reason: entry.reason,
        created_date: entry.created_date,
        user: names.get(entry.user_id) || entry.user_email || "Compte",
      })),
      offers: offers.map((offer) => {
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
      audit: listOf(auditPage).map((entry) => ({
        id: entry.id,
        actor: entry.actor_email || "Administration",
        action: entry.action,
        target_type: entry.target_type || "",
        target_id: entry.target_id || "",
        old_value: entry.old_value || "",
        new_value: entry.new_value || "",
        reason: entry.reason || "",
        created_date: entry.created_date,
      })),
      pendingClaims,
      date_label: new Date().toLocaleDateString("fr-FR", DATE_FR),
    };
  });

export const saveCrownSettings = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      is_active: z.boolean(),
      validity_months: z.number().int().min(1).max(60),
      expiry_enabled: z.boolean(),
      extend_on_order: z.boolean(),
      per_xof: z.number().int().min(100).max(100000),
      cap: z.number().int().min(10).max(100000),
      cost_boisson: z.number().int().min(1).max(1000),
      cost_akassa: z.number().int().min(1).max(1000),
      cost_piron: z.number().int().min(1).max(1000),
      reason: z.string().min(3).max(300),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const service = context.getBase44().asServiceRole;
    const settings = await loadSettings(service);
    const { reason, ...values } = data;

    const updated = await service.entities.CrownSetting.update(settings.id, values);

    await writeAudit(service, context, {
      action: "parametres",
      target_type: "parametre",
      target_id: settings.id,
      old_value: JSON.stringify({
        is_active: settings.is_active,
        validity_months: settings.validity_months,
        expiry_enabled: settings.expiry_enabled,
        extend_on_order: settings.extend_on_order,
        per_xof: settings.per_xof,
        cap: settings.cap,
        cost_boisson: settings.cost_boisson,
        cost_akassa: settings.cost_akassa,
        cost_piron: settings.cost_piron,
      }),
      new_value: JSON.stringify(values),
      reason,
    });

    return { settings: updated, costs: costsOf({ ...settings, ...values }) };
  });

/** Suspension d'une participation : les points déjà gagnés restent acquis. */
export const suspendVendorParticipation = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      vendor_id: z.string().min(1).max(80),
      reason: z.string().min(3).max(300),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const service = context.getBase44().asServiceRole;
    const vendor = await service.entities.Vendor.get(data.vendor_id).catch(() => null);
    if (!vendor) throw refuse("Professionnel introuvable.", 404);

    const updated = await service.entities.Vendor.update(vendor.id, {
      crown_earn: false,
      crown_redeem: false,
    });

    await writeAudit(service, context, {
      action: "suspension_participation",
      target_type: "professionnel",
      target_id: vendor.id,
      old_value: `cumul=${vendor.crown_earn === true}, récompenses=${vendor.crown_redeem === true}`,
      new_value: "cumul=false, récompenses=false",
      reason: data.reason,
    });

    return updated;
  });

/** Correction exceptionnelle du solde d'un client, motif obligatoire. */
export const adjustClientBalance = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      user_id: z.string().min(1).max(80),
      points: z.number().min(-1000).max(1000),
      reason: z.string().min(10).max(300),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const service = context.getBase44().asServiceRole;
    if (Math.abs(Number(data.points)) < 0.01) throw refuse("Indiquez un nombre de cochons.");

    const settings = await loadSettings(service);
    const entries = listOf(
      await service.entities.CrownEntry.filter(
        { user_id: data.user_id },
        { sort: "-created_date", limit: 300 },
      ),
    );
    const lots = buildLots(entries, {
      validityMonths: settings.validity_months,
      expiryEnabled: settings.expiry_enabled,
    });
    const before = availablePoints(lots);

    let points = roundPoints(data.points);
    if (points > 0) {
      points = roundPoints(Math.min(points, Math.max(0, settings.cap - before)));
      if (points <= 0) throw refuse("Le plafond du portefeuille est déjà atteint.", 409);
    } else {
      points = roundPoints(-Math.min(Math.abs(points), before));
      if (points === 0) throw refuse("Le solde du client est déjà à zéro.", 409);
    }

    const users = listOf(
      await service.entities.User.filter({ id: data.user_id }, { limit: 1 }).catch(() => []),
    );
    const user = users[0];

    await service.entities.CrownEntry.create({
      user_id: data.user_id,
      user_email: user?.email || "",
      points,
      kind: "correction",
      reason: `Correction de l'administration · ${data.reason}`,
      expires_at: points > 0 ? addDays(new Date(), Number(settings.validity_days || 45)) : "",
      idempotency_key: `admin-${data.user_id}-${Date.now()}`,
    });

    await writeAudit(service, context, {
      action: "correction_solde",
      target_type: "client",
      target_id: data.user_id,
      old_value: String(before),
      new_value: String(roundPoints(before + points)),
      reason: data.reason,
    });

    const { notify } = await import("@/lib/notify.server");
    await notify(service, {
      user_id: data.user_id,
      user_email: user?.email || "",
      kind: "recompense",
      title: "Correction de votre solde de cochons",
      body: `L'administration a ajusté votre portefeuille de ${points > 0 ? "+" : ""}${points} cochon(s). Motif : ${data.reason}`,
      action_url: "/couronnes",
      dedupe_key: `admin-adjust-${data.user_id}-${Date.now()}`,
    });

    return { balance: roundPoints(before + points) };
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
      funding_share_percent: data.funding_model === "partage" ? data.funding_share_percent : 0,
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

    await writeAudit(service, context, {
      action: "financement_offre",
      target_type: "offre",
      target_id: offer.id,
      old_value: `${offer.funding_model || "professionnel"} · ${offer.unit_cost_xof || 0} FCFA`,
      new_value: `${data.funding_model} · ${data.unit_cost_xof} FCFA`,
      reason: "Financement de la récompense",
    });

    return { offer: updated };
  });