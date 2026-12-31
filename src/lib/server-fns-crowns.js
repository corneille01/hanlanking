import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import {
  CROWN_VALIDITY_DAYS,
  CROWNS_PER_XOF,
  claimExpiry,
  claimIsExpired,
  newClaimCode,
  productCrownCategory,
  roundPoints,
} from "@/lib/crowns";
import {
  addDays,
  allocateLots,
  availablePoints,
  buildLots,
  lotsExpiringWithin,
} from "@/lib/crown-lots";
import {
  balanceOf,
  costsOf,
  entriesOf,
  listOf,
  loadSettings,
  refuse,
  userIdByEmail,
  vendorForUser,
} from "@/lib/crowns.server";

const DATE_FR = { timeZone: "Africa/Porto-Novo" };

/* ------------------------------------------------------------------- client */

export const getCrownProgram = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    const settings = await loadSettings(service);

    const [entries, offersPage, claimsPage] = await Promise.all([
      entriesOf(service, context.user.id, 300),
      service.entities.CrownOffer.filter({ is_active: true }, { sort: "position", limit: 120 }),
      service.entities.CrownClaim.filter(
        { user_id: context.user.id },
        { sort: "-created_date", limit: 20 },
      ),
    ]);

    const lots = buildLots(entries, {
      validityDays: Number(settings.validity_days || CROWN_VALIDITY_DAYS),
      validityMonths: settings.validity_months,
      expiryEnabled: settings.expiry_enabled,
    });
    const balance = availablePoints(lots);
    const expiring = lotsExpiringWithin(lots, 30);
    const costs = costsOf(settings);

    // Rappels progressifs : 30, 15, 7, 3 puis 1 jour avant l'expiration.
    // Un seul envoi par lot et par palier, dédupliqué côté notification : le
    // client n'est jamais relancé deux fois pour la même échéance.
    if (expiring.length) {
      const { notify } = await import("@/lib/notify.server");
      const TIERS = [30, 15, 7, 3, 1];
      for (const lot of expiring) {
        const tier = TIERS.find((value) => lot.days_left <= value) || 30;
        const date = new Date(lot.expires_at).toLocaleDateString("fr-FR", DATE_FR);
        const title =
          tier === 1
            ? "Dernier rappel : tes cochons expirent demain"
            : tier === 3
              ? "Tes cochons arrivent bientôt à expiration"
              : `Plus que ${tier} jours pour utiliser tes cochons`;
        const body =
          tier === 1
            ? `${lot.remaining} cochon(s) du programme Roi cochon expirent le ${date}. Ne laisse pas tes récompenses se perdre.`
            : `${lot.remaining} cochon(s) disponibles dans ton compte Roi cochon, valables jusqu'au ${date}. Profites-en avant leur expiration !`;
        await notify(service, {
          user_id: context.user.id,
          user_email: context.user.email,
          kind: "recompense",
          title,
          body,
          action_url: "/couronnes",
          dedupe_key: `crown-exp-${tier}-${lot.id}`,
        });
      }
    }

    const offers = listOf(offersPage)
      .map((offer) => ({ ...offer, cost_points: costs[offer.category] ?? offer.cost_points }))
      .filter(
        (offer) => Number(offer.quantity_claimed || 0) < Number(offer.quantity_total || 0),
      );

    const active = lots
      .filter((lot) => !lot.expired && lot.remaining > 0)
      .sort((a, b) => new Date(a.expires_at) - new Date(b.expires_at));

    const expiredLots = lots.filter((lot) => lot.expired && lot.remaining > 0);

    // Seuls les professionnels qui acceptent encore les récompenses sont visibles.
    const vendorIds = [...new Set(offers.map((offer) => offer.vendor_id))];
    const redeemers = new Set(
      vendorIds.length
        ? listOf(
            await service.entities.Vendor.filter({ id: { $in: vendorIds } }, { limit: 60 }),
          )
            .filter((vendor) => vendor.crown_redeem === true)
            .map((vendor) => vendor.id)
        : [],
    );

    // Progression vers la prochaine récompense, calculée sur le barème réel :
    // le coût vient des réglages, le montant manquant du taux configuré.
    const redeemable = offers
      .filter((offer) => redeemers.has(offer.vendor_id))
      .map((offer) => ({ ...offer, cost: Number(offer.cost_points) || 0 }))
      .sort((a, b) => a.cost - b.cost);
    const target =
      redeemable.find((offer) => offer.cost > balance) || redeemable[redeemable.length - 1] || null;
    const progress = target
      ? {
          reward: target.product_name,
          vendor: target.vendor_name,
          cost: target.cost,
          balance,
          missing: Math.max(0, target.cost - balance),
          missing_xof:
            Math.max(0, target.cost - balance) * Number(settings.per_xof || CROWNS_PER_XOF),
          percent: Math.min(100, Math.round((balance / Math.max(1, target.cost)) * 100)),
        }
      : null;

    return {
      balance,
      entries,
      progress,
      claims: listOf(claimsPage),
      offers: offers.filter((offer) => redeemers.has(offer.vendor_id)),
      costs,
      next_expiry: active[0]?.expires_at || "",
      expiring: expiring.map((lot) => ({
        id: lot.id,
        remaining: lot.remaining,
        expires_at: lot.expires_at,
        days_left: lot.days_left,
      })),
      expired: expiredLots.map((lot) => ({
        id: lot.id,
        remaining: lot.remaining,
        expires_at: lot.expires_at,
      })),
      active: settings.is_active !== false,
      rules: {
        per_xof: settings.per_xof,
        cap: settings.cap,
        validity_days: Number(settings.validity_days || CROWN_VALIDITY_DAYS),
        expiry_enabled: settings.expiry_enabled,
      },
    };
  });

  /**
 * Relit le grand livre après écriture : aucun lot touché ne doit avoir été
 * débité au-delà de ce qu'il contenait. En cas de concurrence, on refuse.
 */
