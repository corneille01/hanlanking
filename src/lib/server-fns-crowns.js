import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import {
  CROWN_CAP,
  CROWN_COSTS,
  CROWN_VALIDITY_MONTHS,
  CROWNS_PER_XOF,
  crownsExpired,
  crownsExpiry,
  newClaimCode,
  roundPoints,
} from "@/lib/crowns";

const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));
const refuse = (message, status = 403) => Object.assign(new Error(message), { status });

async function balanceOf(service, userId) {
  const aggregate = await service.entities.CrownEntry.aggregate({
    query: { user_id: userId },
    sum: ["points"],
  });
  return roundPoints(aggregate?.rows?.[0]?.sum_points);
}

/** Dernière commande créditée : elle fixe l'échéance du solde. */
async function lastAcquisitionOf(service, userId) {
  const page = await service.entities.CrownEntry.filter(
    { user_id: userId, kind: "acquisition" },
    { sort: "-created_date", limit: 1 },
  );
  return listOf(page)[0] || null;
}

async function vendorForUser(context) {
  const service = context.getBase44().asServiceRole;
  const page = await service.entities.Vendor.filter(
    { owner_email: context.user.email },
    { limit: 1 },
  );
  return listOf(page)[0] || null;
}

/* ------------------------------------------------------------------- client */

export const getCrownProgram = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    const [balance, entriesPage, offersPage, claimsPage, lastAcquisition] = await Promise.all([
      balanceOf(service, context.user.id),
      service.entities.CrownEntry.filter(
        { user_id: context.user.id },
        { sort: "-created_date", limit: 40 },
      ),
      service.entities.CrownOffer.filter({ is_active: true }, { sort: "position", limit: 120 }),
      service.entities.CrownClaim.filter(
        { user_id: context.user.id },
        { sort: "-created_date", limit: 20 },
      ),
      lastAcquisitionOf(service, context.user.id),
    ]);

    const expiresAt = crownsExpiry(lastAcquisition?.created_date);

    return {
      balance,
      entries: listOf(entriesPage),
      claims: listOf(claimsPage),
      offers: listOf(offersPage).filter(
        (offer) => Number(offer.quantity_claimed || 0) < Number(offer.quantity_total || 0),
      ),
      expires_at: expiresAt,
      expired: crownsExpired(expiresAt),
      rules: {
        per_xof: CROWNS_PER_XOF,
        cap: CROWN_CAP,
        validity_months: CROWN_VALIDITY_MONTHS,
        costs: CROWN_COSTS,
      },
    };
  });

export const claimCrownOffer = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      offer_id: z.string().min(1).max(80),
      idempotency_key: z.string().min(8).max(80),
    }),
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;

    // Rejeu d'un même clic : la réclamation déjà enregistrée est renvoyée.
    const previous = await service.entities.CrownClaim.filter(
      { idempotency_key: data.idempotency_key, user_id: context.user.id },
      { limit: 1 },
    );
    const existing = listOf(previous)[0];
    if (existing) {
      return {
        code: existing.code,
        product_name: existing.product_name,
        vendor_name: existing.vendor_name,
        balance: await balanceOf(service, context.user.id),
      };
    }

    const offer = await service.entities.CrownOffer.get(data.offer_id).catch(() => null);
    if (!offer || !offer.is_active) {
      throw refuse("Cette récompense n'est plus proposée.", 404);
    }

    const claimed = Number(offer.quantity_claimed || 0);
    const total = Number(offer.quantity_total || 0);
    if (claimed >= total) {
      throw refuse("Ce professionnel n'a plus de portions disponibles.", 409);
    }

    const cost = Math.max(0, Number(offer.cost_points) || 0);
    const balance = await balanceOf(service, context.user.id);
    if (balance < cost) {
      throw refuse(`Il vous manque ${cost - balance} cochons pour cette récompense.`, 409);
    }

    const lastAcquisition = await lastAcquisitionOf(service, context.user.id);
    if (crownsExpired(crownsExpiry(lastAcquisition?.created_date))) {
      throw refuse(
        "Vos cochons ont expiré. Passez une nouvelle commande pour relancer le programme.",
        409,
      );
    }

    const code = newClaimCode();
    const entry = await service.entities.CrownEntry.create({
      user_id: context.user.id,
      user_email: context.user.email,
      points: -cost,
      kind: "utilisation",
      reason: `Cochons couronnés — ${offer.product_name} (${offer.vendor_name})`,
      code,
      idempotency_key: `claim-${data.idempotency_key}`,
    });

    await service.entities.CrownOffer.update(offer.id, { quantity_claimed: claimed + 1 });

    // Relecture après écriture : deux échanges simultanés peuvent avoir lu la
    // même quantité restante. Le second voit le dépassement et se retire.
    const afterOffer = await service.entities.CrownOffer.get(offer.id).catch(() => null);
    if (Number(afterOffer?.quantity_claimed || 0) > total) {
      await service.entities.CrownOffer.update(offer.id, {
        quantity_claimed: Math.max(0, Number(afterOffer?.quantity_claimed || 0) - 1),
      });
      await service.entities.CrownEntry.delete(entry.id);
      throw refuse("Ce professionnel n'a plus de portions disponibles.", 409);
    }

    const after = await balanceOf(service, context.user.id);
    if (after < 0) {
      await service.entities.CrownEntry.delete(entry.id);
      await service.entities.CrownOffer.update(offer.id, {
        quantity_claimed: Math.max(0, Number(afterOffer?.quantity_claimed || 0) - 1),
      });
      throw refuse("Votre solde de cochons ne suffit pas pour cette récompense.", 409);
    }

    await service.entities.CrownClaim.create({
      user_id: context.user.id,
      user_email: context.user.email,
      offer_id: offer.id,
      vendor_id: offer.vendor_id,
      vendor_name: offer.vendor_name,
      product_name: offer.product_name,
      category: offer.category,
      cost_points: cost,
      code,
      status: "a_recuperer",
      idempotency_key: data.idempotency_key,
    });

    const { notify } = await import("@/lib/notify.server");
    await notify(service, {
      user_id: context.user.id,
      user_email: context.user.email,
      kind: "recompense",
      title: "Récompense réservée",
      body: `Présentez le code ${code} chez ${offer.vendor_name} pour retirer ${offer.product_name}.`,
      action_url: "/couronnes",
      dedupe_key: `claim-${data.idempotency_key}`,
    });

    return {
      code,
      product_name: offer.product_name,
      vendor_name: offer.vendor_name,
      balance: after,
    };
  });