async function assertLotsNotOverdrawn(service, parts) {
  for (const { lot_id } of parts) {
    const [lot, page] = await Promise.all([
      service.entities.CrownEntry.get(lot_id),
      service.entities.CrownEntry.filter({ lot_id }, { limit: 300 }),
    ]);
    const spent = listOf(page)
      .filter((entry) => Number(entry.points) < 0)
      .reduce((sum, entry) => sum - Number(entry.points), 0);
    if (spent > Number(lot.points)) {
      throw refuse("Votre solde de cochons a changé. Réessayez.", 409);
    }
  }
}
/** Modifie le quota sans écraser une écriture concurrente. */
async function adjustQuota(service, offerId, delta) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const offer = await service.entities.CrownOffer.get(offerId);
    const current = offer.quantity_claimed;
    const next = Math.max(0, Number(current || 0) + delta);
    if (delta > 0 && next > Number(offer.quantity_total || 0)) {
      throw refuse(`Il ne reste pas assez de ${offer.product_name}.`, 409);
    }
    const result = await service.entities.CrownOffer.updateMany(
      { id: offerId, quantity_claimed: current ?? { $exists: false } },
      { $set: { quantity_claimed: next } },
    );
    if (result.updated === 1) return next;
  }
  throw refuse("Cette offre est très demandée. Réessayez.", 409);
}

export const claimCrownRewards = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      items: z
        .array(
          z.object({
            offer_id: z.string().min(1).max(80),
            quantity: z.number().int().min(1).max(10),
          }),
        )
        .min(1)
        .max(8),
      idempotency_key: z.string().min(8).max(80),
    }),
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;

    const previous = await service.entities.CrownClaim.filter(
      { idempotency_key: data.idempotency_key, user_id: context.user.id },
      { limit: 20 },
    );
    const already = listOf(previous);
    if (already.length) {
      const settings = await loadSettings(service);
      const { balance } = await balanceOf(service, context.user.id, settings);
      return {
        balance,
        claims: already.map((claim) => ({
          code: claim.code,
          product_name: claim.product_name,
          vendor_name: claim.vendor_name,
          quantity: claim.quantity || 1,
        })),
      };
    }

    const settings = await loadSettings(service);
    if (settings.is_active === false) {
      throw refuse("Le programme est momentanément suspendu.", 409);
    }
    const costs = costsOf(settings);
    const ids = [...new Set(data.items.map((item) => item.offer_id))];
    const offers = listOf(
      await service.entities.CrownOffer.filter({ id: { $in: ids } }, { limit: 40 }),
    );

    const lines = [];
    for (const item of data.items) {
      const offer = offers.find((candidate) => candidate.id === item.offer_id);
      if (!offer || !offer.is_active) {
        throw refuse("Cette récompense n'est plus proposée.", 404);
      }
      const remaining =
        Number(offer.quantity_total || 0) - Number(offer.quantity_claimed || 0);
      if (remaining < item.quantity) {
        throw refuse(`Il ne reste pas assez de ${offer.product_name}.`, 409);
      }
      const cost = Number(costs[offer.category] ?? offer.cost_points ?? 0);
      lines.push({
        offer,
        quantity: item.quantity,
        cost,
        total: roundPoints(cost * item.quantity),
      });
    }

    // Le professionnel doit toujours accepter les récompenses.
    const vendorIds = [...new Set(lines.map((line) => line.offer.vendor_id))];
    const vendors = listOf(
      await service.entities.Vendor.filter({ id: { $in: vendorIds } }, { limit: 20 }),
    );
    for (const line of lines) {
      const vendor = vendors.find((candidate) => candidate.id === line.offer.vendor_id);
      if (!vendor || vendor.crown_redeem !== true) {
        throw refuse("Ce professionnel n'accepte plus les récompenses.", 409);
      }
    }

    const { balance, lots } = await balanceOf(service, context.user.id, settings);
    const total = roundPoints(lines.reduce((sum, line) => sum + line.total, 0));
    if (total > balance) {
      throw refuse(
        `Il vous manque ${roundPoints(total - balance)} cochon(s) pour cette réclamation.`,
        409,
      );
    }

    const parts = allocateLots(lots, total);
    if (!parts.length) {
      throw refuse("Vos cochons disponibles ne suffisent pas pour cette réclamation.", 409);
    }

    const label = lines
      .map((line) => `${line.quantity} × ${line.offer.product_name}`)
      .join(", ");

    // Débit lot par lot, en commençant par ceux qui expirent le plus tôt.
    const debits = [];
    for (let index = 0; index < parts.length; index += 1) {
      debits.push(
        await service.entities.CrownEntry.create({
          user_id: context.user.id,
          user_email: context.user.email,
          points: -parts[index].points,
          kind: "utilisation",
          lot_id: parts[index].lot_id,
          reason: label,
          idempotency_key: `claim-${data.idempotency_key}-${index}`,
        }),
      );
    }

    // Quotas des offres, avec relecture pour éviter deux réclamations croisées.
       const touched = [];
    try {
      for (const line of lines) {
        await adjustQuota(service, line.offer.id, line.quantity);
        touched.push(line);
      }
      await assertLotsNotOverdrawn(service, parts);
    } catch (error) {
      for (const line of touched) {
        await adjustQuota(service, line.offer.id, -line.quantity);
      }
      for (const debit of debits) {
        await service.entities.CrownEntry.delete(debit.id);
      }
      throw error;
    }

    const claims = [];
    for (const line of lines) {
      claims.push(
        await service.entities.CrownClaim.create({
          user_id: context.user.id,
          user_email: context.user.email,
          offer_id: line.offer.id,
          vendor_id: line.offer.vendor_id,
          vendor_name: line.offer.vendor_name,
          product_name: line.offer.product_name,
          category: line.offer.category,
          quantity: line.quantity,
          cost_points: line.cost,
          total_points: line.total,
          code: newClaimCode(),
          status: "a_recuperer",
          expires_at: claimExpiry(),
          idempotency_key: data.idempotency_key,
        }),
      );
    }

    const { notify } = await import("@/lib/notify.server");
    await notify(service, {
      user_id: context.user.id,
      user_email: context.user.email,
      kind: "recompense",
      title: "Récompenses réservées",
      body: claims
        .map(
          (claim) =>
            `${claim.quantity} × ${claim.product_name} chez ${claim.vendor_name} · code ${claim.code}`,
        )
        .join(" — "),
      action_url: "/couronnes",
      dedupe_key: `claim-${data.idempotency_key}`,
    });

    // Le professionnel concerné est averti, et son quota surveillé.
    for (const line of lines) {
      const vendor = vendors.find((candidate) => candidate.id === line.offer.vendor_id);
      const ownerId = await userIdByEmail(service, vendor?.owner_email);
      if (!ownerId) continue;
      const claim = claims.find((candidate) => candidate.offer_id === line.offer.id);
      if (claim) {
        await notify(service, {
          user_id: ownerId,
          user_email: vendor.owner_email,
          kind: "recompense",
          title: "Nouvelle réclamation",
          body: `${claim.quantity} × ${line.offer.product_name} · code ${claim.code} à présenter.`,
          action_url: "/pro",
          dedupe_key: `claim-pro-${claim.id}`,
        });
      }

      const remainingAfter =
        Number(line.offer.quantity_total || 0) -
        (Number(line.offer.quantity_claimed || 0) + line.quantity);
      if (remainingAfter <= 0) {
        await notify(service, {
          user_id: ownerId,
          user_email: vendor.owner_email,
          kind: "recompense",
          title: "Quota de récompenses épuisé",
          body: `${line.offer.product_name} : plus aucune unité réservée au programme.`,
          action_url: "/pro",
          dedupe_key: `offer-empty-${line.offer.id}`,
        });
      } else if (remainingAfter <= 2) {
        await notify(service, {
          user_id: ownerId,
          user_email: vendor.owner_email,
          kind: "recompense",
          title: "Quota de récompenses presque épuisé",
          body: `${line.offer.product_name} : ${remainingAfter} unité(s) restante(s).`,
          action_url: "/pro",
          dedupe_key: `offer-low-${line.offer.id}`,
        });
      }
    }

    const after = await balanceOf(service, context.user.id, settings);
    return {
      balance: after.balance,
      claims: claims.map((claim) => ({
        code: claim.code,
        product_name: claim.product_name,
        vendor_name: claim.vendor_name,
        quantity: claim.quantity,
      })),
    };
  });