/* ------------------------------------------------------------- professionnel */

export const getVendorCrownOffers = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    const vendor = await vendorForUser(context);
    if (!vendor) return { vendor: null, products: [], offers: [], claims: [] };

    const [productsPage, offersPage, claimsPage] = await Promise.all([
      service.entities.Product.filter(
        { vendor_id: vendor.id, menu_part: { $in: ["boisson", "accompagnement"] } },
        { sort: "position", limit: 120 },
      ),
      service.entities.CrownOffer.filter(
        { vendor_id: vendor.id },
        { sort: "-created_date", limit: 60 },
      ),
      service.entities.CrownClaim.filter(
        { vendor_id: vendor.id },
        { sort: "-created_date", limit: 40 },
      ),
    ]);

    return {
      vendor: { id: vendor.id, name: vendor.name, slug: vendor.slug },
      products: listOf(productsPage),
      offers: listOf(offersPage),
      claims: listOf(claimsPage),
    };
  });

export const saveVendorCrownOffer = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(80).optional(),
      product_id: z.string().min(1).max(80),
      category: z.enum(["boisson", "akassa", "piron"]),
      quantity_total: z.number().int().min(1).max(500),
    }),
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendor = await vendorForUser(context);
    if (!vendor) throw refuse("Aucun profil associé à votre compte.");
    if (vendor.status !== "publie" && context.user.role !== "admin") {
      throw refuse("Votre fiche doit être publiée pour proposer des récompenses.", 409);
    }

    const product = await service.entities.Product.get(data.product_id).catch(() => null);
    if (!product || product.vendor_id !== vendor.id) {
      throw refuse("Cet article n'appartient pas à votre carte.");
    }

    const payload = {
      product_id: product.id,
      product_name: product.name,
      category: data.category,
      cost_points: CROWN_COSTS[data.category] || 0,
      quantity_total: data.quantity_total,
      image_url: product.image_url || "",
      image_alt: product.image_alt || product.name,
      is_active: true,
    };

    if (data.id) {
      const existing = await service.entities.CrownOffer.get(data.id).catch(() => null);
      if (!existing || existing.vendor_id !== vendor.id) {
        throw refuse("Cette récompense n'appartient pas à votre boutique.");
      }
      if (data.quantity_total < Number(existing.quantity_claimed || 0)) {
        throw refuse("La quantité ne peut pas être inférieure aux récompenses déjà remises.", 409);
      }
      return service.entities.CrownOffer.update(data.id, payload);
    }

    const active = await service.entities.CrownOffer.count({
      vendor_id: vendor.id,
      is_active: true,
    });
    if (active >= 30) throw refuse("Vous avez atteint la limite de 30 récompenses.", 409);

    return service.entities.CrownOffer.create({
      ...payload,
      vendor_id: vendor.id,
      vendor_name: vendor.name,
      vendor_slug: vendor.slug || "",
      quantity_claimed: 0,
    });
  });

export const deleteVendorCrownOffer = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ offer_id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendor = await vendorForUser(context);
    if (!vendor) throw refuse("Aucun profil associé à votre compte.");
    const offer = await service.entities.CrownOffer.get(data.offer_id).catch(() => null);
    if (!offer || offer.vendor_id !== vendor.id) {
      throw refuse("Cette récompense n'appartient pas à votre boutique.");
    }
    // Les échanges déjà enregistrés restent valables : l'offre est seulement retirée.
    if (Number(offer.quantity_claimed || 0) > 0) {
      return service.entities.CrownOffer.update(offer.id, { is_active: false });
    }
    await service.entities.CrownOffer.delete(offer.id);
    return { ok: true };
  });

export const setCrownClaimStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      claim_id: z.string().min(1).max(80),
      status: z.enum(["remise", "annulee"]),
    }),
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendor = await vendorForUser(context);
    if (!vendor) throw refuse("Aucun profil associé à votre compte.");

    const claim = await service.entities.CrownClaim.get(data.claim_id).catch(() => null);
    if (!claim || claim.vendor_id !== vendor.id) {
      throw refuse("Cette récompense n'appartient pas à votre boutique.");
    }
    if (claim.status !== "a_recuperer") {
      throw refuse("Cette récompense a déjà été traitée.", 409);
    }

    const updated = await service.entities.CrownClaim.update(claim.id, {
      status: data.status,
      redeemed_at: data.status === "remise" ? new Date().toISOString() : "",
    });

    if (data.status === "remise") {
      const { notify } = await import("@/lib/notify.server");
      await notify(service, {
        user_id: claim.user_id,
        user_email: claim.user_email,
        kind: "recompense",
        title: "Récompense remise",
        body: `${claim.product_name} vous a été remis chez ${claim.vendor_name}.`,
        action_url: "/couronnes",
        dedupe_key: `claim-done-${claim.id}`,
      });
    }

    return updated;
  });