/* ------------------------------------------------------------- professionnel */

const EMPTY_CATEGORIES = { boisson: [], akassa: [], piron: [] };

export const getVendorCrownSpace = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ vendor_id: z.string().max(80).optional() }).optional())
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const settings = await loadSettings(service);
    const costs = costsOf(settings);
    const vendor = await vendorForUser(context, data?.vendor_id);
    if (!vendor) {
      return {
        vendor: null,
        categories: EMPTY_CATEGORIES,
        offers: [],
        claims: [],
        costs,
        settings: {
          validity_months: settings.validity_months,
          expiry_enabled: settings.expiry_enabled,
        },
      };
    }

    const [productsPage, offersPage, claimsPage] = await Promise.all([
      service.entities.Product.filter({ vendor_id: vendor.id }, { sort: "position", limit: 120 }),
      service.entities.CrownOffer.filter(
        { vendor_id: vendor.id },
        { sort: "-created_date", limit: 60 },
      ),
      service.entities.CrownClaim.filter(
        { vendor_id: vendor.id },
        { sort: "-created_date", limit: 40 },
      ),
    ]);

    const [ordersAggregate, distributedAggregate] = await Promise.all([
      service.entities.Order.aggregate({
        query: { vendor_id: vendor.id, crowns_earned: { $gt: 0 } },
        sum: ["subtotal_xof", "crowns_earned"],
      }),
      service.entities.CrownClaim.aggregate({
        query: { vendor_id: vendor.id, status: "remise" },
        sum: ["quantity", "total_points"],
      }),
    ]);
    const orders = ordersAggregate?.rows?.[0] || {};
    const distributed = distributedAggregate?.rows?.[0] || {};

    // Les listes déroulantes viennent du catalogue réel du professionnel.
    const categories = { boisson: [], akassa: [], piron: [] };
    for (const product of listOf(productsPage)) {
      if (product.is_available === false) continue;
      const category = productCrownCategory(product);
      if (!category) continue;
      categories[category].push({
        id: product.id,
        name: product.name,
        stock_qty: Number(product.stock_qty ?? -1),
      });
    }

    return {
      vendor: {
        id: vendor.id,
        name: vendor.name,
        slug: vendor.slug,
        status: vendor.status,
        crown_earn: vendor.crown_earn === true,
        crown_redeem: vendor.crown_redeem === true,
      },
      categories,
      offers: listOf(offersPage),
      claims: listOf(claimsPage),
      stats: {
        orders_with_points: orders.count || 0,
        eligible_xof: orders.sum_subtotal_xof || 0,
        points_generated: roundPoints(orders.sum_crowns_earned),
        rewards_distributed: distributed.count || 0,
        units_distributed: distributed.sum_quantity || 0,
        pending_claims: listOf(claimsPage).filter((claim) => claim.status === "a_recuperer")
          .length,
      },
      costs,
      settings: {
        validity_months: settings.validity_months,
        expiry_enabled: settings.expiry_enabled,
      },
    };
  });

export const setVendorCrownParticipation = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ earn: z.boolean(), redeem: z.boolean(), vendor_id: z.string().max(80).optional() }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendor = await vendorForUser(context, data?.vendor_id);
    if (!vendor) throw refuse("Aucun profil associé à votre compte.");
    const updated = await service.entities.Vendor.update(vendor.id, {
      crown_earn: data.earn === true,
      crown_redeem: data.redeem === true,
    });

    const { notify } = await import("@/lib/notify.server");
    await notify(service, {
      user_id: context.user.id,
      user_email: context.user.email,
      kind: "recompense",
      title: "Participation au programme Roi cochon",
      body:
        data.earn || data.redeem
          ? `Votre participation est enregistrée : cumul ${data.earn ? "activé" : "inactif"}, récompenses ${data.redeem ? "acceptées" : "refusées"}.`
          : "Vous ne participez plus au programme. Vos points déjà gagnés restent acquis aux clients.",
      action_url: "/pro",
      dedupe_key: `participation-${vendor.id}-${Date.now()}`,
    });

    return updated;
  });

export const saveVendorCrownOffer = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(80).optional(),
      product_id: z.string().min(1).max(80),
      quantity_total: z.number().int().min(1).max(500),
      vendor_id: z.string().max(80).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const settings = await loadSettings(service);
    const costs = costsOf(settings);
    const vendor = await vendorForUser(context, data?.vendor_id);
    if (!vendor) throw refuse("Aucun profil associé à votre compte.");

    const product = await service.entities.Product.get(data.product_id).catch(() => null);
    if (!product || product.vendor_id !== vendor.id) {
      throw refuse("Cet article n'appartient pas à votre carte.");
    }
    const category = productCrownCategory(product);
    if (!category) {
      throw refuse(
        "Ce produit ne correspond à aucune des trois catégories du programme.",
        409,
      );
    }

    const stock = Number(product.stock_qty ?? -1);
    if (stock >= 0 && data.quantity_total > stock) {
      throw refuse(
        `Votre stock de ${product.name} est de ${stock} : le quota ne peut pas le dépasser.`,
        409,
      );
    }

    const base = {
      product_id: product.id,
      product_name: product.name,
      product_description: product.description || "",
      category,
      cost_points: costs[category] || 0,
      quantity_total: data.quantity_total,
      image_url: product.image_url || "",
      image_alt: product.image_alt || product.name,
      is_active: true,
    };
    const log = {
      at: new Date().toISOString(),
      by: context.user.email,
    };

    if (data.id) {
      const existing = await service.entities.CrownOffer.get(data.id).catch(() => null);
      if (!existing || existing.vendor_id !== vendor.id) {
        throw refuse("Cette récompense n'appartient pas à votre boutique.");
      }
      if (data.quantity_total < Number(existing.quantity_claimed || 0)) {
        throw refuse(
          "La quantité ne peut pas être inférieure aux récompenses déjà réclamées.",
          409,
        );
      }
      return service.entities.CrownOffer.update(data.id, {
        ...base,
        history: [
          ...(Array.isArray(existing.history) ? existing.history : []),
          {
            ...log,
            action: "quota",
            detail: `${existing.quantity_total} → ${data.quantity_total}`,
          },
        ],
      });
    }

    const active = await service.entities.CrownOffer.count({
      vendor_id: vendor.id,
      is_active: true,
    });
    if (active >= 30) throw refuse("Vous avez atteint la limite de 30 récompenses.", 409);

    return service.entities.CrownOffer.create({
      ...base,
      vendor_id: vendor.id,
      vendor_name: vendor.name,
      vendor_slug: vendor.slug || "",
      quantity_claimed: 0,
      history: [{ ...log, action: "creation", detail: `${data.quantity_total} réservés` }],
    });
  });

export const setVendorCrownOfferActive = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    offer_id: z.string().min(1).max(80),
    is_active: z.boolean(),
    vendor_id: z.string().max(80).optional(),
  }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendor = await vendorForUser(context, data?.vendor_id);
    if (!vendor) throw refuse("Aucun profil associé à votre compte.");
    const offer = await service.entities.CrownOffer.get(data.offer_id).catch(() => null);
    if (!offer || offer.vendor_id !== vendor.id) {
      throw refuse("Cette récompense n'appartient pas à votre boutique.");
    }
    return service.entities.CrownOffer.update(offer.id, {
      is_active: data.is_active,
      history: [
        ...(Array.isArray(offer.history) ? offer.history : []),
        {
          at: new Date().toISOString(),
          by: context.user.email,
          action: data.is_active ? "reactivation" : "suspension",
          detail: "",
        },
      ],
    });
  });

export const deleteVendorCrownOffer = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ offer_id: z.string().min(1).max(80), vendor_id: z.string().max(80).optional() }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendor = await vendorForUser(context, data?.vendor_id);
    if (!vendor) throw refuse("Aucun profil associé à votre compte.");
    const offer = await service.entities.CrownOffer.get(data.offer_id).catch(() => null);
    if (!offer || offer.vendor_id !== vendor.id) {
      throw refuse("Cette récompense n'appartient pas à votre boutique.");
    }

    // Une récompense déjà réclamée ne peut pas disparaître sans être honorée.
    const open = await service.entities.CrownClaim.count({
      offer_id: offer.id,
      status: "a_recuperer",
    });
    if (open > 0) {
      throw refuse(
        "Des récompenses sont en attente de retrait : suspendez l'offre au lieu de la supprimer.",
        409,
      );
    }

    if (Number(offer.quantity_claimed || 0) > 0) {
      return service.entities.CrownOffer.update(offer.id, { is_active: false });
    }
    await service.entities.CrownOffer.delete(offer.id);
    return { ok: true };
  });

export const setCrownClaimStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ claim_id: z.string().min(1).max(80), vendor_id: z.string().max(80).optional() }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendor = await vendorForUser(context, data?.vendor_id);
    if (!vendor) throw refuse("Aucun profil associé à votre compte.");

    const claim = await service.entities.CrownClaim.get(data.claim_id).catch(() => null);
    if (!claim || claim.vendor_id !== vendor.id) {
      throw refuse("Cette récompense n'appartient pas à votre boutique.");
    }
    if (claim.status !== "a_recuperer") {
      throw refuse("Cette récompense a déjà été traitée.", 409);
    }
    if (claimIsExpired(claim)) {
      throw refuse("Ce code a expiré : la récompense ne peut plus être remise.", 409);
    }

    const taken = await service.entities.CrownClaim.updateMany(
      { id: claim.id, status: "a_recuperer" },
      { $set: { status: "remise", redeemed_at: new Date().toISOString() } },
    );
    if (taken.updated !== 1) throw refuse("Cette récompense a déjà été traitée.", 409);
    const updated = await service.entities.CrownClaim.get(claim.id);

    const { notify } = await import("@/lib/notify.server");
    await notify(service, {
      user_id: claim.user_id,
      user_email: claim.user_email,
      kind: "recompense",
      title: "Récompense remise",
      body: `${claim.quantity || 1} × ${claim.product_name} vous a été remis chez ${claim.vendor_name}.`,
      action_url: "/couronnes",
      dedupe_key: `claim-done-${claim.id}`,
    });

    return updated;
  });

/**
 * Retrouve les lots débités pour cette réclamation. Une même validation peut
 * créer plusieurs réclamations : chacune reprend sa propre tranche des débits.
 */
async function refundSlices(service, claim) {
  const [siblingsPage, debitsPage] = await Promise.all([
    service.entities.CrownClaim.filter(
      { idempotency_key: claim.idempotency_key, user_id: claim.user_id },
      { limit: 20 },
    ),
    service.entities.CrownEntry.filter(
      { user_id: claim.user_id, kind: "utilisation" },
      { sort: "-created_date", limit: 500 },
    ),
  ]);

  const prefix = `claim-${claim.idempotency_key}-`;
  const indexOf = (entry) => Number(entry.idempotency_key.slice(prefix.length));
  const debits = listOf(debitsPage)
    .filter((entry) => {
      const key = String(entry.idempotency_key || "");
      return key.startsWith(prefix) && /^\d+$/.test(key.slice(prefix.length));
    })
    .sort((a, b) => indexOf(a) - indexOf(b));

  const pointsOf = (item) => Number(item.total_points || item.cost_points || 0);
  const siblings = listOf(siblingsPage).sort((a, b) => String(a.id).localeCompare(String(b.id)));

  let skip = 0;
  for (const sibling of siblings) {
    if (sibling.id === claim.id) break;
    skip += pointsOf(sibling);
  }

  let left = pointsOf(claim);
  const slices = [];
  for (const debit of debits) {
    let available = Math.abs(Number(debit.points));
    const skipped = Math.min(skip, available);
    skip -= skipped;
    available -= skipped;
    const take = Math.min(left, available);
    if (take > 0) {
      slices.push({ lot_id: debit.lot_id, points: take });
      left -= take;
    }
    if (left <= 0) break;
  }

  if (left > 0) {
    throw refuse("Annulation impossible automatiquement. Contactez l'administration.", 409);
  }
  return slices;
}

/** Annulation par le client, avant remise : points restitués et quota libéré. */
export const cancelCrownClaim = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ claim_id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const claim = await service.entities.CrownClaim.get(data.claim_id).catch(() => null);
    if (!claim || claim.user_id !== context.user.id) {
      throw refuse("Cette récompense ne vous appartient pas.");
    }
    if (claim.status !== "a_recuperer") {
      throw refuse("Cette récompense a déjà été traitée.", 409);
    }

    const slices = await refundSlices(service, claim);
    // Un seul appel peut passer de « à récupérer » à « annulée ».
    const taken = await service.entities.CrownClaim.updateMany(
      { id: claim.id, status: "a_recuperer" },
      { $set: { status: "annulee", redeemed_at: new Date().toISOString() } },
    );
    if (taken.updated !== 1) throw refuse("Cette récompense a déjà été traitée.", 409);

    try {
      for (let index = 0; index < slices.length; index += 1) {
        const slice = slices[index];
        const key = `claim-refund-${claim.id}-${index}`;
        const previous = await service.entities.CrownEntry.filter(
          { idempotency_key: key },
          { limit: 1 },
        );
        if (listOf(previous).length) continue;

        const lot = await service.entities.CrownEntry.get(slice.lot_id);
        await service.entities.CrownEntry.create({
          user_id: claim.user_id,
          user_email: claim.user_email || "",
          points: slice.points,
          kind: "acquisition",
          reason: `Annulation de la récompense ${claim.product_name}`,
          code: claim.code,
          // L'échéance d'origine est conservée.
          expires_at: lot.expires_at,
          idempotency_key: key,
        });
      }
    } catch (error) {
      // Remboursement incomplet : la réclamation redevient annulable (clés idempotentes).
      await service.entities.CrownClaim.update(claim.id, { status: "a_recuperer", redeemed_at: "" });
      throw error;
    }

    await adjustQuota(service, claim.offer_id, -Number(claim.quantity || 1)).catch((error) => {
      console.error("crown_quota_release_failed", claim.id, error.message);
    });

    const vendor = await service.entities.Vendor.get(claim.vendor_id).catch(() => null);
    const ownerId = await userIdByEmail(service, vendor?.owner_email);
    if (ownerId) {
      const { notify } = await import("@/lib/notify.server");
      await notify(service, {
        user_id: ownerId,
        user_email: vendor.owner_email,
        kind: "recompense",
        title: "Réclamation annulée",
        body: `${claim.quantity || 1} × ${claim.product_name} : le client a annulé, le quota est libéré.`,
        action_url: "/pro",
        dedupe_key: `claim-cancel-pro-${claim.id}`,
      });
    }

    return service.entities.CrownClaim.get(claim.id);
  });